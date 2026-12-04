import { randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  expect,
  request,
  test,
  type APIRequestContext,
} from '@playwright/test';

const origin = 'http://127.0.0.1:43220';
const adminEmail = 'qa-admin@example.invalid';
const adminPassword = 'Amostra-Adm!42';
const fixturePassword = 'CargaSintetica!56';
const reason = { reason: 'ACCESS_REVIEW' };

async function client() {
  return request.newContext({
    baseURL: origin,
    extraHTTPHeaders: { Origin: origin },
  });
}

async function csrf(actor: APIRequestContext) {
  const response = await actor.get('/api/v1/auth/csrf');
  expect(response.status()).toBe(200);
  return ((await response.json()) as { csrfToken: string }).csrfToken;
}

async function change(
  actor: APIRequestContext,
  method: 'POST' | 'PUT' | 'DELETE' | 'PATCH',
  path: string,
  data?: object,
) {
  const token = await csrf(actor);
  return actor.fetch('/api/v1' + path, {
    method,
    data,
    headers: { 'X-CSRF-Token': token },
  });
}

async function signIn(
  actor: APIRequestContext,
  email: string,
  password: string,
) {
  return change(actor, 'POST', '/auth/sessions', { email, password });
}

async function captures(email: string, kind: string) {
  const directory = process.env.AUTH_CAPTURE_DIR;
  if (!directory) throw new Error('Capturador descartável indisponível.');
  const tokens: string[] = [];
  for (const file of await readdir(directory)) {
    if (!/^qa-identity-[a-f0-9-]+\.json$/.test(file)) continue;
    try {
      const record = JSON.parse(
        await readFile(join(directory, file), 'utf8'),
      ) as {
        recipient: string;
        kind: string;
        link: string;
      };
      if (record.recipient !== email || record.kind !== kind) continue;
      const token = new URLSearchParams(new URL(record.link).hash.slice(1)).get(
        'token',
      );
      if (token) tokens.push(token);
    } catch {
      // A write still in progress is retried by the caller.
    }
  }
  return tokens;
}

test('@audit sessões simultâneas, revogação seletiva e ciclo de desativação', async () => {
  const admin = await client();
  const first = await client();
  const other = await client();
  const relogin = await client();
  const email = 'carga-qa-0@example.invalid';
  try {
    expect((await signIn(admin, adminEmail, adminPassword)).status()).toBe(201);
    for (const actor of [first, other]) {
      expect((await signIn(actor, email, fixturePassword)).status()).toBe(201);
    }
    const profile = (await (await first.get('/api/v1/auth/me')).json()) as {
      id: string;
      roleCodes: string[];
    };
    expect(profile.roleCodes).toEqual([]);
    const own = (await (await first.get('/api/v1/auth/sessions')).json()) as {
      items: { id: string; current: boolean }[];
    };
    expect(own.items).toHaveLength(2);
    const second = own.items.find(({ current }) => !current);
    if (!second) throw new Error('Segunda sessão indisponível.');
    expect((await first.get('/api/v1/auth/sessions/current')).status()).toBe(
      200,
    );
    expect(
      (await change(first, 'POST', '/auth/sessions/current/activity')).status(),
    ).toBe(204);
    expect(
      (
        await change(first, 'DELETE', '/auth/sessions/' + randomUUID())
      ).status(),
    ).toBe(404);
    expect(
      (await change(first, 'DELETE', '/auth/sessions/' + second.id)).status(),
    ).toBe(204);
    expect((await other.get('/api/v1/auth/me')).status()).toBe(401);
    expect((await first.get('/api/v1/auth/me')).status()).toBe(200);

    expect(
      (
        await change(
          admin,
          'POST',
          '/users/' + profile.id + '/deactivate',
          reason,
        )
      ).status(),
    ).toBe(204);
    expect((await first.get('/api/v1/auth/me')).status()).toBe(401);
    const disabled = await signIn(relogin, email, fixturePassword);
    const wrong = await signIn(
      relogin,
      'inexistente-auditoria@example.invalid',
      fixturePassword,
    );
    expect(disabled.status()).toBe(401);
    expect(await disabled.json()).toEqual(await wrong.json());
    expect(
      (
        await change(admin, 'POST', '/users/' + profile.id + '/reactivate', {
          reason: 'ACCESS_RESTORED',
        })
      ).status(),
    ).toBe(204);
    expect((await first.get('/api/v1/auth/me')).status()).toBe(401);
    expect((await signIn(relogin, email, fixturePassword)).status()).toBe(201);
    expect(
      (
        await change(
          admin,
          'POST',
          '/users/' + profile.id + '/sessions/revoke-all',
          reason,
        )
      ).status(),
    ).toBe(204);
    expect((await relogin.get('/api/v1/auth/me')).status()).toBe(401);
  } finally {
    await Promise.all(
      [admin, first, other, relogin].map((actor) => actor.dispose()),
    );
  }
});

