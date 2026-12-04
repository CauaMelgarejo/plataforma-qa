import { expect, test, type APIRequestContext } from '@playwright/test';
import { cpus, totalmem } from 'node:os';
import { performance } from 'node:perf_hooks';
import {
  addMember,
  adminEmail,
  adminPassword,
  assignRoles,
  change,
  createProject,
  projectPath,
  signIn,
  signInFixture,
  type Actor,
} from './actors';

const virtualUsers = 20;
const rounds = 5;
const records = 48;

type Measurement = {
  n: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  errors: number;
};

async function sample(actor: Actor, endpoint: string) {
  const start = performance.now();
  try {
    const response = await actor.client.get('/api/v1' + endpoint);
    const ok = response.status() === 200;
    await response.dispose();
    return { duration: performance.now() - start, ok };
  } catch {
    return { duration: performance.now() - start, ok: false };
  }
}

function metrics(samples: { duration: number; ok: boolean }[]): Measurement {
  const sorted = samples.map(({ duration }) => duration).sort((a, b) => a - b);
  const at = (quantile: number) =>
    Math.round(sorted[Math.ceil(sorted.length * quantile) - 1] ?? 0);
  return {
    n: sorted.length,
    p50Ms: at(0.5),
    p95Ms: at(0.95),
    p99Ms: at(0.99),
    errors: samples.filter(({ ok }) => !ok).length,
  };
}

test('mede leituras de projetos e requisitos com vinte usuários em loopback', async ({
  baseURL,
}, info) => {
  test.setTimeout(120_000);
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const project = await createProject(admin);
    const path = projectPath(project);
    const actors: Actor[] = [];
    let revision = project.revision;
    for (let index = 0; index < virtualUsers; index++) {
      const user = await signInFixture(baseURL!, contexts, index);
      await assignRoles(admin, user, ['VIS']);
      revision = (await addMember(admin, project, user, revision))
        .projectRevision;
      actors.push(user);
    }

    const module = await change<{ id: string }>(
      admin,
      'POST',
      path + '/modules',
      {
        name: 'Volume sintético inicial',
        expectedTreeRevision: project.treeRevision,
      },
      201,
    );
    const ids: string[] = [];
    for (let index = 1; index <= records; index++) {
      const requirement = await change<{ id: string }>(
        admin,
        'POST',
        path + '/requirements',
        {
          title: 'Requisito sintético ' + String(index),
          description:
            'Texto de ensaio sintético, sem dados de produção.'.repeat(10),
          ...(index % 2 ? { moduleId: module.id } : {}),
        },
        201,
      );
      ids.push(requirement.id);
    }
    const endpoints: Record<string, string> = {
      'projetos-lista': '/projects?limit=10',
      'projeto-detalhe': path,
      'modulos-lista': path + '/modules?limit=10',
      'requisitos-lista': path + '/requirements?limit=10',
      'requisito-detalhe': path + '/requirements/' + ids[0],
      rastreabilidade: path + '/requirements/matrix?limit=10',
    };
    const report: Record<string, Measurement> = {};
    for (const [label, endpoint] of Object.entries(endpoints)) {
      const warmup = await Promise.all(
        actors.map((actor) => sample(actor, endpoint)),
      );
      expect(
        warmup.every(({ ok }) => ok),
        'Aquecimento de ' + label,
      ).toBe(true);
      const measurements = [];
      for (let round = 0; round < rounds; round++) {
        measurements.push(
          ...(await Promise.all(
            actors.map((actor) => sample(actor, endpoint)),
          )),
        );
      }
      report[label] = metrics(measurements);
    }
    const result = {
      virtualUsers,
      rounds,
      records,
      environment: 'Next BFF e Nest em loopback com PostgreSQL isolado',
      node: process.version,
      cpu: cpus()[0]?.model,
      memoryBytes: totalmem(),
      reports: report,
    };
    const payload = JSON.stringify(result, null, 2);
    await info.attach('latencia-projetos.json', {
      contentType: 'application/json',
      body: payload,
    });
    process.stdout.write('QA_PROJECTS_BENCH ' + JSON.stringify(result) + '\n');
    for (const [label, measure] of Object.entries(report)) {
      expect(measure.errors, label + ' erros').toBe(0);
      expect(measure.p95Ms, label + ' P95 em loopback').toBeLessThanOrEqual(
        500,
      );
    }
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});
