import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from '../auth/auth.service';
import {
  databaseClock,
  lockAccount,
  writeIdentityAudit,
} from '../auth/identity-audit';
import { IdentityDatabase } from '../database/identity-database';
import { Prisma } from '../database/generated/client.js';
import { preventDeactivatingProjectOwner } from '../projects/project-authorization.service';
import {
  type Authorization,
  hasGlobalCapability,
  isIndividuallyGrantable,
  loadAuthorization,
  lockAdministration,
  requireEffectiveAdministrator,
} from './authorization';
import {
  type CreateTeamInput,
  type PageQuery,
  type ReasonInput,
  type ReplaceUserRolesInput,
  type TeamQuery,
  type UpdateTeamInput,
  type UpdateUserPermissionInput,
  type UserQuery,
  uuid,
} from './administration.dto';

const usersProjection = {
  id: true,
  email: true,
  displayName: true,
  disabledAt: true,
  createdAt: true,
} as const;

const teamsProjection = {
  id: true,
  name: true,
  description: true,
  createdAt: true,
  archivedAt: true,
} as const;

type UserRow = Prisma.UserGetPayload<{ select: typeof usersProjection }>;
type TeamRow = Prisma.TeamGetPayload<{ select: typeof teamsProjection }>;
type AdminContext = {
  tx: Prisma.TransactionClient;
  actorId: string;
  authorization: Authorization;
};
type AuditFields = Omit<Parameters<typeof writeIdentityAudit>[1], 'actorId'>;

function toUserSummary(row: UserRow) {
  return {
    ...row,
    status: row.disabledAt ? ('INACTIVE' as const) : ('ACTIVE' as const),
  };
}

function teamNameKey(name: string): string {
  return name.trim().normalize('NFC').toLowerCase().normalize('NFC');
}

function parseCursor(value?: string): string | undefined {
  if (!value) return undefined;
  const parsed = uuid.safeParse(Buffer.from(value, 'base64url').toString());
  if (!parsed.success || makeCursor(parsed.data) !== value) {
    throw new UnprocessableEntityException();
  }
  return parsed.data;
}

function makeCursor(id: string): string {
  return Buffer.from(id).toString('base64url');
}

function toPage<Row, Item>(
  rows: Row[],
  limit: number,
  identify: (row: Row) => string,
  project: (row: Row) => Item,
) {
  const lastPageRow = rows[limit - 1];
  return {
    items: rows.slice(0, limit).map(project),
    nextCursor:
      rows.length > limit && lastPageRow
        ? makeCursor(identify(lastPageRow))
        : null,
  };
}

function sameSet(left: readonly string[], right: readonly string[]): boolean {
  const values = new Set(left);
  return (
    values.size === right.length && right.every((value) => values.has(value))
  );
}

async function audit({ tx, actorId }: AdminContext, fields: AuditFields) {
  await writeIdentityAudit(tx, { actorId, ...fields });
}

function mapDatabaseError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002' || error.code === 'P2034') {
      throw new ConflictException();
    }
    if (error.code === 'P2025') throw new NotFoundException();
  }
  throw error;
}

async function needUser(tx: Prisma.TransactionClient, id: string) {
  const user = await tx.user.findUnique({
    where: { id },
    select: usersProjection,
  });
  if (!user) throw new NotFoundException();
  return user;
}

async function needTeam(tx: Prisma.TransactionClient, id: string) {
  const team = await tx.team.findUnique({
    where: { id },
    select: teamsProjection,
  });
  if (!team) throw new NotFoundException();
  return team;
}

function ensureTeamIsActive(team: TeamRow): void {
  if (team.archivedAt) throw new ConflictException();
}

@Injectable()
export class AdministrationService {
  constructor(
    private readonly db: IdentityDatabase,
    private readonly auth: AuthService,
  ) {}

