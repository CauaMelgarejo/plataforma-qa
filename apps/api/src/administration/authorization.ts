import { ConflictException } from '@nestjs/common';
import type { Prisma, RoleCode } from '../database/generated/client.js';

export const individuallyGrantableCodes = [
  'admin.invitations.issue',
  'admin.invitations.resend',
  'admin.invitations.revoke',
] as const;

export const essentialAdministrationCodes = [
  'admin.users.read',
  'admin.users.reactivate',
  'admin.roles.read',
  'admin.permissions.read',
  'admin.user-roles.read',
  'admin.user-roles.update',
  'admin.user-permissions.read',
  'admin.user-permissions.update',
] as const;

const administrativeCodes = new Set([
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
  'admin.roles.read',
  'admin.permissions.read',
  'admin.user-roles.read',
  'admin.user-roles.update',
  'admin.user-permissions.read',
  'admin.user-permissions.update',
  'admin.invitations.read',
  'admin.invitations.issue',
  'admin.invitations.resend',
  'admin.invitations.revoke',
]);

export function isIndividuallyGrantable(code: string): boolean {
  return (individuallyGrantableCodes as readonly string[]).includes(code);
}

const authorizationSelect = {
  disabledAt: true,
  roles: {
    where: { revokedAt: null },
    select: {
      role: {
        select: {
          code: true,
          permissions: { select: { permission: { select: { code: true } } } },
        },
      },
    },
  },
  permissions: {
    where: { revokedAt: null },
    select: { effect: true, permission: { select: { code: true } } },
  },
} as const satisfies Prisma.UserSelect;

export type AuthorizationRecord = Prisma.UserGetPayload<{
  select: typeof authorizationSelect;
}>;

export interface Authorization {
  roleCodes: RoleCode[];
  capabilities: string[];
}

export function evaluateAuthorization(
  account: AuthorizationRecord | null,
): Authorization {
  if (!account || account.disabledAt !== null) {
    return { roleCodes: [], capabilities: [] };
  }

  const roleCodes = new Set<RoleCode>();
  const granted = new Set<string>();
  const denied = new Set<string>();
  for (const { role } of account.roles) {
    roleCodes.add(role.code);
    for (const { permission } of role.permissions) {
      if (administrativeCodes.has(permission.code))
        granted.add(permission.code);
    }
  }

  for (const { effect, permission } of account.permissions) {
    if (!administrativeCodes.has(permission.code)) continue;
    if (effect === 'DENY') denied.add(permission.code);
    else if (isIndividuallyGrantable(permission.code)) {
      granted.add(permission.code);
    }
  }

  return {
    roleCodes: [...roleCodes].sort(),
    capabilities: [...granted].filter((code) => !denied.has(code)).sort(),
  };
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

export function hasEffectiveAdministrator(
  accounts: readonly AuthorizationRecord[],
): boolean {
  return accounts.some((account) => {
    const authorization = evaluateAuthorization(account);
    return (
      authorization.roleCodes.includes('ADM') &&
      essentialAdministrationCodes.every((code) =>
        hasGlobalCapability(authorization, code),
      )
    );
  });
}

export async function lockAdministration(
  tx: Prisma.TransactionClient,
): Promise<void> {
  // A database-scoped transaction lock serializes all administrative authority changes.
  // Selecting an integer avoids deserializing PostgreSQL's void return type.
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(812322, 1)`;
}

export async function requireEffectiveAdministrator(
  tx: Prisma.TransactionClient,
): Promise<void> {
  const accounts = await tx.user.findMany({
    where: {
      disabledAt: null,
      roles: { some: { revokedAt: null, role: { code: 'ADM' } } },
    },
    select: authorizationSelect,
  });
  if (!hasEffectiveAdministrator(accounts)) throw new ConflictException();
}
