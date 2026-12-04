import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { Request } from 'express';
import { databaseClock, writeIdentityAudit } from '../auth/identity-audit';
import type { Prisma, RoleCode } from '../database/generated/client.js';
import { IdentityDatabase } from '../database/identity-database';
import {
  lockProject,
  projectAuditScope,
  ProjectAuthorizationService,
  type ProjectContext,
} from './project-authorization.service';

type PageQuery = {
  limit: number;
  cursor?: string;
  s?: string;
  linkState: 'ACTIVE' | 'ENDED';
};

const managementRoles: readonly RoleCode[] = ['ADM', 'LQA', 'LD'];
const userRoles = {
  roles: {
    where: { revokedAt: null },
    select: { role: { select: { code: true } } },
  },
} as const;

function hasEligibleManagementProfile(
  roles: readonly { role: { code: RoleCode } }[],
) {
  return roles.some(({ role }) => managementRoles.includes(role.code));
}

function scope(
  actorId: string,
  projectId: string,
  collection: string,
  query: PageQuery,
) {
  return createHash('sha256')
    .update(
      JSON.stringify([
        actorId,
        projectId,
        collection,
        query.linkState,
        query.s,
      ]),
    )
    .digest('base64url');
}

function cursorId(
  encoded: string | undefined,
  key: string,
): string | undefined {
  if (!encoded) return undefined;
  const [actualKey, id, leftover] = encoded.split('.');
  if (
    actualKey !== key ||
    !id ||
    leftover !== undefined ||
    !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)
  )
    throw new UnprocessableEntityException();
  return id;
}

function page<T extends { id: string }>(rows: T[], limit: number, key: string) {
  const visible = rows.slice(0, limit);
  const last = visible.at(-1);
  return {
    items: visible,
    nextCursor: rows.length > limit && last ? key + '.' + last.id : null,
  };
}

function assertRevision(
  project: { revision: number },
  requested: string,
): void {
  if (String(project.revision) !== requested) throw new ConflictException();
}

async function bumpRevision(context: ProjectContext): Promise<string> {
  const { revision } = await context.tx.project.update({
    where: { id: context.project.id },
    data: { revision: { increment: 1 } },
    select: { revision: true },
  });
  return String(revision);
}

function writeAudit(
  { tx, actorId, authorization, project }: ProjectContext,
  action: string,
  resourceId: string,
  metadata: Prisma.InputJsonObject,
) {
  return writeIdentityAudit(tx, {
    actorId,
    action,
    resourceKind: 'project',
    resourceId: project.id,
    metadata: {
      ...metadata,
      linkId: resourceId,
      scope: projectAuditScope(authorization),
    },
  });
}

const memberSelect = {
  id: true,
  userId: true,
  startedAt: true,
  endedAt: true,
  isManager: true,
  user: { select: { displayName: true, disabledAt: true, ...userRoles } },
} as const;
type MemberRow = Prisma.ProjectMemberGetPayload<{
  select: typeof memberSelect;
}>;

function memberView({ user, ...link }: MemberRow, projectRevision: string) {
  return {
    ...link,
    label: user.displayName,
    isManager:
      link.isManager &&
      !link.endedAt &&
      !user.disabledAt &&
      hasEligibleManagementProfile(user.roles),
    roleCodes: user.roles.map(({ role }) => role.code).sort(),
    projectRevision,
  };
}

const teamLinkSelect = {
  id: true,
  teamId: true,
  linkedAt: true,
  unlinkedAt: true,
  team: { select: { name: true } },
} as const;
type TeamRow = Prisma.ProjectTeamGetPayload<{ select: typeof teamLinkSelect }>;

function teamView({ team, ...link }: TeamRow, projectRevision: string) {
  return { ...link, label: team.name, projectRevision };
}

@Injectable()
export class ProjectAclService {
  constructor(
    private readonly authz: ProjectAuthorizationService,
    private readonly db: IdentityDatabase,
  ) {}