  private async perform<T>(
    request: Request,
    code: string,
    mutation: boolean,
    operation: (context: AdminContext) => Promise<T>,
  ): Promise<T> {
    let authenticatedActor: string | undefined;
    try {
      return await this.db.$transaction(
        async (tx) => {
          if (mutation) await lockAdministration(tx);
          const session = await this.auth.requireSession(request, tx);
          authenticatedActor = session.userId;
          const authorization = await loadAuthorization(tx, session.userId);
          if (!hasGlobalCapability(authorization, code))
            throw new ForbiddenException();
          return operation({
            tx,
            actorId: session.userId,
            authorization,
          });
        },
        { isolationLevel: mutation ? 'ReadCommitted' : 'RepeatableRead' },
      );
    } catch (error: unknown) {
      if (authenticatedActor && error instanceof ForbiddenException) {
        await writeIdentityAudit(this.db, {
          actorId: authenticatedActor,
          action: 'identity.authorization.access_denied',
          outcome: 'REJECTED',
          resourceKind: 'authorization',
          metadata: { permissionCode: code, scope: 'GLOBAL' },
        }).catch(() => undefined);
      }
      return mapDatabaseError(error);
    }
  }

  listUsers(request: Request, query: UserQuery) {
    return this.perform(request, 'admin.users.read', false, async ({ tx }) => {
      const cursor = parseCursor(query.cursor);
      const where: Prisma.UserWhereInput =
        query.status === 'ACTIVE'
          ? { disabledAt: null }
          : query.status === 'INACTIVE'
            ? { disabledAt: { not: null } }
            : {};
      if (
        cursor &&
        !(await tx.user.findFirst({
          where: { ...where, id: cursor },
          select: { id: true },
        }))
      ) {
        throw new UnprocessableEntityException();
      }
      const users = await tx.user.findMany({
        where,
        select: usersProjection,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...(cursor && { cursor: { id: cursor }, skip: 1 }),
        take: query.limit + 1,
      });
      return toPage(users, query.limit, (user) => user.id, toUserSummary);
    });
  }

  getUser(request: Request, id: string) {
    return this.perform(request, 'admin.users.read', false, async ({ tx }) =>
      toUserSummary(await needUser(tx, id)),
    );
  }

  updateUser(request: Request, id: string, displayName: string) {
    return this.perform(
      request,
      'admin.users.update',
      true,
      async (context) => {
        const existing = await needUser(context.tx, id);
        if (existing.displayName === displayName)
          return toUserSummary(existing);
        const user = await context.tx.user.update({
          where: { id },
          data: { displayName },
          select: usersProjection,
        });
        await audit(context, {
          action: 'identity.user.updated',
          resourceKind: 'user',
          resourceId: id,
          subjectUserId: id,
          metadata: { changedFields: ['displayName'] },
        });
        return toUserSummary(user);
      },
    );
  }

