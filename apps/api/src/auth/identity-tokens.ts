import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  loadAuthorization,
  lockAdministration,
} from '../administration/authorization';
import type { Invitation, Prisma } from '../database/generated/client';
import type { TokenState } from '../database/generated/enums';
import { IdentityDatabase } from '../database/identity-database';
import { AccountSecurity, normalizeEmail } from './account-security';
import { AuthService, type PageQuery } from './auth.service';
import { digest, INVITE_EXPIRATION, RESET_EXPIRATION } from './auth-settings';
import {
  databaseClock,
  lockAccount,
  writeIdentityAudit,
} from './identity-audit';
import { IdentityDelivery } from './identity-delivery';
import { IdentityRateLimit } from './identity-rate-limit';
import { newToken } from './session-security';

export const invitationReceipt = {
  message:
    'Solicitação de convite recebida. Caso o destinatário esteja elegível, o convite será processado conforme as regras da plataforma.',
};
export const recoveryReceipt = {
  message:
    'Solicitação recebida. Se a conta estiver elegível, enviaremos instruções para redefinir a senha.',
};

function usable(row: { state: string; expiresAt: Date } | null, now: Date) {
  return row !== null && row.state === 'PENDING' && row.expiresAt > now;
}

function invitationView(invitation: Invitation, now: Date) {
  return {
    id: invitation.id,
    email: invitation.email,
    state:
      invitation.state === 'PENDING' && invitation.expiresAt <= now
        ? ('EXPIRED' as const)
        : invitation.state,
    deliveryStatus: invitation.deliveryStatus,
    createdAt: invitation.createdAt,
    expiresAt: invitation.expiresAt,
    closedAt: invitation.closedAt,
  };
}