test('@audit composição, DENY e revogação imediata no backend', async () => {
  const admin = await client();
  const subject = await client();
  try {
    expect((await signIn(admin, adminEmail, adminPassword)).status()).toBe(201);
    expect(
      (
        await signIn(subject, 'carga-qa-1@example.invalid', fixturePassword)
      ).status(),
    ).toBe(201);
    const { id } = (await (await subject.get('/api/v1/auth/me')).json()) as {
      id: string;
    };
    const userPath = '/users/' + id;
    expect((await admin.get('/api/v1' + userPath)).status()).toBe(200);
    expect((await admin.get('/api/v1/roles/ADM')).status()).toBe(200);
    expect((await admin.get('/api/v1/permissions')).status()).toBe(200);
    expect((await admin.get('/api/v1' + userPath + '/roles')).status()).toBe(
      200,
    );
    expect(
      (await admin.get('/api/v1' + userPath + '/permissions')).status(),
    ).toBe(200);
    expect(
      (
        await change(admin, 'PATCH', userPath, {
          displayName: 'Atualizado em auditoria',
        })
      ).status(),
    ).toBe(200);
    expect(
      (await change(admin, 'PATCH', userPath, { role: 'ADM' })).status(),
    ).toBe(422);
    expect(
      (
        await change(admin, 'PUT', userPath + '/roles', {
          roleCodes: ['QA', 'DEV'],
          expectedRoleCodes: [],
          reason: 'ROLE_CHANGE',
        })
      ).status(),
    ).toBe(204);
    expect(
      (
        (await (await subject.get('/api/v1/auth/me')).json()) as {
          roleCodes: string[];
        }
      ).roleCodes.sort(),
    ).toEqual(['DEV', 'QA']);
    expect((await subject.get('/api/v1/users')).status()).toBe(403);
    const grant = userPath + '/permissions/admin.invitations.issue';
    expect(
      (
        await change(subject, 'PUT', grant, {
          effect: 'ALLOW',
          expectedEffect: 'NONE',
          ...reason,
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await change(admin, 'PUT', grant, {
          effect: 'ALLOW',
          expectedEffect: 'NONE',
          ...reason,
        })
      ).status(),
    ).toBe(204);
    expect(
      (
        await change(subject, 'POST', '/auth/invitations', {
          email: adminEmail,
        })
      ).status(),
    ).toBe(202);
    expect(
      (
        await change(admin, 'PUT', grant, {
          effect: 'DENY',
          expectedEffect: 'ALLOW',
          ...reason,
        })
      ).status(),
    ).toBe(204);
    expect(
      (
        await change(subject, 'POST', '/auth/invitations', {
          email: adminEmail,
        })
      ).status(),
    ).toBe(403);
  } finally {
    await Promise.all([admin, subject].map((actor) => actor.dispose()));
  }
});

test('@audit rotação, revogação e consumo único concorrente de convites', async () => {
  const admin = await client();
  const guest = await client();
  const other = await client();
  const email = 'auditoria-convite@example.invalid';
  try {
    expect((await signIn(admin, adminEmail, adminPassword)).status()).toBe(201);
    const issued = await change(admin, 'POST', '/auth/invitations', { email });
    expect(issued.status()).toBe(201);
    const { id, createdAt, expiresAt } = (await issued.json()) as {
      id: string;
      createdAt: string;
      expiresAt: string;
    };
    expect(Date.parse(expiresAt) - Date.parse(createdAt)).toBe(
      72 * 60 * 60 * 1000,
    );
    expect((await admin.get('/api/v1/auth/invitations/' + id)).status()).toBe(
      200,
    );
    expect(
      (await admin.get('/api/v1/auth/invitations?state=PENDING')).status(),
    ).toBe(200);
    expect((await guest.get('/api/v1/auth/invitations/' + id)).status()).toBe(
      401,
    );
    await expect
      .poll(async () => (await captures(email, 'invitation')).length)
      .toBe(1);
    const old = (await captures(email, 'invitation'))[0];
    if (!old) throw new Error('Token sintético indisponível.');
    const result = await change(
      admin,
      'POST',
      '/auth/invitations/' + id + '/resend',
    );
    expect(result.status()).toBe(201);
    const freshId = ((await result.json()) as { id: string }).id;
    expect(freshId).not.toBe(id);
    expect(
      (
        await change(guest, 'POST', '/auth/invitations/validate', {
          token: old,
        })
      ).status(),
    ).toBe(422);
    await expect
      .poll(async () => (await captures(email, 'invitation')).length)
      .toBe(2);
    const fresh = (await captures(email, 'invitation')).find(
      (token) => token !== old,
    );
    if (!fresh) throw new Error('Novo token sintético indisponível.');
    const statuses = await Promise.all(
      [guest, other].map(async (actor) =>
        (
          await change(actor, 'POST', '/auth/invitations/accept', {
            token: fresh,
            displayName: 'Consumo concorrente de auditoria',
            password: 'AceitacaoSintetica!56',
          })
        ).status(),
      ),
    );
    expect(statuses.sort()).toEqual([204, 422]);
    const revocable = await change(admin, 'POST', '/auth/invitations', {
      email: 'revogavel-auditoria@example.invalid',
    });
    expect(revocable.status()).toBe(201);
    const revocableId = ((await revocable.json()) as { id: string }).id;
    expect(
      (
        await change(
          admin,
          'POST',
          '/auth/invitations/' + revocableId + '/revoke',
        )
      ).status(),
    ).toBe(204);
    expect(
      (
        await change(
          admin,
          'POST',
          '/auth/invitations/' + revocableId + '/resend',
        )
      ).status(),
    ).toBe(409);
  } finally {
    await Promise.all([admin, guest, other].map((actor) => actor.dispose()));
  }
});

test('@audit recuperação substitui o pedido anterior e respeita limite e expiração', async () => {
  const actor = await client();
  const email = 'carga-qa-2@example.invalid';
  try {
    const receipts = [];
    for (const count of [1, 2, 3, 4]) {
      receipts.push(
        await change(actor, 'POST', '/auth/password-reset/requests', { email }),
      );
      await expect
        .poll(async () => (await captures(email, 'password-reset')).length)
        .toBe(Math.min(count, 3));
    }
    const first = receipts[0];
    if (!first) throw new Error('Comprovante de recuperação indisponível.');
    const expected = await first.json();
    for (const receipt of receipts) {
      expect(receipt.status()).toBe(202);
      expect(await receipt.json()).toEqual(expected);
    }
    const tokens = await captures(email, 'password-reset');
    const results = [];
    for (const token of tokens) {
      results.push(
        (
          await change(actor, 'POST', '/auth/password-reset/validate', {
            token,
          })
        ).status(),
      );
    }
    expect(results.sort()).toEqual([204, 422, 422]);
    // These fixture tokens were issued by the local seed before their lifetime elapsed.
    const expiredInvite = Buffer.alloc(32, 71).toString('base64url');
    const expiredReset = Buffer.alloc(32, 72).toString('base64url');
    expect(
      (
        await change(actor, 'POST', '/auth/invitations/validate', {
          token: expiredInvite,
        })
      ).status(),
    ).toBe(422);
    expect(
      (
        await change(actor, 'POST', '/auth/password-reset/validate', {
          token: expiredReset,
        })
      ).status(),
    ).toBe(422);
  } finally {
    await actor.dispose();
  }
});

test('@audit limite de falhas no login preserva resposta uniforme', async () => {
  const actor = await client();
  try {
    const email = 'carga-qa-3@example.invalid';
    let denied: unknown;
    for (let attempt = 0; attempt < 5; attempt++) {
      const result = await signIn(actor, email, 'SenhaIncorretaFixture!4');
      expect(result.status()).toBe(401);
      const response: unknown = await result.json();
      if (attempt === 0) denied = response;
      else expect(response).toEqual(denied);
    }
    const limited = await signIn(actor, email, fixturePassword);
    expect(limited.status()).toBe(401);
    expect(await limited.json()).toEqual(denied);
    expect(limited.headers()['retry-after']).toBeUndefined();
    const available = await signIn(
      actor,
      'carga-qa-4@example.invalid',
      fixturePassword,
    );
    expect(available.status()).toBe(201);
  } finally {
    await actor.dispose();
  }
});