  changeStatus(
    request: Request,
    id: string,
    deactivate: boolean,
    reason: ReasonInput['reason'],
  ) {
    const code = deactivate
      ? 'admin.users.deactivate'
      : 'admin.users.reactivate';
    return this.perform(request, code, true, async (context) => {
      const { tx } = context;
      // Authentication operations lock this same row before committing sessions or resets.
      await lockAccount(tx, id);
      const user = await needUser(tx, id);
      if (Boolean(user.disabledAt) === deactivate) return false;
      if (deactivate) await preventDeactivatingProjectOwner(tx, id);
      const now = await databaseClock(tx);
      await tx.user.update({
        where: { id },
        data: { disabledAt: deactivate ? now : null },
      });
      if (deactivate) {
        await tx.session.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: now, revocationReason: 'USER_DISABLED' },
        });
        await tx.passwordResetToken.updateMany({
          where: { userId: id, state: 'PENDING' },
          data: { state: 'REVOKED', closedAt: now },
        });
        await requireEffectiveAdministrator(tx);
      }
      await audit(context, {
        action: deactivate
          ? 'identity.user.deactivated'
          : 'identity.user.reactivated',
        resourceKind: 'user',
        resourceId: id,
        subjectUserId: id,
        metadata: { reason },
      });
      return deactivate && context.actorId === id;
    });
  }

  revokeSessions(request: Request, id: string, reason: ReasonInput['reason']) {
    return this.perform(
      request,
      'admin.sessions.revoke',
      true,
      async (context) => {
        const { tx } = context;
        await lockAccount(tx, id);
        await needUser(tx, id);
        const now = await databaseClock(tx);
        const { count } = await tx.session.updateMany({
          where: {
            userId: id,
            revokedAt: null,
            absoluteExpiresAt: { gt: now },
            lastActivityAt: { gt: new Date(now.getTime() - 60 * 60 * 1000) },
          },
          data: { revokedAt: now, revocationReason: 'ADMIN' },
        });
        if (count > 0) {
          await audit(context, {
            action: 'identity.session.admin_revoked',
            resourceKind: 'user',
            resourceId: id,
            subjectUserId: id,
            metadata: { reason, sessionCount: count },
          });
        }
        return context.actorId === id;
      },
    );
  }

  listTeams(request: Request, query: TeamQuery) {
    return this.perform(request, 'admin.teams.read', false, async ({ tx }) => {
      const cursor = parseCursor(query.cursor);
      const where = {
        archivedAt: query.status === 'ARCHIVED' ? { not: null } : null,
      };
      if (
        cursor &&
        !(await tx.team.findFirst({
          where: { ...where, id: cursor },
          select: { id: true },
        }))
      ) {
        throw new UnprocessableEntityException();
      }
      const teams = await tx.team.findMany({
        where,
        select: teamsProjection,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...(cursor && { cursor: { id: cursor }, skip: 1 }),
        take: query.limit + 1,
      });
      return toPage(
        teams,
        query.limit,
        (team) => team.id,
        (team) => team,
      );
    });
  }

  getTeam(request: Request, id: string) {
    return this.perform(request, 'admin.teams.read', false, ({ tx }) =>
      needTeam(tx, id),
    );
  }

  createTeam(request: Request, input: CreateTeamInput) {
    return this.perform(
      request,
      'admin.teams.create',
      true,
      async (context) => {
        const team = await context.tx.team.create({
          data: {
            name: input.name,
            nameNormalized: teamNameKey(input.name),
            description: input.description,
            createdById: context.actorId,
          },
          select: teamsProjection,
        });
        await audit(context, {
          action: 'identity.team.created',
          resourceKind: 'team',
          resourceId: team.id,
        });
        return team;
      },
    );
  }

  updateTeam(request: Request, id: string, input: UpdateTeamInput) {
    return this.perform(
      request,
      'admin.teams.update',
      true,
      async (context) => {
        const previous = await needTeam(context.tx, id);
        ensureTeamIsActive(previous);
        const fields: string[] = [];
        const data: Prisma.TeamUpdateInput = {};
        if (input.name !== undefined && input.name !== previous.name) {
          data.name = input.name;
          data.nameNormalized = teamNameKey(input.name);
          fields.push('name');
        }
        if (
          input.description !== undefined &&
          input.description !== previous.description
        ) {
          data.description = input.description;
          fields.push('description');
        }
        if (!fields.length) return previous;
        const team = await context.tx.team.update({
          where: { id },
          data,
          select: teamsProjection,
        });
        await audit(context, {
          action: 'identity.team.updated',
          resourceKind: 'team',
          resourceId: id,
          metadata: { changedFields: fields },
        });
        return team;
      },
    );
  }

  archiveTeam(request: Request, id: string, reason: ReasonInput['reason']) {
    return this.perform(
      request,
      'admin.teams.archive',
      true,
      async (context) => {
        if ((await needTeam(context.tx, id)).archivedAt) return;
        await context.tx.team.update({
          where: { id },
          data: {
            archivedAt: await databaseClock(context.tx),
            archivedById: context.actorId,
          },
        });
        await audit(context, {
          action: 'identity.team.archived',
          resourceKind: 'team',
          resourceId: id,
          metadata: { reason },
        });
      },
    );
  }

  listMembers(request: Request, teamId: string, query: PageQuery) {
    return this.perform(request, 'admin.teams.read', false, async ({ tx }) => {
      await needTeam(tx, teamId);
      const cursor = parseCursor(query.cursor);
      const where = { teamId, removedAt: null };
      if (
        cursor &&
        !(await tx.teamMember.findFirst({
          where: { ...where, userId: cursor },
          select: { userId: true },
        }))
      ) {
        throw new UnprocessableEntityException();
      }
      const members = await tx.teamMember.findMany({
        where,
        select: {
          userId: true,
          addedAt: true,
          user: { select: { displayName: true } },
        },
        orderBy: [{ addedAt: 'desc' }, { userId: 'desc' }],
        ...(cursor && {
          cursor: { teamId_userId: { teamId, userId: cursor } },
          skip: 1,
        }),
        take: query.limit + 1,
      });
      return toPage(
        members,
        query.limit,
        (member) => member.userId,
        (member) => ({
          userId: member.userId,
          addedAt: member.addedAt,
          displayName: member.user.displayName,
        }),
      );
    });
  }

  changeMember(request: Request, teamId: string, userId: string, add: boolean) {
    return this.perform(
      request,
      'admin.teams.members.update',
      true,
      async (context) => {
        const { tx, actorId } = context;
        const user = await needUser(tx, userId);
        ensureTeamIsActive(await needTeam(tx, teamId));
        if (add && user.disabledAt) throw new ConflictException();
        const where = { teamId_userId: { teamId, userId } };
        const existing = await tx.teamMember.findUnique({ where });
        const current = existing && existing.removedAt === null;
        if (add === Boolean(current)) return;
        const now = await databaseClock(tx);
        if (add) {
          await tx.teamMember.upsert({
            where,
            create: { teamId, userId, addedAt: now, addedById: actorId },
            update: {
              addedAt: now,
              addedById: actorId,
              removedAt: null,
              removedById: null,
            },
          });
        } else {
          await tx.teamMember.update({
            where,
            data: { removedAt: now, removedById: actorId },
          });
        }
        await audit(context, {
          action: add
            ? 'identity.team.member_added'
            : 'identity.team.member_removed',
          resourceKind: 'team',
          resourceId: teamId,
          subjectUserId: userId,
        });
      },
    );
  }

  listRoles(request: Request) {
    return this.perform(request, 'admin.roles.read', false, async ({ tx }) => {
      const roles = await tx.role.findMany({
        include: { permissions: { include: { permission: true } } },
        orderBy: { code: 'asc' },
      });
      return {
        items: roles.map((role) => ({
          code: role.code,
          label: role.label,
          permissionCodes: role.permissions
            .map((item) => item.permission.code)
            .sort(),
        })),
      };
    });
  }

  getRole(request: Request, roleCode: string) {
    return this.perform(request, 'admin.roles.read', false, async ({ tx }) => {
      const validRoles = ['ADM', 'LQA', 'QA', 'DEV', 'LD', 'VIS'] as const;
      const selectedCode = validRoles.find((code) => code === roleCode);
      if (!selectedCode) throw new NotFoundException();
      const role = await tx.role.findUnique({
        where: { code: selectedCode },
        include: { permissions: { include: { permission: true } } },
      });
      if (!role) throw new NotFoundException();
      return {
        code: role.code,
        label: role.label,
        permissionCodes: role.permissions
          .map((item) => item.permission.code)
          .sort(),
      };
    });
  }

  listPermissions(request: Request) {
    return this.perform(
      request,
      'admin.permissions.read',
      false,
      async ({ tx }) => {
        const permissions = await tx.permission.findMany({
          select: { code: true, resource: true, operation: true },
          orderBy: { code: 'asc' },
        });
        return {
          items: permissions.map((permission) => ({
            ...permission,
            scope: 'GLOBAL' as const,
            individuallyGrantable: isIndividuallyGrantable(permission.code),
          })),
        };
      },
    );
  }

  getUserRoles(request: Request, id: string) {
    return this.perform(
      request,
      'admin.user-roles.read',
      false,
      async ({ tx }) => {
        await needUser(tx, id);
        const roles = await tx.userRole.findMany({
          where: { userId: id, revokedAt: null },
          select: { role: { select: { code: true } } },
        });
        return { roleCodes: roles.map((item) => item.role.code).sort() };
      },
    );
  }

  replaceRoles(request: Request, id: string, input: ReplaceUserRolesInput) {
    return this.perform(
      request,
      'admin.user-roles.update',
      true,
      async (context) => {
        const { tx, actorId, authorization } = context;
        await needUser(tx, id);
        const current = await tx.userRole.findMany({
          where: { userId: id, revokedAt: null },
          include: { role: true },
        });
        const previousCodes = current.map((item) => item.role.code).sort();
        if (!sameSet(previousCodes, input.expectedRoleCodes))
          throw new ConflictException();
        if (sameSet(previousCodes, input.roleCodes)) return;
        const added = input.roleCodes.filter(
          (code) => !previousCodes.includes(code),
        );
        if (id === actorId && added.length) throw new ForbiddenException();
        const roles = await tx.role.findMany({
          where: { code: { in: added } },
          include: { permissions: { include: { permission: true } } },
        });
        if (roles.length !== added.length)
          throw new UnprocessableEntityException();
        if (
          roles.some((role) =>
            role.permissions.some(
              (entry) =>
                !hasGlobalCapability(authorization, entry.permission.code),
            ),
          )
        )
          throw new ForbiddenException();

        const now = await databaseClock(tx);
        for (const item of current) {
          if (!input.roleCodes.includes(item.role.code)) {
            await tx.userRole.update({
              where: { userId_roleId: { userId: id, roleId: item.roleId } },
              data: { revokedAt: now, revokedById: actorId },
            });
          }
        }
        for (const role of roles) {
          await tx.userRole.upsert({
            where: { userId_roleId: { userId: id, roleId: role.id } },
            create: {
              userId: id,
              roleId: role.id,
              grantedAt: now,
              grantedById: actorId,
            },
            update: {
              grantedAt: now,
              grantedById: actorId,
              revokedAt: null,
              revokedById: null,
            },
          });
        }
        await requireEffectiveAdministrator(tx);
        await audit(context, {
          action: 'identity.authorization.user_roles_changed',
          resourceKind: 'user',
          resourceId: id,
          subjectUserId: id,
          metadata: {
            reason: input.reason,
            before: previousCodes,
            after: [...input.roleCodes].sort(),
          },
        });
      },
    );
  }

  getUserPermissions(request: Request, id: string) {
    return this.perform(
      request,
      'admin.user-permissions.read',
      false,
      async ({ tx }) => {
        await needUser(tx, id);
        const values = await tx.userPermission.findMany({
          where: { userId: id, revokedAt: null },
          select: { effect: true, permission: { select: { code: true } } },
          orderBy: { permission: { code: 'asc' } },
        });
        return {
          items: values.map((value) => ({
            effect: value.effect,
            permissionCode: value.permission.code,
          })),
        };
      },
    );
  }

  updatePermission(
    request: Request,
    id: string,
    permissionCode: string,
    input: UpdateUserPermissionInput,
  ) {
    return this.perform(
      request,
      'admin.user-permissions.update',
      true,
      async (context) => {
        const { tx, actorId, authorization } = context;
        await needUser(tx, id);
        const permission = await tx.permission.findUnique({
          where: { code: permissionCode },
          select: { id: true, code: true },
        });
        if (!permission) throw new NotFoundException();
        const where = {
          userId_permissionId: { userId: id, permissionId: permission.id },
        };
        const previous = await tx.userPermission.findUnique({ where });
        const before =
          !previous || previous.revokedAt ? 'NONE' : previous.effect;
        if (before !== input.expectedEffect) throw new ConflictException();
        if (before === input.effect) return;
        if (
          input.effect === 'ALLOW' &&
          !isIndividuallyGrantable(permissionCode)
        ) {
          throw new ForbiddenException();
        }
        const mayIncrease =
          input.effect === 'ALLOW' ||
          (before === 'DENY' && input.effect === 'NONE');
        if (
          mayIncrease &&
          (id === actorId ||
            !hasGlobalCapability(authorization, permissionCode))
        ) {
          throw new ForbiddenException();
        }

        const now = await databaseClock(tx);
        if (input.effect === 'NONE') {
          await tx.userPermission.update({
            where,
            data: { revokedAt: now, revokedById: actorId },
          });
        } else {
          await tx.userPermission.upsert({
            where,
            create: {
              userId: id,
              permissionId: permission.id,
              setAt: now,
              setById: actorId,
              effect: input.effect,
            },
            update: {
              setAt: now,
              setById: actorId,
              effect: input.effect,
              revokedAt: null,
              revokedById: null,
            },
          });
        }
        await requireEffectiveAdministrator(tx);
        await audit(context, {
          action: 'identity.authorization.user_permission_changed',
          resourceKind: 'user',
          resourceId: id,
          subjectUserId: id,
          metadata: {
            permissionCode,
            before,
            after: input.effect,
            reason: input.reason,
          },
        });
      },
    );
  }
}
