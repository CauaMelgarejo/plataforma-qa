import { ConflictException } from '@nestjs/common';
import type { FunctionalRole, Prisma } from '../database/generated/client.js';

export const functionalRoles = ['QA', 'VIS'] as const;

const administrativeCodes = [
  'admin.users.read',
  'admin.users.update',
  'admin.users.deactivate',
  'admin.users.reactivate',
  'admin.sessions.revoke',
  'admin.teams.read',
  'admin.teams.create',
  'admin.teams.update',
  'admin.teams.archive',
  'admin.teams.members.update',
  'admin.users.profile.update',
  'admin.invitations.read',
  'admin.invitations.issue',
  'admin.invitations.resend',
  'admin.invitations.revoke',
];

const authorizationSelect = {
  disabledAt: true,
  functionalRole: true,
} as const satisfies Prisma.UserSelect;

export type AuthorizationRecord = Prisma.UserGetPayload<{
  select: typeof authorizationSelect;
}>;

export interface Authorization {
  role: FunctionalRole | null;
  capabilities: string[];
}

export function evaluateAuthorization(
  account: AuthorizationRecord | null,
): Authorization {
  const role = account?.disabledAt === null ? account.functionalRole : null;
  return { role, capabilities: role === 'QA' ? [...administrativeCodes] : [] };
}

export async function loadAuthorization(
  db: Pick<Prisma.TransactionClient, 'user'>,
  userId: string,
): Promise<Authorization> {
  const account = await db.user.findUnique({
    where: { id: userId },
    select: authorizationSelect,
  });
  return evaluateAuthorization(account);
}

export function hasGlobalCapability(
  authorization: Authorization,
  code: string,
  scope: { kind: 'global' } | { kind: 'project'; id: string } = {
    kind: 'global',
  },
): boolean {
  return scope.kind === 'global' && authorization.capabilities.includes(code);
}

export async function lockAdministration(
  tx: Prisma.TransactionClient,
): Promise<void> {
  // A database-scoped transaction lock serializes all administrative authority changes.
  // Selecting an integer avoids deserializing PostgreSQL's void return type.
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(812322, 1)`;
}

export async function requireActiveQa(
  tx: Prisma.TransactionClient,
): Promise<void> {
  const qa = await tx.user.findFirst({
    where: { disabledAt: null, functionalRole: 'QA' },
    select: { id: true },
  });
  if (!qa) throw new ConflictException();
}
