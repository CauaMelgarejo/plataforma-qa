import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  type Authorization,
  loadAuthorization,
  lockAdministration,
} from '../administration/authorization';
import { AuthService } from '../auth/auth.service';
import { IdentityDatabase } from '../database/identity-database';
import {
  Prisma,
  type Project,
  type FunctionalRole,
} from '../database/generated/client.js';

const projectOperations = {
  'prj.read': 'read',
  'prj.update': 'write',
  'prj.archive': 'write',
  'prj.reactivate': 'write',
  'prj.depth.update': 'write',
  'prj.owner.transfer': 'write',
  'prj.members.manage': 'write',
  'prj.members.managers.update': 'write',
  'prj.teams.manage': 'write',
  'prj.modules.create': 'write',
  'prj.modules.update': 'write',
  'prj.modules.move': 'write',
  'prj.modules.order': 'write',
  'prj.modules.archive': 'write',
  'prj.modules.reactivate': 'write',
  'prj.requirements.read': 'read',
  'prj.requirements.create': 'write',
  'prj.requirements.update': 'write',
  'prj.requirements.archive': 'write',
  'prj.requirements.reactivate': 'write',
  'prj.requirements.items.update': 'write',
  'prj.requirements.history.read': 'read',
  'prj.traceability.read': 'read',
  'case.read': 'read',
  'case.edit': 'write',
  'case.settings.manage': 'write',
  'prj.recover': 'write',
} as const;

export function canCreateProject({ role }: Authorization): boolean {
  return role === 'QA';
}

export function projectAuditScope() {
  return 'GLOBAL_PROJECTS' as const;
}

export function calculateProjectCapabilities(
  role: FunctionalRole | null,
): string[] {
  if (!role) return [];
  return Object.entries(projectOperations)
    .filter(([, mode]) => role === 'QA' || mode === 'read')
    .map(([code]) => code)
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
      const project = await context.tx.project.findUnique({
        where: { id: projectId },
      });
      const caps = calculateProjectCapabilities(context.authorization.role);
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
