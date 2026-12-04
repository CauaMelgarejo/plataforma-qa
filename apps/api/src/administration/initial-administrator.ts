import { ConflictException } from '@nestjs/common';
import type { PrismaClient } from '../database/generated/client.js';
import { writeIdentityAudit } from '../auth/identity-audit';
import {
  lockAdministration,
  requireEffectiveAdministrator,
} from './authorization';

export type BootstrapIdentity = {
  email: string;
  emailNormalized: string;
  displayName: string;
  passwordHash: string;
  operatorId: string;
};

export async function createInitialAdministrator(
  db: Pick<PrismaClient, '$transaction'>,
  identity: BootstrapIdentity,
): Promise<void> {
  await db.$transaction(
    async (tx) => {
      await lockAdministration(tx);
      const role = await tx.role.findUnique({
        where: { code: 'ADM' },
        select: { id: true },
      });
      if (!role) throw new Error('Catálogo administrativo indisponível.');
      const [previousRole, previousBootstrap, existingAccount] =
        await Promise.all([
          tx.userRole.findFirst({
            where: { roleId: role.id },
            select: { userId: true },
          }),
          tx.auditLog.findFirst({
            where: { action: 'identity.bootstrap.admin_created' },
            select: { id: true },
          }),
          tx.user.findUnique({
            where: { emailNormalized: identity.emailNormalized },
            select: { id: true },
          }),
        ]);
      // An old or revoked role still records earlier provisioning. Recovery is a separate decision.
      if (previousRole || previousBootstrap || existingAccount) {
        throw new ConflictException();
      }
      const user = await tx.user.create({
        data: {
          email: identity.email,
          emailNormalized: identity.emailNormalized,
          displayName: identity.displayName,
          passwordHash: identity.passwordHash,
        },
        select: { id: true },
      });
      await tx.userRole.create({
        data: { userId: user.id, roleId: role.id, grantedById: user.id },
      });
      await requireEffectiveAdministrator(tx);
      await writeIdentityAudit(tx, {
        action: 'identity.bootstrap.admin_created',
        actorKind: 'LOCAL_OPERATOR',
        subjectUserId: user.id,
        resourceKind: 'user',
        resourceId: user.id,
        metadata: { operatorId: identity.operatorId },
      });
    },
    { isolationLevel: 'ReadCommitted' },
  );
}
