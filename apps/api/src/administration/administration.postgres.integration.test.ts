import { randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { AccountSecurity } from '../auth/account-security';
import { AuthService } from '../auth/auth.service';
import { digest, SESSION_ABSOLUTE } from '../auth/auth-settings';
import { databaseClock } from '../auth/identity-audit';
import { IdentityRateLimit } from '../auth/identity-rate-limit';
import { SessionSecurity } from '../auth/session-security';
import { IdentityDatabase } from '../database/identity-database';
import { AdministrationService } from './administration.service';
import { loadAuthorization } from './authorization';
import { createInitialAdministrator } from './initial-administrator';

function isolatedFixtureUrl(): string {
  const url = URL.parse(process.env.QA_IDENTITY_TEST_DATABASE_URL ?? '');
  if (
    !url ||
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['127.0.0.1', '[::1]'].includes(url.hostname) ||
    !/^\/qa_identity_[a-f0-9]{12}$/.test(url.pathname) ||
    !url.username ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Informe QA_IDENTITY_TEST_DATABASE_URL de um PostgreSQL descartável em loopback.',
    );
  }
  return url.toString();
}

const testOrigin = 'http://127.0.0.1:43129';
const firstEmail = 'primeiro@example.invalid';
const secondEmail = 'segundo@example.invalid';
const syntheticHash = 'fixture-sintetica-sem-credencial-utilizavel';

function asRequest(method: string, headers: Record<string, string>): Request {
  // The service consumes only these request properties; gate E2E exercises real ingress.
  return {
    method,
    get: (name: string) => headers[name.toLowerCase()],
  } as Request;
}

async function actor(
  database: IdentityDatabase,
  security: SessionSecurity,
  userId: string,
) {
  const token = randomBytes(32).toString('base64url');
  const now = await databaseClock(database);
  await database.session.create({
    data: {
      userId,
      tokenDigest: Uint8Array.from(digest('session', token)),
      keyVersion: 1,
      createdAt: now,
      lastActivityAt: now,
      absoluteExpiresAt: new Date(now.getTime() + SESSION_ABSOLUTE),
    },
  });
  const headers = { cookie: 'qa_session=' + token, origin: testOrigin };
  const challenge = security.challenge(
    asRequest('GET', headers),
    {} as Response,
    token,
  );
  return {
    id: userId,
    request: (method: string) =>
      asRequest(method, { ...headers, 'x-csrf-token': challenge.csrfToken }),
  };
}

