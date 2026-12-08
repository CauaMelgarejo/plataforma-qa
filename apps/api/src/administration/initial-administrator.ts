import { ConflictException } from '@nestjs/common';
import type { PrismaClient } from '../database/generated/client.js';
import { writeIdentityAudit } from '../auth/identity-audit';
import { lockAdministration, requireActiveQa } from './authorization';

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
      const [previousRole, previousBootstrap, existingAccount] =
        await Promise.all([
          tx.user.findFirst({
            where: { functionalRole: 'QA' },
            select: { id: true },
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
          functionalRole: 'QA',
        },
        select: { id: true },
      });
      await requireActiveQa(tx);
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