  listMembers(request: Request, projectId: string, query: PageQuery) {
    return this.authz.withProject(
      request,
      projectId,
      'prj.members.manage',
      'read',
      async ({ tx, project, actorId }) => {
        const key = scope(actorId, projectId, 'members', query);
        const id = cursorId(query.cursor, key);
        const where: Prisma.ProjectMemberWhereInput = {
          projectId,
          endedAt: query.linkState === 'ENDED' ? { not: null } : null,
          user: query.s
            ? { displayName: { contains: query.s, mode: 'insensitive' } }
            : undefined,
        };
        if (
          id &&
          !(await tx.projectMember.findFirst({ where: { ...where, id } }))
        )
          throw new UnprocessableEntityException();
        const rows = await tx.projectMember.findMany({
          where: { ...where, ...(id && { id: { gt: id } }) },
          orderBy: { id: 'asc' },
          take: query.limit + 1,
          select: memberSelect,
        });
        return page(
          rows.map((row) => memberView(row, String(project.revision))),
          query.limit,
          key,
        );
      },
    );
  }

  addMember(
    request: Request,
    projectId: string,
    userId: string,
    expectedRevision: string,
  ) {
    return this.authz.withProject(
      request,
      projectId,
      'prj.members.manage',
      'write',
      async (context) => {
        const { tx, actorId, project } = context;
        assertRevision(project, expectedRevision);
        if (
          !(await tx.user.findFirst({
            where: { id: userId, disabledAt: null },
            select: { id: true },
          }))
        )
          throw new NotFoundException();
        const existing = await tx.projectMember.findFirst({
          where: { projectId, userId, endedAt: null },
          select: memberSelect,
        });
        if (existing) return memberView(existing, String(project.revision));

        const member = await tx.projectMember.create({
          data: {
            projectId,
            userId,
            startedById: actorId,
            startedAt: await databaseClock(tx),
          },
          select: memberSelect,
        });
        const revision = await bumpRevision(context);
        await writeAudit(context, 'project.member.added', member.id, {
          userId,
        });
        return memberView(member, revision);
      },
    );
  }

  endMember(
    request: Request,
    projectId: string,
    memberId: string,
    expectedRevision: string,
  ) {
    return this.authz.withProject(
      request,
      projectId,
      'prj.members.manage',
      'write',
      async (context) => {
        const { tx, project, actorId } = context;
        const member = await tx.projectMember.findFirst({
          where: { id: memberId, projectId },
          select: { id: true, userId: true, endedAt: true },
        });
        if (!member) throw new NotFoundException();
        assertRevision(project, expectedRevision);
        if (member.endedAt) return;
        if (project.primaryOwnerId === member.userId)
          throw new ConflictException();

        await tx.projectMember.update({
          where: { id: memberId },
          data: { endedById: actorId, endedAt: await databaseClock(tx) },
        });
        await bumpRevision(context);
        await writeAudit(context, 'project.member.ended', memberId, {
          userId: member.userId,
        });
      },
    );
  }

  setManager(
    request: Request,
    projectId: string,
    memberId: string,
    isManager: boolean,
    expectedRevision: string,
  ) {
    return this.authz.withProject(
      request,
      projectId,
      'prj.members.managers.update',
      'write',
      async (context) => {
        const { tx, project } = context;
        const existing = await tx.projectMember.findFirst({
          where: { id: memberId, projectId },
          select: memberSelect,
        });
        if (!existing) throw new NotFoundException();
        assertRevision(project, expectedRevision);
        if (
          existing.endedAt ||
          (isManager &&
            (existing.user.disabledAt ||
              !hasEligibleManagementProfile(existing.user.roles)))
        )
          throw new ConflictException();
        if (existing.isManager === isManager)
          return memberView(existing, String(project.revision));

        const member = await tx.projectMember.update({
          where: { id: memberId },
          data: { isManager },
          select: memberSelect,
        });
        const revision = await bumpRevision(context);
        await writeAudit(context, 'project.member.manager.updated', memberId, {
          userId: member.userId,
          isManager,
        });
        return memberView(member, revision);
      },
    );
  }

  listTeams(request: Request, projectId: string, query: PageQuery) {
    return this.authz.withProject(
      request,
      projectId,
      'prj.teams.manage',
      'read',
      async ({ tx, project, actorId }) => {
        const key = scope(actorId, projectId, 'teams', query);
        const id = cursorId(query.cursor, key);
        const where: Prisma.ProjectTeamWhereInput = {
          projectId,
          unlinkedAt: query.linkState === 'ENDED' ? { not: null } : null,
          team: query.s
            ? { name: { contains: query.s, mode: 'insensitive' } }
            : undefined,
        };
        if (
          id &&
          !(await tx.projectTeam.findFirst({ where: { ...where, id } }))
        )
          throw new UnprocessableEntityException();
        const rows = await tx.projectTeam.findMany({
          where: { ...where, ...(id && { id: { gt: id } }) },
          orderBy: { id: 'asc' },
          take: query.limit + 1,
          select: teamLinkSelect,
        });
        return page(
          rows.map((row) => teamView(row, String(project.revision))),
          query.limit,
          key,
        );
      },
    );
  }

