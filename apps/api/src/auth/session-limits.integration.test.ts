import { randomUUID } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { IdentityDatabase } from '../database/identity-database';
import { AccountSecurity } from './account-security';
import { AuthService } from './auth.service';
import { digest, MINUTE, SESSION_ABSOLUTE } from './auth-settings';
import { IdentityRateLimit } from './identity-rate-limit';
import { newToken, SessionSecurity } from './session-security';

const origin = 'http://127.0.0.1:43220';

function disposableUrl() {
  const value = process.env.QA_IDENTITY_TEST_DATABASE_URL;
  const target = value && URL.canParse(value) ? new URL(value) : undefined;
  if (
    !target ||
    target.protocol !== 'postgresql:' ||
    target.hostname !== '127.0.0.1' ||
    !/^\/qa_identity_[0-9a-f]{12}$/.test(target.pathname) ||
    target.search ||
    target.hash
  ) {
    throw new Error('Use somente um PostgreSQL descartável local da Etapa 03.');
  }
  return target.toString();
}

function request(method: string, token?: string, csrf?: string): Request {
  return {
    method,
    get(header: string) {
      if (header === 'Origin') return origin;
      if (header === 'Cookie' && token) return 'qa_session=' + token;
      if (header === 'X-CSRF-Token') return csrf;
      return undefined;
    },
  } as Request;
}

describe('Limites de sessão contra PostgreSQL descartável', () => {
  let database: IdentityDatabase;
  let auth: AuthService;
  let security: SessionSecurity;

  beforeAll(() => {
    vi.stubEnv('DATABASE_URL', disposableUrl());
    vi.stubEnv('AUTH_ORIGIN', origin);
    vi.stubEnv('AUTH_TOKEN_KEY', Buffer.alloc(32, 19).toString('base64url'));
    database = new IdentityDatabase();
    security = new SessionSecurity();
    auth = new AuthService(
      database,
      new AccountSecurity(),
      security,
      new IdentityRateLimit(database),
    );
  });
  afterAll(async () => {
    await database?.$disconnect();
    vi.unstubAllEnvs();
  });

  async function session(age: number, idle: number) {
    const email = randomUUID() + '@example.invalid';
    const user = await database.user.create({
      data: {
        email,
        emailNormalized: email,
        displayName: 'Fixture de sessão',
        passwordHash: 'fixture-sem-login',
      },
    });
    const [clock] = await database.$queryRaw<Array<{ now: bigint }>>`
      SELECT floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint AS now
    `;
    if (!clock) throw new Error('Relógio da fixture indisponível.');
    const now = Number(clock.now);
    const token = newToken();
    const row = await database.session.create({
      data: {
        userId: user.id,
        tokenDigest: digest('session', token),
        keyVersion: 1,
        createdAt: new Date(now - age),
        lastActivityAt: new Date(now - idle),
        absoluteExpiresAt: new Date(now - age + SESSION_ABSOLUTE),
      },
    });
    return { token, row };
  }

  it('nega pedido sem autenticação e recusa inatividade a partir de 60 minutos', async () => {
    await expect(auth.current(request('GET'))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    const active = await session(65 * MINUTE, 59 * MINUTE + 30_000);
    const expired = await session(65 * MINUTE, 60 * MINUTE);
    await expect(
      auth.current(request('GET', active.token)),
    ).resolves.toMatchObject({ id: active.row.id });
    await expect(
      auth.current(request('GET', expired.token)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('recusa a sessão após 12 horas mesmo com atividade recente', async () => {
    const active = await session(SESSION_ABSOLUTE - 30_000, 2 * MINUTE);
    const expired = await session(SESSION_ABSOLUTE, 2 * MINUTE);
    await expect(
      auth.current(request('GET', active.token)),
    ).resolves.toMatchObject({ id: active.row.id });
    await expect(
      auth.current(request('GET', expired.token)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('revoga a sessão no logout, limpa os cookies e mantém o evento auditável', async () => {
    const { row, token } = await session(5 * MINUTE, MINUTE);
    const clearCookie = vi.fn();
    const response = { clearCookie } as unknown as Response;
    const { csrfToken } = security.challenge(
      request('GET', token),
      response,
      token,
    );
    await auth.end(request('DELETE', token, csrfToken), response);
    expect(clearCookie.mock.calls.map(([name]) => name)).toEqual([
      'qa_session',
      'qa_pre_auth',
    ]);

    const stored = await database.session.findUniqueOrThrow({
      where: { id: row.id },
    });
    expect(stored.revokedAt).toBeInstanceOf(Date);
    expect(stored.revocationReason).toBe('LOGOUT');
    expect(
      await database.auditLog.findFirst({
        where: {
          actorId: row.userId,
          resourceId: row.id,
          action: 'identity.session.logout',
        },
      }),
    ).not.toBeNull();
    await expect(auth.current(request('GET', token))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