describe('Etapa 03: administração no PostgreSQL descartável', () => {
  let database: IdentityDatabase | undefined;

  beforeAll(() => {
    vi.stubEnv('DATABASE_URL', isolatedFixtureUrl());
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('AUTH_ORIGIN', testOrigin);
    vi.stubEnv('AUTH_TOKEN_KEY', randomBytes(32).toString('base64url'));
    database = new IdentityDatabase();
  });

  afterAll(async () => {
    try {
      await database?.$disconnect();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('mantém o relógio de validade em UTC mesmo em uma sessão não UTC', async () => {
    if (!database) throw new Error('Banco descartável indisponível.');
    const poolZone = await database.$queryRaw<
      Array<{ zone: string }>
    >`SELECT current_setting('TimeZone') AS zone`;
    expect(poolZone[0]?.zone).toBe('UTC');

    await database.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL TIME ZONE 'America/Sao_Paulo'`;
      const zone = await tx.$queryRaw<
        Array<{ zone: string }>
      >`SELECT current_setting('TimeZone') AS zone`;
      expect(zone[0]?.zone).toBe('America/Sao_Paulo');
      const clock = await databaseClock(tx);
      const reference = await tx.$queryRaw<
        Array<{ utc: string }>
      >`SELECT to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS utc`;
      expect(reference[0]).toBeDefined();
      if (!reference[0]) throw new Error('Referência UTC indisponível.');
      expect(
        Math.abs(clock.getTime() - Date.parse(reference[0].utc)),
      ).toBeLessThan(5_000);
    });
  });

  it('serializa bootstrap, protege a última administração e aplica unicidade ativa de equipe', async () => {
    if (!database) throw new Error('Banco descartável indisponível.');
    const db = database;
    const settings = {
      email: firstEmail,
      emailNormalized: firstEmail,
      displayName: 'Administrador fictício',
      passwordHash: syntheticHash,
      operatorId: 'operador-fixture',
    };
    const initial = await Promise.allSettled([
      createInitialAdministrator(db, settings),
      createInitialAdministrator(db, settings),
    ]);
    expect(initial.map((attempt) => attempt.status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    const initialAdmin = await db.user.findUniqueOrThrow({
      where: { emailNormalized: firstEmail },
      select: { id: true },
    });
    const bootstrapEvents = await db.auditLog.findMany({
      where: { action: 'identity.bootstrap.admin_created' },
      select: { subjectUserId: true, actorId: true, actorKind: true },
    });
    expect(bootstrapEvents).toEqual([
      {
        subjectUserId: initialAdmin.id,
        actorId: null,
        actorKind: 'LOCAL_OPERATOR',
      },
    ]);

    const role = await db.role.findUniqueOrThrow({ where: { code: 'ADM' } });
    const second = await db.user.create({
      data: {
        email: secondEmail,
        emailNormalized: secondEmail,
        displayName: 'Segundo administrador fictício',
        passwordHash: syntheticHash,
      },
      select: { id: true },
    });
    await db.userRole.create({
      data: {
        userId: second.id,
        roleId: role.id,
        grantedById: initialAdmin.id,
      },
    });

    const security = new SessionSecurity();
    const auth = new AuthService(
      db,
      new AccountSecurity(),
      security,
      new IdentityRateLimit(db),
    );
    const service = new AdministrationService(db, auth);
    const [firstActor, secondActor] = await Promise.all([
      actor(db, security, initialAdmin.id),
      actor(db, security, second.id),
    ]);
    const decision = {
      effect: 'DENY',
      expectedEffect: 'NONE',
      reason: 'ACCESS_REVIEW',
    } as const;
    const restrictions = await Promise.allSettled([
      service.updatePermission(
        firstActor.request('PUT'),
        secondActor.id,
        'admin.users.read',
        decision,
      ),
      service.updatePermission(
        secondActor.request('PUT'),
        firstActor.id,
        'admin.roles.read',
        decision,
      ),
    ]);
    expect(restrictions.map((attempt) => attempt.status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    const denied = restrictions.find(
      (attempt) => attempt.status === 'rejected',
    );
    expect(denied?.reason).toMatchObject({ status: 409 });
    const complete =
      restrictions[0]?.status === 'fulfilled' ? firstActor : secondActor;
    const partial = complete === firstActor ? secondActor : firstActor;

    await expect(
      service.changeStatus(
        complete.request('POST'),
        complete.id,
        true,
        'ACCESS_REVIEW',
      ),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      service.replaceRoles(partial.request('PUT'), complete.id, {
        roleCodes: [],
        expectedRoleCodes: ['ADM'],
        reason: 'ROLE_CHANGE',
      }),
    ).rejects.toMatchObject({ status: 409 });
    expect(await loadAuthorization(db, complete.id)).toMatchObject({
      roleCodes: ['ADM'],
      capabilities: expect.arrayContaining([
        'admin.users.read',
        'admin.roles.read',
      ]),
    });
    expect(
      (await db.user.findUniqueOrThrow({ where: { id: complete.id } }))
        .disabledAt,
    ).toBeNull();

    const teams = await Promise.allSettled([
      service.createTeam(complete.request('POST'), { name: 'Equipe QÁ' }),
      service.createTeam(partial.request('POST'), { name: 'equipe qÁ' }),
    ]);
    const created = teams.find((entry) => entry.status === 'fulfilled');
    expect(teams.map((attempt) => attempt.status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(
      teams.find((entry) => entry.status === 'rejected')?.reason,
    ).toMatchObject({ status: 409 });
    if (!created) throw new Error('Equipe descartável não criada.');
    await service.changeMember(
      complete.request('PUT'),
      created.value.id,
      partial.id,
      true,
    );
    await service.changeMember(
      complete.request('PUT'),
      created.value.id,
      partial.id,
      true,
    );
    expect(
      await service.listMembers(complete.request('GET'), created.value.id, {
        limit: 25,
      }),
    ).toEqual({
      items: [
        {
          userId: partial.id,
          displayName: expect.any(String),
          addedAt: expect.any(Date),
        },
      ],
      nextCursor: null,
    });
    await service.changeMember(
      complete.request('DELETE'),
      created.value.id,
      partial.id,
      false,
    );
    expect(
      await service.listMembers(complete.request('GET'), created.value.id, {
        limit: 25,
      }),
    ).toEqual({ items: [], nextCursor: null });
    const membershipAudit = await db.auditLog.findMany({
      where: { resourceId: created.value.id, subjectUserId: partial.id },
      select: { action: true },
    });
    expect(membershipAudit.map((entry) => entry.action).sort()).toEqual([
      'identity.team.member_added',
      'identity.team.member_removed',
    ]);
    await service.archiveTeam(
      complete.request('POST'),
      created.value.id,
      'TEAM_REORGANIZATION',
    );
    const replacement = await service.createTeam(complete.request('POST'), {
      name: 'EQUIPE QÁ',
    });
    expect(replacement.id).not.toBe(created.value.id);
  }, 20_000);
});