  linkTeam(
    request: Request,
    projectId: string,
    teamId: string,
    expectedRevision: string,
  ) {
    return this.authz.withProject(
      request,
      projectId,
      'prj.teams.manage',
      'write',
      async (context) => {
        const { tx, actorId, project } = context;
        assertRevision(project, expectedRevision);
        if (
          !(await tx.team.findFirst({
            where: { id: teamId, archivedAt: null },
            select: { id: true },
          }))
        )
          throw new NotFoundException();
        const existing = await tx.projectTeam.findFirst({
          where: { projectId, teamId, unlinkedAt: null },
          select: teamLinkSelect,
        });
        if (existing) return teamView(existing, String(project.revision));

        const linkage = await tx.projectTeam.create({
          data: {
            projectId,
            teamId,
            linkedById: actorId,
            linkedAt: await databaseClock(tx),
          },
          select: teamLinkSelect,
        });
        const revision = await bumpRevision(context);
        await writeAudit(context, 'project.team.linked', linkage.id, {
          teamId,
        });
        return teamView(linkage, revision);
      },
    );
  }

  unlinkTeam(
    request: Request,
    projectId: string,
    teamLinkId: string,
    expectedRevision: string,
  ) {
    return this.authz.withProject(
      request,
      projectId,
      'prj.teams.manage',
      'write',
      async (context) => {
        const { tx, actorId, project } = context;
        const link = await tx.projectTeam.findFirst({
          where: { id: teamLinkId, projectId },
          select: { id: true, teamId: true, unlinkedAt: true },
        });
        if (!link) throw new NotFoundException();
        assertRevision(project, expectedRevision);
        if (link.unlinkedAt) return;

        await tx.projectTeam.update({
          where: { id: teamLinkId },
          data: { unlinkedById: actorId, unlinkedAt: await databaseClock(tx) },
        });
        await bumpRevision(context);
        await writeAudit(context, 'project.team.unlinked', teamLinkId, {
          teamId: link.teamId,
        });
      },
    );
  }

  memberOptions(request: Request, projectId: string, query: PageQuery) {
    return this.authz.withProject(
      request,
      projectId,
      'prj.members.manage',
      'read',
      async ({ tx, project, caps, actorId }) => {
        if (project.archivedAt && !caps.includes('prj.recover'))
          throw new ForbiddenException();
        const key = scope(actorId, projectId, 'member-options', query);
        const id = cursorId(query.cursor, key);
        const where: Prisma.UserWhereInput = {
          disabledAt: null,
          projectMemberUserRows: project.archivedAt
            ? undefined
            : { none: { projectId, endedAt: null } },
          displayName: query.s
            ? { contains: query.s, mode: 'insensitive' }
            : undefined,
        };
        if (
          id &&
          !(await tx.user.findFirst({
            where: { ...where, id },
            select: { id: true },
          }))
        )
          throw new UnprocessableEntityException();
        const rows = await tx.user.findMany({
          where: { ...where, ...(id && { id: { gt: id } }) },
          orderBy: { id: 'asc' },
          take: query.limit + 1,
          select: { id: true, displayName: true, ...userRoles },
        });
        return page(
          rows.map(({ id, displayName, roles }) => ({
            id,
            label: displayName,
            roleCodes: roles.map(({ role }) => role.code).sort(),
          })),
          query.limit,
          key,
        );
      },
    );
  }

