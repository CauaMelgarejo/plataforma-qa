import { execFileSync } from 'node:child_process';
import { argon2, randomBytes, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { cpus, totalmem } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import {
  expect,
  request,
  test,
  type APIRequestContext,
} from '@playwright/test';

const origin = 'http://127.0.0.1:43220';
const count = 20;
const metrics = new Map<string, { samples: number[]; errors: number }>();

async function measured<T>(
  label: string,
  action: () => Promise<T>,
  pass: (result: T) => boolean,
) {
  const start = performance.now();
  const metric = metrics.get(label) ?? { samples: [], errors: 0 };
  metrics.set(label, metric);
  try {
    const result = await action();
    if (!pass(result)) metric.errors++;
    return result;
  } catch (error: unknown) {
    metric.errors++;
    throw error;
  } finally {
    metric.samples.push(performance.now() - start);
  }
}

function snapshot() {
  if (process.platform !== 'win32') return [];
  try {
    const listening = execFileSync('netstat.exe', ['-ano', '-p', 'tcp'], {
      encoding: 'utf8',
      timeout: 5000,
    });
    const processes = [43220, 43221].flatMap((port) => {
      const line = listening
        .split(/\r?\n/)
        .find((value) =>
          new RegExp(
            '^\\s*TCP\\s+127\\.0\\.0\\.1:' +
              port +
              '\\s+0\\.0\\.0\\.0:0\\s+\\S+\\s+\\d+',
          ).test(value),
        );
      const id = Number(line?.trim().split(/\s+/).at(-1));
      return Number.isSafeInteger(id) && id > 0 ? [{ port, id }] : [];
    });
    return processes.map(({ port, id }) => {
      const payload = execFileSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          '$p=Get-Process -Id ' +
            id +
            '; @([Math]::Round($p.TotalProcessorTime.TotalMilliseconds),$p.WorkingSet64,$p.PeakWorkingSet64) -join "|"',
        ],
        { encoding: 'utf8', timeout: 5000 },
      );
      const [cpuMs, rss, peakRss] = payload.trim().split('|').map(Number);
      return { port, cpuMs, rss, peakRss };
    });
  } catch {
    return [];
  }
}

async function challenge(actor: APIRequestContext) {
  const response = await measured(
    'csrf',
    () => actor.get('/api/v1/auth/csrf'),
    (r) => r.status() === 200,
  );
  expect(response.status()).toBe(200);
  return ((await response.json()) as { csrfToken: string }).csrfToken;
}

function medianStats(samples: number[]) {
  const sorted = [...samples].sort((a, b) => a - b);
  const at = (fraction: number) =>
    Math.round(sorted[Math.ceil(sorted.length * fraction) - 1] ?? 0);
  return { n: sorted.length, p50Ms: at(0.5), p95Ms: at(0.95), p99Ms: at(0.99) };
}