async function lockInvitation(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "Invitation" WHERE id = ${id}::uuid FOR UPDATE`;
}

@Injectable()
export class IdentityTokens {
  constructor(
    private readonly db: IdentityDatabase,
    private readonly auth: AuthService,
    private readonly passwords: AccountSecurity,
    private readonly rates: IdentityRateLimit,
    private readonly delivery: IdentityDelivery,
  ) {}

  private async authorized(
    request: Request,
    action: string,
    tx?: Prisma.TransactionClient,
  ) {
    const principal = await this.auth.requireSession(request, tx);
    const { capabilities } = await loadAuthorization(
      tx ?? this.db,
      principal.userId,
    );
    if (!capabilities.includes(action)) throw new ForbiddenException();
    return { principal, detailed: capabilities.includes('admin.users.read') };
  }

  async list(
    request: Request,
    { cursor, limit, state }: PageQuery & { state?: TokenState },
  ) {
    await this.authorized(request, 'admin.invitations.read');
    const now = await databaseClock(this.db);
    const where: Prisma.InvitationWhereInput =
      state === 'EXPIRED'
        ? { OR: [{ state }, { state: 'PENDING', expiresAt: { lte: now } }] }
        : state === 'PENDING'
          ? { state, expiresAt: { gt: now } }
          : { state };
    const rows = await this.db.invitation.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: limit + 1,
    });
    const items = rows.slice(0, limit).map((row) => invitationView(row, now));
    return {
      items,
      nextCursor: rows.length > limit ? (items.at(-1)?.id ?? null) : null,
    };
  }

  async get(request: Request, id: string) {
    await this.authorized(request, 'admin.invitations.read');
    const row = await this.db.invitation.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    return invitationView(row, await databaseClock(this.db));
  }

  private async storeInvitation(
    request: Request,
    email: string,
    emailNormalized: string,
    requireDetailed = false,
  ) {
    const token = newToken();
    return this.db.$transaction(async (tx) => {
      await lockAdministration(tx);
      const { principal, detailed } = await this.authorized(
        request,
        'admin.invitations.issue',
        tx,
      );
      if (requireDetailed && !detailed) return undefined;
      const previous = await tx.invitation.findFirst({
        where: { emailNormalized, state: 'PENDING' },
      });
      if (previous) await lockInvitation(tx, previous.id);
      const now = await databaseClock(tx);
      const active = previous
        ? await tx.invitation.findUnique({ where: { id: previous.id } })
        : null;
      const exists = await tx.user.findUnique({
        where: { emailNormalized },
        select: { id: true },
      });
      if (exists || usable(active, now)) throw new ConflictException();
      if (active?.state === 'PENDING') {
        await tx.invitation.update({
          where: { id: active.id },
          data: { state: 'EXPIRED', closedAt: now },
        });
      }
      const invitation = await tx.invitation.create({
        data: {
          email,
          emailNormalized,
          tokenDigest: digest('invitation', token),
          keyVersion: 1,
          issuedById: principal.userId,
          createdAt: now,
          expiresAt: new Date(now.getTime() + INVITE_EXPIRATION),
        },
      });
      await writeIdentityAudit(tx, {
        action: 'identity.invitation.issued',
        actorId: principal.userId,
        resourceKind: 'Invitation',
        resourceId: invitation.id,
      });
      return { invitation, token, now };
    });
  }

  private async deliverInvitation(invitation: Invitation, token: string) {
    const deliveryStatus = await this.delivery.capture({
      kind: 'invitation',
      recipient: invitation.email,
      token,
    });
    await this.db.$transaction(async (tx) => {
      await tx.invitation.update({
        where: { id: invitation.id },
        data: { deliveryStatus },
      });
      await writeIdentityAudit(tx, {
        action: 'identity.notification.delivery_updated',
        actorKind: 'SYSTEM',
        resourceKind: 'Invitation',
        resourceId: invitation.id,
        outcome: deliveryStatus === 'SENT' ? 'SUCCEEDED' : 'FAILED',
      });
    });
  }

  private queueDelegatedInvitation(
    request: Request,
    email: string,
    address: string,
  ) {
    const queued = this.delivery.enqueue(async () => {
      const stored = await this.storeInvitation(request, email, address);
      if (stored) await this.deliverInvitation(stored.invitation, stored.token);
    });
    if (!queued) throw new ServiceUnavailableException();
    return { status: 202 as const, body: invitationReceipt };
  }

  async issue(request: Request, email: string) {
    const address = normalizeEmail(email);
    const { principal, detailed } = await this.authorized(
      request,
      'admin.invitations.issue',
    );
    await this.rates.invitationActor(principal.userId);
    if (!detailed)
      return this.queueDelegatedInvitation(request, email, address);
    const stored = await this.storeInvitation(request, email, address, true);
    if (!stored) return this.queueDelegatedInvitation(request, email, address);
    const { invitation, token, now } = stored;
    if (
      !this.delivery.enqueue(() => this.deliverInvitation(invitation, token))
    ) {
      await this.db.invitation.update({
        where: { id: invitation.id },
        data: { deliveryStatus: 'UNKNOWN' },
      });
      return {
        status: 201 as const,
        body: invitationView({ ...invitation, deliveryStatus: 'UNKNOWN' }, now),
      };
    }
    return { status: 201 as const, body: invitationView(invitation, now) };
  }

  async resend(request: Request, id: string) {
    const { principal } = await this.authorized(
      request,
      'admin.invitations.resend',
    );
    await this.rates.invitationActor(principal.userId);
    const reference = await this.db.invitation.findUnique({ where: { id } });
    if (!reference) throw new NotFoundException();
    await this.rates.invitationResend(reference.emailNormalized);
    const token = newToken();
    const { invitation, now } = await this.db.$transaction(async (tx) => {
      await lockAdministration(tx);
      const { principal: owner } = await this.authorized(
        request,
        'admin.invitations.resend',
        tx,
      );
      await lockInvitation(tx, id);
      const previous = await tx.invitation.findUnique({ where: { id } });
      if (!previous) throw new NotFoundException();
      const now = await databaseClock(tx);
      if (!usable(previous, now)) throw new ConflictException();
      await tx.invitation.update({
        where: { id },
        data: { state: 'SUPERSEDED', closedAt: now },
      });
      const invitation = await tx.invitation.create({
        data: {
          email: previous.email,
          emailNormalized: previous.emailNormalized,
          supersedesId: id,
          tokenDigest: digest('invitation', token),
          keyVersion: 1,
          issuedById: owner.userId,
          createdAt: now,
          expiresAt: new Date(now.getTime() + INVITE_EXPIRATION),
        },
      });
      await writeIdentityAudit(tx, {
        action: 'identity.invitation.resent',
        actorId: owner.userId,
        resourceKind: 'Invitation',
        resourceId: invitation.id,
        metadata: { supersedesId: id },
      });
      return { invitation, now };
    });
    if (
      !this.delivery.enqueue(() => this.deliverInvitation(invitation, token))
    ) {
      await this.db.invitation.update({
        where: { id: invitation.id },
        data: { deliveryStatus: 'UNKNOWN' },
      });
      return invitationView({ ...invitation, deliveryStatus: 'UNKNOWN' }, now);
    }
    return invitationView(invitation, now);
  }

  async revoke(request: Request, id: string) {
    await this.db.$transaction(async (tx) => {
      await lockAdministration(tx);
      const { principal } = await this.authorized(
        request,
        'admin.invitations.revoke',
        tx,
      );
      await lockInvitation(tx, id);
      const previous = await tx.invitation.findUnique({ where: { id } });
      if (!previous) throw new NotFoundException();
      const now = await databaseClock(tx);
      if (previous.state === 'REVOKED') return;
      if (!usable(previous, now)) throw new ConflictException();
      await tx.invitation.update({
        where: { id },
        data: { state: 'REVOKED', closedAt: now },
      });
      await writeIdentityAudit(tx, {
        action: 'identity.invitation.revoked',
        actorId: principal.userId,
        resourceKind: 'Invitation',
        resourceId: id,
      });
    });
  }

  private async initialInvitation(request: Request, token: string) {
    await this.auth.requirePublicCsrf(request);
    await this.rates.tokenOrigin('invitation');
    const row = await this.db.invitation.findUnique({
      where: { tokenDigest: digest('invitation', token) },
    });
    if (!row || !usable(row, await databaseClock(this.db)))
      throw new UnprocessableEntityException();
    return row;
  }

  async validateInvitation(request: Request, token: string) {
    await this.initialInvitation(request, token);
  }

  async accept(
    request: Request,
    token: string,
    displayName: string,
    password: string,
  ) {
    const initial = await this.initialInvitation(request, token);
    const passwordHash = await this.passwords.hashNewPassword(password);
    await this.db
      .$transaction(async (tx) => {
        await lockInvitation(tx, initial.id);
        const row = await tx.invitation.findUnique({
          where: { id: initial.id },
        });
        const now = await databaseClock(tx);
        if (!row || !usable(row, now)) throw new UnprocessableEntityException();
        const known = await tx.user.findUnique({
          where: { emailNormalized: row.emailNormalized },
          select: { id: true },
        });
        if (known) throw new UnprocessableEntityException();
        const actor = await tx.user.create({
          data: {
            email: row.email,
            emailNormalized: row.emailNormalized,
            displayName,
            passwordHash,
            createdAt: now,
            passwordChangedAt: now,
          },
        });
        await tx.invitation.update({
          where: { id: row.id },
          data: { state: 'CONSUMED', closedAt: now, consumedById: actor.id },
        });
        await writeIdentityAudit(tx, {
          action: 'identity.invitation.accepted',
          actorId: actor.id,
          subjectUserId: actor.id,
          resourceKind: 'Invitation',
          resourceId: row.id,
        });
      })
      .catch((error: unknown) => {
        if (
          typeof error === 'object' &&
          error &&
          'code' in error &&
          error.code === 'P2002'
        )
          throw new UnprocessableEntityException();
        throw error;
      });
  }

  async requestReset(request: Request, email: string) {
    await this.auth.requirePublicCsrf(request);
    const address = normalizeEmail(email);
    const allowed = await this.rates.resetRequest(address);
    if (!allowed) return recoveryReceipt;
    this.delivery.enqueue(async () => {
      const token = newToken();
      const result = await this.db.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
          where: { emailNormalized: address },
        });
        if (user) await lockAccount(tx, user.id);
        const valid = user
          ? await tx.user.findUnique({ where: { id: user.id } })
          : null;
        await writeIdentityAudit(tx, {
          action: 'identity.password.recovery_requested',
          resourceKind: 'User',
        });
        if (!valid || valid.disabledAt) return undefined;
        const prior = await tx.passwordResetToken.findFirst({
          where: { userId: valid.id, state: 'PENDING' },
        });
        const now = await databaseClock(tx);
        if (prior) {
          await tx.passwordResetToken.update({
            where: { id: prior.id },
            data: {
              state: prior.expiresAt > now ? 'SUPERSEDED' : 'EXPIRED',
              closedAt: now,
            },
          });
        }
        const reset = await tx.passwordResetToken.create({
          data: {
            userId: valid.id,
            tokenDigest: digest('recovery', token),
            keyVersion: 1,
            supersedesId: prior?.id,
            createdAt: now,
            expiresAt: new Date(now.getTime() + RESET_EXPIRATION),
          },
        });
        return { id: reset.id, email: valid.email };
      });
      if (!result) return;
      const deliveryStatus = await this.delivery.capture({
        kind: 'password-reset',
        recipient: result.email,
        token,
      });
      await this.db.$transaction(async (tx) => {
        await tx.passwordResetToken.update({
          where: { id: result.id },
          data: { deliveryStatus },
        });
        await writeIdentityAudit(tx, {
          action: 'identity.notification.delivery_updated',
          actorKind: 'SYSTEM',
          resourceKind: 'PasswordResetToken',
          resourceId: result.id,
          outcome: deliveryStatus === 'SENT' ? 'SUCCEEDED' : 'FAILED',
        });
      });
    });
    return recoveryReceipt;
  }

  private async initialReset(request: Request, token: string) {
    await this.auth.requirePublicCsrf(request);
    await this.rates.tokenOrigin('recovery');
    const row = await this.db.passwordResetToken.findUnique({
      where: { tokenDigest: digest('recovery', token) },
      include: { user: { select: { disabledAt: true } } },
    });
    if (
      !row ||
      row.user.disabledAt ||
      !usable(row, await databaseClock(this.db))
    )
      throw new UnprocessableEntityException();
    return row;
  }

  async validateReset(request: Request, token: string) {
    await this.initialReset(request, token);
  }

  async completeReset(request: Request, token: string, password: string) {
    const initial = await this.initialReset(request, token);
    const passwordHash = await this.passwords.hashNewPassword(password);
    await this.db.$transaction(async (tx) => {
      await lockAccount(tx, initial.userId);
      const row = await tx.passwordResetToken.findUnique({
        where: { id: initial.id },
        include: { user: { select: { disabledAt: true } } },
      });
      const now = await databaseClock(tx);
      if (!row || row.user.disabledAt || !usable(row, now))
        throw new UnprocessableEntityException();
      await tx.user.update({
        where: { id: row.userId },
        data: { passwordHash, passwordChangedAt: now },
      });
      await tx.passwordResetToken.update({
        where: { id: row.id },
        data: { state: 'CONSUMED', closedAt: now },
      });
      const revokedSessions = await tx.session.updateMany({
        where: { userId: row.userId, revokedAt: null },
        data: { revokedAt: now, revocationReason: 'PASSWORD_RESET' },
      });
      await writeIdentityAudit(tx, {
        action: 'identity.password.reset',
        subjectUserId: row.userId,
        resourceKind: 'User',
        resourceId: row.userId,
        metadata: { revokedSessions: revokedSessions.count },
      });
    });
  }
}
