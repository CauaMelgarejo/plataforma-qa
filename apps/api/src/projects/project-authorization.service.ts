import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  type Authorization,
  essentialAdministrationCodes,
  loadAuthorization,
  lockAdministration,
} from '../administration/authorization';
import { AuthService } from '../auth/auth.service';
import { IdentityDatabase } from '../database/identity-database';
import {
  Prisma,
  type Project,
  type RoleCode,
} from '../database/generated/client.js';

const administrationRoles = ['ADM', 'LQA', 'LD'] as const;
const editingRoles = ['ADM', 'LQA', 'QA', 'LD'] as const;
const readingRoles = ['ADM', 'LQA', 'QA', 'DEV', 'LD', 'VIS'] as const;

export const projectCapabilityRoles = {
  'prj.read': readingRoles,
  'prj.update': administrationRoles,
  'prj.archive': administrationRoles,
  'prj.reactivate': administrationRoles,
  'prj.depth.update': administrationRoles,
  'prj.owner.transfer': administrationRoles,
  'prj.members.manage': administrationRoles,
  'prj.members.managers.update': administrationRoles,
  'prj.teams.manage': administrationRoles,
  'prj.modules.create': editingRoles,
  'prj.modules.update': editingRoles,
  'prj.modules.move': administrationRoles,
  'prj.modules.order': administrationRoles,
  'prj.modules.archive': administrationRoles,
  'prj.modules.reactivate': administrationRoles,
  'prj.requirements.read': readingRoles,
  'prj.requirements.create': editingRoles,
  'prj.requirements.update': editingRoles,
  'prj.requirements.archive': administrationRoles,
  'prj.requirements.reactivate': administrationRoles,
  'prj.requirements.items.update': editingRoles,
  'prj.requirements.history.read': readingRoles,
  'prj.traceability.read': readingRoles,
  'case.read': readingRoles,
  'case.edit': ['ADM', 'LQA', 'QA'],
  'case.settings.manage': ['ADM', 'LQA'],
} satisfies Record<string, readonly RoleCode[]>;

export function canCreateProject(authorization: Authorization): boolean {
  return (
    authorization.roleCodes.includes('ADM') ||
    authorization.roleCodes.includes('LQA')
  );
}

export function canRecoverProject(authorization: Authorization): boolean {
  return (
    authorization.roleCodes.includes('ADM') &&
    essentialAdministrationCodes.every((code) =>
      authorization.capabilities.includes(code),
    )
  );
}

export function projectAuditScope(authorization: Authorization) {
  return authorization.roleCodes.includes('ADM')
    ? 'GLOBAL_PROJECTS'
    : 'PROJECT_MEMBERSHIP';
}

export function calculateProjectCapabilities(
  roles: readonly RoleCode[],
  hasActiveMembership: boolean,
): string[] {
  if (!roles.includes('ADM') && !hasActiveMembership) return [];
  return Object.entries(projectCapabilityRoles)
    .filter(([, allowed]) =>
      roles.some((role) => (allowed as readonly RoleCode[]).includes(role)),
    )
    .map(([capability]) => capability)
    .sort();
}

export async function lockProject(
  tx: Prisma.TransactionClient,
  projectId: string,
) {
  await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "id" = ${projectId}::uuid FOR UPDATE`;
}

async function activeProjectMembership(
  tx: Prisma.TransactionClient,
  projectId: string,
  actorId: string,
): Promise<boolean> {
  const member = await tx.projectMember.findFirst({
    where: {
      projectId,
      userId: actorId,
      endedAt: null,
      user: { disabledAt: null },
    },
    select: { id: true },
  });
  return member !== null;
}

export async function requireActiveProjectOwner(
  tx: Prisma.TransactionClient,
  projectId: string,
): Promise<void> {
  const project = await tx.project.findUnique({
    where: { id: projectId },
    select: { primaryOwnerId: true, archivedAt: true },
  });
  if (!project || project.archivedAt) return;
  if (!(await activeProjectMembership(tx, projectId, project.primaryOwnerId)))
    throw new ConflictException();
}

export async function preventDeactivatingProjectOwner(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<void> {
  const project = await tx.project.findFirst({
    where: { archivedAt: null, primaryOwnerId: userId },
    select: { id: true },
  });
  if (project) throw new ConflictException();
}

type GlobalContext = {
  tx: Prisma.TransactionClient;
  actorId: string;
  authorization: Authorization;
};
export type ProjectContext = GlobalContext & {
  project: Project;
  caps: string[];
};
type ProjectMode = 'read' | 'write' | 'archive' | 'reactivate';

@Injectable()
export class ProjectAuthorizationService {
  constructor(
    private readonly db: IdentityDatabase,
    private readonly auth: AuthService,
  ) {}

  withGlobal<T>(
    request: Request,
    mutation: boolean,
    operation: (context: GlobalContext) => T | Promise<T>,
  ): Promise<T> {
    return this.db.$transaction(
      async (tx) => {
        if (mutation) await lockAdministration(tx);
        const { userId } = await this.auth.requireSession(request, tx);
        return operation({
          tx,
          actorId: userId,
          authorization: await loadAuthorization(tx, userId),
        });
      },
      { isolationLevel: mutation ? 'ReadCommitted' : 'RepeatableRead' },
    );
  }

  async evaluate(
    tx: Prisma.TransactionClient,
    projectId: string,
    actorId: string,
    authorization?: Authorization,
  ): Promise<string[]> {
    const global = authorization ?? (await loadAuthorization(tx, actorId));
    const { roleCodes } = global;
    if (roleCodes.includes('ADM')) {
      const caps = calculateProjectCapabilities(roleCodes, false);
      if (canRecoverProject(global)) caps.push('prj.recover');
      return caps;
    }
    return calculateProjectCapabilities(
      roleCodes,
      await activeProjectMembership(tx, projectId, actorId),
    );
  }

  requireActiveProjectOwner(
    tx: Prisma.TransactionClient,
    projectId: string,
  ): Promise<void> {
    return requireActiveProjectOwner(tx, projectId);
  }

  withProject<T>(
    request: Request,
    projectId: string,
    capability: string,
    mode: ProjectMode,
    operation: (context: ProjectContext) => T | Promise<T>,
  ): Promise<T> {
    return this.withProjectResource(
      request,
      projectId,
      capability,
      mode,
      () => undefined,
      operation,
    );
  }

  withProjectResource<T, Resource>(
    request: Request,
    projectId: string,
    capability: string,
    mode: ProjectMode,
    resolve: (context: ProjectContext) => Resource | Promise<Resource>,
    operation: (context: ProjectContext, resource: Resource) => T | Promise<T>,
  ): Promise<T> {
    return this.withGlobal(request, mode !== 'read', async (context) => {
      if (mode !== 'read') await lockProject(context.tx, projectId);
      const [project, caps] = await Promise.all([
        context.tx.project.findUnique({ where: { id: projectId } }),
        this.evaluate(
          context.tx,
          projectId,
          context.actorId,
          context.authorization,
        ),
      ]);
      if (!project || !caps.includes('prj.read')) throw new NotFoundException();
      const scoped = { ...context, project, caps };
      const resource = await resolve(scoped);
      const requested =
        capability === 'prj.modules.read' ? 'prj.read' : capability;
      if (!caps.includes(requested)) throw new ForbiddenException();
      if (mode === 'write' && project.archivedAt) throw new ConflictException();
      return operation(scoped, resource);
    }).catch((error: unknown) => {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        ['P2002', 'P2034'].includes(error.code)
      )
        throw new ConflictException();
      throw error;
    });
  }
}