  teamOptions(request: Request, projectId: string, query: PageQuery) {
    return this.authz.withProject(
      request,
      projectId,
      'prj.teams.manage',
      'read',
      async ({ tx, project, actorId }) => {
        if (project.archivedAt) throw new ConflictException();
        const key = scope(actorId, projectId, 'team-options', query);
        const id = cursorId(query.cursor, key);
        const where: Prisma.TeamWhereInput = {
          archivedAt: null,
          projectLinks: { none: { projectId, unlinkedAt: null } },
          name: query.s
            ? { contains: query.s, mode: 'insensitive' }
            : undefined,
        };
        if (
          id &&
          !(await tx.team.findFirst({
            where: { ...where, id },
            select: { id: true },
          }))
        )
          throw new UnprocessableEntityException();
        const rows = await tx.team.findMany({
          where: { ...where, ...(id && { id: { gt: id } }) },
          orderBy: { id: 'asc' },
          take: query.limit + 1,
          select: { id: true, name: true },
        });
        return page(
          rows.map(({ id, name }) => ({ id, label: name })),
          query.limit,
          key,
        );
      },
    );
  }

  async recoverArchivedProject(
    request: Request,
    projectId: string,
    input: {
      expectedRevision: string;
      justification: string;
      managerUserId?: string;
      primaryOwnerId?: string;
      associateMissingRecipients?: boolean;
    },
  ): Promise<void> {
    let attemptedBy: string | undefined;
    let visibleProject: string | undefined;
    try {
      await this.authz.withGlobal(request, true, async (context) => {
        const { tx, actorId, authorization } = context;
        attemptedBy = actorId;
        await lockProject(tx, projectId);
        const project = await tx.project.findUnique({
          where: { id: projectId },
        });
        const caps = await this.authz.evaluate(
          tx,
          projectId,
          actorId,
          authorization,
        );
        if (!project || !caps.includes('prj.read'))
          throw new NotFoundException();
        visibleProject = projectId;
        if (!caps.includes('prj.recover')) throw new ForbiddenException();
        assertRevision(project, input.expectedRevision);
        if (!project.archivedAt) throw new ConflictException();

        const targets = new Set([input.managerUserId, input.primaryOwnerId]);
        targets.delete(undefined);
        const now = await databaseClock(tx);
        const updatedLinks: string[] = [];
        const newLinks: string[] = [];
        for (const userId of targets) {
          if (!userId) continue;
          const user = await tx.user.findFirst({
            where: { id: userId, disabledAt: null },
            select: { id: true, ...userRoles },
          });
          if (!user) throw new NotFoundException();
          const shouldManage = input.managerUserId === userId;
          if (shouldManage && !hasEligibleManagementProfile(user.roles))
            throw new ConflictException();
          const member = await tx.projectMember.findFirst({
            where: { projectId, userId, endedAt: null },
            select: { id: true, isManager: true },
          });
          if (member) {
            if (shouldManage && !member.isManager) {
              await tx.projectMember.update({
                where: { id: member.id },
                data: { isManager: true },
              });
              updatedLinks.push(member.id);
            }
          } else {
            if (!input.associateMissingRecipients)
              throw new ConflictException();
            const created = await tx.projectMember.create({
              data: {
                projectId,
                userId,
                isManager: shouldManage,
                startedAt: now,
                startedById: actorId,
              },
              select: { id: true },
            });
            newLinks.push(created.id);
          }
        }

        const newOwner = input.primaryOwnerId ?? project.primaryOwnerId;
        if (
          newOwner === project.primaryOwnerId &&
          !newLinks.length &&
          !updatedLinks.length
        )
          throw new ConflictException();
        await tx.project.update({
          where: { id: projectId },
          data: { primaryOwnerId: newOwner, revision: { increment: 1 } },
        });
        await writeIdentityAudit(tx, {
          actorId,
          action: 'project.management.recovered',
          resourceKind: 'project',
          resourceId: projectId,
          metadata: {
            scope: 'GLOBAL_PROJECTS',
            justification: input.justification,
            stateBefore: 'ARCHIVED',
            stateAfter: 'ARCHIVED',
            managerUserId: input.managerUserId ?? null,
            beforeOwnerId: project.primaryOwnerId,
            afterOwnerId: newOwner,
            linkedMemberIds: newLinks,
            designatedMemberIds: updatedLinks,
          },
        });
      });
    } catch (error) {
      if (attemptedBy) {
        await writeIdentityAudit(this.db, {
          actorId: attemptedBy,
          action: 'project.management.recovery_rejected',
          resourceKind: 'project',
          resourceId: visibleProject,
          outcome: 'REJECTED',
        }).catch(() => undefined);
      }
      throw error;
    }
  }
}
