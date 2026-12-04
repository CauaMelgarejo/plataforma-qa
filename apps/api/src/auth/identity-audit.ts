import { randomUUID } from 'node:crypto';
import type { AuditActorKind, AuditOutcome } from '../database/generated/enums';
import type { Prisma } from '../database/generated/client';
import { currentRequestCorrelation } from '../security/request-correlation';

type AuditInput = {
  action: string;
  actorId?: string;
  actorKind?: AuditActorKind;
  subjectUserId?: string;
  resourceKind: string;
  resourceId?: string;
  outcome?: AuditOutcome;
  correlationId?: string;
  metadata?: Prisma.InputJsonObject;
};

export async function writeIdentityAudit(
  db: Prisma.TransactionClient,
  input: AuditInput,
) {
  const { actorKind, outcome, correlationId, ...event } = input;
  await db.auditLog.create({
    data: {
      ...event,
      actorKind: actorKind ?? (input.actorId ? 'USER' : 'ANONYMOUS'),
      outcome: outcome ?? 'SUCCEEDED',
      correlationId:
        correlationId ?? currentRequestCorrelation() ?? randomUUID(),
    },
  });
}

export async function databaseClock(db: Prisma.TransactionClient) {
  const rows = await db.$queryRaw<
    Array<{ epochMilliseconds: bigint }>
  >`SELECT floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint AS "epochMilliseconds"`;
  const epochMilliseconds = rows[0]?.epochMilliseconds;
  if (epochMilliseconds === undefined) throw new Error('Relógio indisponível.');
  const time = new Date(Number(epochMilliseconds));
  if (!Number.isFinite(time.getTime())) throw new Error('Relógio inválido.');
  return time;
}

export async function lockAccount(
  db: Prisma.TransactionClient,
  userId: string,
) {
  await db.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
}
