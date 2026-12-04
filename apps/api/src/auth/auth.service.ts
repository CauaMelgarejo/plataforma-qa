import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { loadAuthorization } from '../administration/authorization';
import type { Prisma, Session } from '../database/generated/client';
import { IdentityDatabase } from '../database/identity-database';
import { AccountSecurity, normalizeEmail } from './account-security';
import {
  digest,
  MINUTE,
  SESSION_ABSOLUTE,
  SESSION_IDLE,
} from './auth-settings';
import {
  databaseClock,
  lockAccount,
  writeIdentityAudit,
} from './identity-audit';
import { IdentityRateLimit } from './identity-rate-limit';
import { newToken, SessionSecurity } from './session-security';

export type PageQuery = { cursor?: string; limit: number };

function canUseSession(session: Session, now: Date) {
  return (
    session.revokedAt === null &&
    session.absoluteExpiresAt > now &&
    session.lastActivityAt.getTime() + SESSION_IDLE > now.getTime()
  );
}

function publicSession(session: Session, current: string) {
  return {
    id: session.id,
    createdAt: session.createdAt,
    lastActivityAt: session.lastActivityAt,
    absoluteExpiresAt: session.absoluteExpiresAt,
    idleExpiresAt: new Date(
      Math.min(
        session.absoluteExpiresAt.getTime(),
        session.lastActivityAt.getTime() + SESSION_IDLE,
      ),
    ),
    current: session.id === current,
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: IdentityDatabase,
    private readonly passwords: AccountSecurity,
    private readonly security: SessionSecurity,
    private readonly rates: IdentityRateLimit,
  ) {}

  clearSession(response: Response) {
    this.security.clearSession(response);
  }

  private async findSession(
    request: Request,
    db: Prisma.TransactionClient,
    lock: boolean,
  ) {
    const token = this.security.readSession(request);
    if (!token) return undefined;
    const where = { tokenDigest: digest('session', token) };
    let session = await db.session.findUnique({
      where,
      include: { user: { select: { disabledAt: true } } },
    });
    if (!session || session.user.disabledAt) return undefined;
    if (lock) {
      await lockAccount(db, session.userId);
      session = await db.session.findUnique({
        where,
        include: { user: { select: { disabledAt: true } } },
      });
      if (!session || session.user.disabledAt) return undefined;
    }
    const now = await databaseClock(db);
    return canUseSession(session, now) ? { session, token, now } : undefined;
  }

  async requireSession(request: Request, db?: Prisma.TransactionClient) {
    const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
    const result = await this.findSession(
      request,
      db ?? this.db,
      db !== undefined && unsafe,
    );
    if (!result) throw new UnauthorizedException();
    if (unsafe) this.security.requireCsrf(request, result.token);
    return result.session;
  }

  async requirePublicCsrf(request: Request) {
    const result = await this.findSession(request, this.db, false);
    this.security.requireCsrf(request, result?.token);
  }

  async csrf(request: Request, response: Response) {
    this.security.validateOrigin(request, false);
    await this.rates.csrfOrigin();
    const session = await this.findSession(request, this.db, false);
    return this.security.challenge(request, response, session?.token);
  }

  async login(
    request: Request,
    response: Response,
    email: string,
    password: string,
  ) {
    await this.requirePublicCsrf(request);
    const emailNormalized = normalizeEmail(email);
    const reservation = await this.rates.login(emailNormalized);
    if (!reservation) throw new UnauthorizedException();

    const user = await this.db.user.findUnique({ where: { emailNormalized } });
    const verification = await this.passwords.verifyPassword(
      password,
      user?.disabledAt === null ? user.passwordHash : undefined,
    );
    const result = await this.db.$transaction(async (tx) => {
      const userId = user?.id;
      if (userId) await lockAccount(tx, userId);
      const fresh = userId
        ? await tx.user.findUnique({ where: { id: userId } })
        : null;
      const valid =
        verification.valid &&
        fresh !== null &&
        fresh.disabledAt === null &&
        fresh.passwordHash === user?.passwordHash;
      if (!(await this.rates.finishLogin(tx, reservation, valid)))
        return undefined;
      if (!valid) {
        await writeIdentityAudit(tx, {
          action: 'identity.session.authentication_failed',
          resourceKind: 'Session',
          outcome: 'REJECTED',
        });
        return undefined;
      }
      const token = newToken();
      const now = await databaseClock(tx);
      const session = await tx.session.create({
        data: {
          userId: fresh.id,
          tokenDigest: digest('session', token),
          keyVersion: 1,
          createdAt: now,
          lastActivityAt: now,
          absoluteExpiresAt: new Date(now.getTime() + SESSION_ABSOLUTE),
        },
      });
      if (verification.upgradedHash) {
        await tx.user.update({
          where: { id: fresh.id },
          data: { passwordHash: verification.upgradedHash },
        });
      }
      await writeIdentityAudit(tx, {
        action: 'identity.session.login',
        actorId: fresh.id,
        resourceKind: 'Session',
        resourceId: session.id,
      });
      return { session, token };
    });

    if (!result) throw new UnauthorizedException();
    this.security.issueSession(
      response,
      result.token,
      result.session.absoluteExpiresAt,
    );
    return publicSession(result.session, result.session.id);
  }

  async profile(request: Request) {
    const session = await this.requireSession(request);
    const user = await this.db.user.findUniqueOrThrow({
      where: { id: session.userId },
    });
    const access = await loadAuthorization(this.db, user.id);
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      ...access,
    };
  }

  async current(request: Request) {
    const session = await this.requireSession(request);
    return publicSession(session, session.id);
  }

  async list(request: Request, { cursor, limit }: PageQuery) {
    const session = await this.requireSession(request);
    if (
      cursor &&
      !(await this.db.session.findFirst({
        where: { id: cursor, userId: session.userId },
      }))
    ) {
      throw new UnprocessableEntityException();
    }
    const now = await databaseClock(this.db);
    const records = await this.db.session.findMany({
      where: {
        userId: session.userId,
        revokedAt: null,
        absoluteExpiresAt: { gt: now },
        lastActivityAt: { gt: new Date(now.getTime() - SESSION_IDLE) },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit + 1,
    });
    const items = records
      .slice(0, limit)
      .map((row) => publicSession(row, session.id));
    return {
      items,
      nextCursor: records.length > limit ? (items.at(-1)?.id ?? null) : null,
    };
  }

  async recordActivity(request: Request) {
    const principal = await this.requireSession(request);
    await this.rates.activity(principal.id);
    await this.db.$transaction(async (tx) => {
      const session = await this.requireSession(request, tx);
      const now = await databaseClock(tx);
      if (!canUseSession(session, now)) throw new UnauthorizedException();
      const cutoff = new Date(now.getTime() - MINUTE);
      if (session.lastActivityAt > cutoff) return;
      await tx.session.update({
        where: { id: session.id },
        data: { lastActivityAt: now },
      });
    });
  }

  async end(request: Request, response: Response, targetId?: string) {
    const revokedCurrent = await this.db.$transaction(async (tx) => {
      const current = await this.requireSession(request, tx);
      const target = targetId
        ? await tx.session.findFirst({
            where: { id: targetId, userId: current.userId },
          })
        : current;
      if (!target) throw new NotFoundException();
      if (!target.revokedAt) {
        const now = await databaseClock(tx);
        await tx.session.update({
          where: { id: target.id },
          data: {
            revokedAt: now,
            revocationReason: targetId ? 'SELF' : 'LOGOUT',
          },
        });
        await writeIdentityAudit(tx, {
          action: targetId
            ? 'identity.session.self_revoked'
            : 'identity.session.logout',
          actorId: current.userId,
          resourceKind: 'Session',
          resourceId: target.id,
        });
      }
      return target.id === current.id;
    });
    if (revokedCurrent) this.clearSession(response);
  }

  async changePassword(
    request: Request,
    response: Response,
    currentPassword: string,
    newPassword: string,
  ) {
    const principal = await this.requireSession(request);
    await this.rates.passwordChange(principal.userId);
    const original = await this.db.user.findUniqueOrThrow({
      where: { id: principal.userId },
    });
    if (
      !(
        await this.passwords.verifyPassword(
          currentPassword,
          original.passwordHash,
        )
      ).valid
    ) {
      throw new UnprocessableEntityException();
    }
    const passwordHash = await this.passwords.hashNewPassword(newPassword);
    const token = newToken();
    const expiresAt = await this.db.$transaction(async (tx) => {
      const session = await this.requireSession(request, tx);
      const latest = await tx.user.findUniqueOrThrow({
        where: { id: session.userId },
      });
      if (original.passwordHash !== latest.passwordHash)
        throw new ConflictException();
      const now = await databaseClock(tx);
      if (!canUseSession(session, now)) throw new UnauthorizedException();
      await tx.user.update({
        where: { id: latest.id },
        data: { passwordHash, passwordChangedAt: now },
      });
      const revoked = await tx.session.updateMany({
        where: { userId: latest.id, revokedAt: null, id: { not: session.id } },
        data: { revokedAt: now, revocationReason: 'PASSWORD_CHANGE' },
      });
      await tx.passwordResetToken.updateMany({
        where: { userId: latest.id, state: 'PENDING' },
        data: { state: 'REVOKED', closedAt: now },
      });
      await tx.session.update({
        where: { id: session.id },
        data: {
          tokenDigest: digest('session', token),
          keyVersion: 1,
          lastActivityAt: now,
        },
      });
      await writeIdentityAudit(tx, {
        action: 'identity.password.changed',
        actorId: latest.id,
        resourceKind: 'User',
        resourceId: latest.id,
        metadata: { revokedSessions: revoked.count },
      });
      return session.absoluteExpiresAt;
    });
    this.security.issueSession(response, token, expiresAt);
  }
}