test('@medicao decompõe o fluxo e mede operações comuns em loopback', async () => {
  test.setTimeout(90_000);
  metrics.clear();
  const clients = await Promise.all(
    Array.from({ length: count }, () =>
      request.newContext({
        baseURL: origin,
        extraHTTPHeaders: { Origin: origin },
      }),
    ),
  );
  const administrator = await request.newContext({
    baseURL: origin,
    extraHTTPHeaders: { Origin: origin },
  });
  try {
    const before = snapshot();
    const cpuWindowStarted = performance.now();
    await Promise.all(
      clients.map((actor, index) =>
        measured(
          'cadeia',
          async () => {
            const token = await challenge(actor);
            const login = await measured(
              'login',
              () =>
                actor.post('/api/v1/auth/sessions', {
                  headers: { 'X-CSRF-Token': token },
                  data: {
                    email: 'carga-qa-' + index + '@example.invalid',
                    password: 'CargaSintetica!56',
                  },
                }),
              (r) => r.status() === 201,
            );
            const session = await measured(
              'sessao',
              () => actor.get('/api/v1/auth/me'),
              (r) => r.status() === 200,
            );
            return login.status() === 201 && session.status() === 200;
          },
          Boolean,
        ),
      ),
    );
    const adminStart = await administrator.post('/api/v1/auth/sessions', {
      headers: { 'X-CSRF-Token': await challenge(administrator) },
      data: { email: 'qa-admin@example.invalid', password: 'Amostra-Adm!42' },
    });
    expect(adminStart.status()).toBe(201);
    const adminToken = await challenge(administrator);
    for (let index = 0; index < count; index++) {
      const users = await measured(
        'usuarios',
        () => administrator.get('/api/v1/users?limit=10'),
        (r) => r.status() === 200,
      );
      const teams = await measured(
        'equipes',
        () => administrator.get('/api/v1/teams?limit=10'),
        (r) => r.status() === 200,
      );
      expect(users.status()).toBe(200);
      expect(teams.status()).toBe(200);
      const created = await measured(
        'criar_equipe',
        () =>
          administrator.post('/api/v1/teams', {
            headers: { 'X-CSRF-Token': adminToken },
            data: { name: 'Medição ' + randomUUID() },
          }),
        (r) => r.status() === 201,
      );
      expect(created.status()).toBe(201);
      const { id } = (await created.json()) as { id: string };
      const archived = await measured(
        'arquivar_equipe',
        () =>
          administrator.post('/api/v1/teams/' + id + '/archive', {
            headers: { 'X-CSRF-Token': adminToken },
            data: { reason: 'TEAM_REORGANIZATION' },
          }),
        (r) => r.status() === 204,
      );
      expect(archived.status()).toBe(204);
    }
    const httpWindowMs = Math.round(performance.now() - cpuWindowStarted);
    const after = snapshot();

    const databaseUrl = process.env.QA_IDENTITY_TEST_DATABASE_URL;
    const target =
      databaseUrl && URL.canParse(databaseUrl) ? new URL(databaseUrl) : null;
    if (
      target?.hostname !== '127.0.0.1' ||
      !/^\/qa_identity_[a-f0-9]{12}$/.test(target.pathname)
    ) {
      throw new Error('Medição de autorização exige banco local descartável.');
    }
    const load = createRequire(join(process.cwd(), 'package.json'));
    const { createPostgresClient } = load(
      './apps/api/dist/database/postgres.js',
    ) as typeof import('../../apps/api/src/database/postgres');
    const { loadAuthorization } = load(
      './apps/api/dist/administration/authorization.js',
    ) as typeof import('../../apps/api/src/administration/authorization');
    const db = createPostgresClient(databaseUrl!);
    try {
      const account = await db.user.findUniqueOrThrow({
        where: { emailNormalized: 'qa-admin@example.invalid' },
      });
      for (let sequence = 0; sequence < count; sequence++) {
        await measured(
          'autorizacao_direta',
          () => loadAuthorization(db, account.id),
          (value) => value.capabilities.includes('admin.users.read'),
        );
      }
    } finally {
      await db.$disconnect();
    }
    const derive = promisify(argon2);
    const kdfStart = process.cpuUsage();
    for (let sequence = 0; sequence < count; sequence++) {
      await measured(
        'argon2id_direto',
        () =>
          derive('argon2id', {
            message: Buffer.from('fixture local de medição'),
            nonce: randomBytes(16),
            memory: 65536,
            passes: 3,
            parallelism: 4,
            tagLength: 32,
          }),
        (tag) => tag.length === 32,
      );
    }
    const kdfCpu = process.cpuUsage(kdfStart);
    const readings = [...metrics.entries()].map(([label, value]) => {
      expect(value.errors, label).toBe(0);
      return { label, ...medianStats(value.samples), errors: value.errors };
    });
    console.log(
      'AUDIT_PERFORMANCE ' +
        JSON.stringify({
          node: process.version,
          cpu: cpus()[0]?.model.trim(),
          threads: cpus().length,
          ramMiB: Math.round(totalmem() / 1048576),
          httpWindowMs,
          serverCpu: after.map((end) => ({
            ...end,
            deltaCpuMs:
              end.cpuMs! -
              (before.find((start) => start.port === end.port)?.cpuMs ??
                end.cpuMs!),
          })),
          kdfClientCpuMs: Math.round((kdfCpu.user + kdfCpu.system) / 1000),
          clientPeakRssKiB: process.resourceUsage().maxRSS,
          readings,
        }),
    );
  } finally {
    await Promise.all(
      [...clients, administrator].map((actor) => actor.dispose()),
    );
  }
});
