import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { Request } from 'express';
import { databaseClock, writeIdentityAudit } from '../auth/identity-audit.js';
import { Prisma } from '../database/generated/client.js';
import type { Project, ProjectModule } from '../database/generated/client.js';
import {
  canCreateProject,
  projectAuditScope,
  ProjectAuthorizationService,
} from './project-authorization.service.js';

type State = 'ACTIVE' | 'ARCHIVED';
type Revision = number | string;
type Query = { cursor?: string; limit?: number; s?: string; state?: State };
type ModuleQuery = Query & { parentId?: string | null };
type ProjectEdit = {
  name?: string;
  description?: string | null;
  color?: string | null;
  icon?: string | null;
};
type Creation = ProjectEdit & {
  name: string;
  code: string;
  primaryOwnerId: string;
  confirmOwnerLink?: boolean;
};
type Position = { id: string; parentId: string | null; position: number };
type PageCursor = { id: string; order: string };
type Tx = Prisma.TransactionClient;

const icons = new Set([
  'folder',
  'briefcase',
  'flask',
  'layers',
  'shield',
  'code',
]);
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function keyName(name: string) {
  return name.trim().toLowerCase();
}

function assertRevision(actual: number, expected: Revision) {
  if (String(actual) !== String(expected)) throw new ConflictException();
}

function visual(code: string, kind: 'MOD', serial: bigint) {
  return [code, kind, serial.toString().padStart(4, '0')].join('-');
}

function limitFor(limit?: number) {
  return Math.min(100, Math.max(1, limit ?? 25));
}

function boundary(filters: unknown[]) {
  return createHash('sha256')
    .update(JSON.stringify(filters))
    .digest('base64url');
}

function parseCursor(
  cursor: string | undefined,
  scope: string,
): PageCursor | null {
  if (cursor === undefined) return null;
  if (!/^[A-Za-z0-9_-]{1,1800}$/.test(cursor)) {
    throw new UnprocessableEntityException();
  }
  try {
    const decoded = Buffer.from(cursor, 'base64url');
    if (decoded.toString('base64url') !== cursor) throw new Error();
    const data: unknown = JSON.parse(decoded.toString('utf8'));
    if (
      !Array.isArray(data) ||
      data.length !== 3 ||
      data[0] !== scope ||
      typeof data[1] !== 'string' ||
      data[1].length > 512 ||
      typeof data[2] !== 'string' ||
      !uuid.test(data[2])
    ) {
      throw new Error();
    }
    return { order: data[1], id: data[2] };
  } catch {
    throw new UnprocessableEntityException();
  }
}

function pageOf<T, R>(
  rows: T[],
  limit: number,
  scope: string,
  item: (value: T) => R,
  order: (value: T) => [string, string],
) {
  const slice = rows.slice(0, limit);
  const final = slice.at(-1);
  return {
    items: slice.map(item),
    nextCursor:
      rows.length > limit && final !== undefined
        ? Buffer.from(JSON.stringify([scope, ...order(final)])).toString(
            'base64url',
          )
        : null,
  };
}

function projectView(project: Project, capabilities?: string[]) {
  return {
    id: project.id,
    code: project.code,
    name: project.name,
    description: project.description,
    primaryOwnerId: project.primaryOwnerId,
    color: project.color,
    icon: project.icon,
    maxModuleDepth: project.maxModuleDepth,
    state: (project.archivedAt ? 'ARCHIVED' : 'ACTIVE') as State,
    createdAt: project.createdAt,
    createdById: project.createdById,
    updatedAt: project.updatedAt,
    revision: String(project.revision),
    treeRevision: String(project.treeRevision),
    ...(capabilities === undefined ? {} : { capabilities }),
  };
}

function moduleView(
  module: ProjectModule,
  project: Project,
  hasChildren?: boolean,
) {
  return {
    id: module.id,
    projectId: module.projectId,
    parentId: module.parentId,
    code: visual(project.code, 'MOD', module.serial),
    name: module.name,
    position: module.position,
    state: (module.archivedAt ? 'ARCHIVED' : 'ACTIVE') as State,
    treeRevision: String(project.treeRevision),
    createdAt: module.createdAt,
    updatedAt: module.updatedAt,
    ...(hasChildren === undefined ? {} : { hasChildren }),
  };
}

function projectData(input: ProjectEdit) {
  if (input.icon != null && !icons.has(input.icon)) {
    throw new UnprocessableEntityException();
  }
  return {
    name: input.name?.trim(),
    nameKey: input.name === undefined ? undefined : keyName(input.name),
    description: input.description?.trim() ?? input.description,
    color: input.color?.toUpperCase() ?? input.color,
    icon: input.icon,
  };
}

function audit(
  tx: Tx,
  actorId: string,
  action: string,
  resourceKind: 'project' | 'project_module',
  resourceId: string,
  metadata?: Prisma.InputJsonObject,
) {
  return writeIdentityAudit(tx, {
    actorId,
    action,
    resourceKind,
    resourceId,
    metadata,
  });
}

async function convertConflicts<T>(work: Promise<T>): Promise<T> {
  try {
    return await work;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      ['P2002', 'P2003', 'P2034'].includes(error.code)
    ) {
      throw new ConflictException();
    }
    throw error;
  }
}

async function activeUser(tx: Tx, userId: string) {
  const user = await tx.user.findFirst({
    where: { id: userId, disabledAt: null },
    select: { id: true },
  });
  if (!user) throw new UnprocessableEntityException();
}

async function memberIsActive(tx: Tx, projectId: string, userId: string) {
  return Boolean(
    await tx.projectMember.findFirst({
      where: { projectId, userId, endedAt: null, user: { disabledAt: null } },
      select: { id: true },
    }),
  );
}

async function projectModule(tx: Tx, projectId: string, moduleId: string) {
  const node = await tx.projectModule.findFirst({
    where: { projectId, id: moduleId },
  });
  if (!node) throw new NotFoundException();
  return node;
}

function onlyActive(node: ProjectModule) {
  if (node.archivedAt) throw new ConflictException();
}

async function treeRevision(tx: Tx, projectId: string) {
  return tx.project.update({
    where: { id: projectId },
    data: { treeRevision: { increment: 1 } },
  });
}

async function nextPosition(
  tx: Tx,
  projectId: string,
  parentId: string | null,
) {
  const result = await tx.projectModule.aggregate({
    where: { projectId, parentId, archivedAt: null },
    _max: { position: true },
  });
  return (result._max.position ?? 0) + 1;
}

async function nextModuleNumber(tx: Tx, projectId: string) {
  const rows = await tx.$queryRaw<Array<{ lastNumber: bigint }>>`
    INSERT INTO "ProjectSequence" ("projectId", "kind", "lastNumber")
      VALUES (${projectId}::uuid, 'MODULE'::"ProjectSequenceKind", 1)
    ON CONFLICT ("projectId", "kind") DO UPDATE
      SET "lastNumber" = "ProjectSequence"."lastNumber" + 1
    RETURNING "lastNumber"`;
  const first = rows[0];
  if (!first) throw new ConflictException();
  return first.lastNumber;
}

function depths(nodes: Array<Pick<Position, 'id' | 'parentId'>>) {
  const parents = new Map(nodes.map((node) => [node.id, node.parentId]));
  const calculated = new Map<string, number>();
  const visiting = new Set<string>();
  function visit(id: string): number {
    const prior = calculated.get(id);
    if (prior !== undefined) return prior;
    if (visiting.has(id) || visiting.size >= 30) throw new ConflictException();
    if (!parents.has(id)) throw new ConflictException();
    visiting.add(id);
    const parent = parents.get(id);
    const depth = parent == null ? 1 : visit(parent) + 1;
    visiting.delete(id);
    calculated.set(id, depth);
    return depth;
  }
  for (const id of parents.keys()) visit(id);
  return calculated;
}

function verifyTree(
  nodes: Array<Pick<Position, 'id' | 'parentId'>>,
  limit: number,
) {
  if ([...depths(nodes).values()].some((value) => value > limit)) {
    throw new ConflictException();
  }
}

async function allNodes(tx: Tx, projectId: string) {
  return tx.projectModule.findMany({
    where: { projectId },
    select: { id: true, parentId: true, archivedAt: true },
  });
}

@Injectable()
export class ProjectDomainService {
  constructor(private readonly auth: ProjectAuthorizationService) {}

  list(request: Request, query: Query) {
    return this.auth.withGlobal(
      request,
      false,
      async ({ tx, actorId, authorization }) => {
        const state = query.state ?? 'ACTIVE';
        const search = query.s?.trim() ?? '';
        const scope = boundary(['projects', actorId, state, search]);
        const cursor = parseCursor(query.cursor, scope);
        const limit = limitFor(query.limit);
        const administrator = authorization.roleCodes.includes('ADM');
        const filters: Prisma.ProjectWhereInput = {
          archivedAt: state === 'ARCHIVED' ? { not: null } : null,
          ...(administrator
            ? {}
            : { members: { some: { userId: actorId, endedAt: null } } }),
          ...(search
            ? {
                AND: [
                  {
                    OR: [
                      { name: { contains: search, mode: 'insensitive' } },
                      { code: { contains: search, mode: 'insensitive' } },
                    ],
                  },
                ],
              }
            : {}),
          ...(cursor
            ? {
                OR: [
                  { nameKey: { gt: cursor.order } },
                  { nameKey: cursor.order, id: { gt: cursor.id } },
                ],
              }
            : {}),
        };
        const rows =
          authorization.roleCodes.length === 0
            ? []
            : await tx.project.findMany({
                where: filters,
                orderBy: [{ nameKey: 'asc' }, { id: 'asc' }],
                take: limit + 1,
              });
        return {
          ...pageOf(
            rows,
            limit,
            scope,
            (project) => ({
              id: project.id,
              code: project.code,
              name: project.name,
              color: project.color,
              icon: project.icon,
              state: (project.archivedAt ? 'ARCHIVED' : 'ACTIVE') as State,
              updatedAt: project.updatedAt,
            }),
            (project) => [project.nameKey, project.id],
          ),
          canCreate: canCreateProject(authorization),
        };
      },
    );
  }

  principals(request: Request, query: Query) {
    return this.auth.withGlobal(
      request,
      false,
      async ({ tx, actorId, authorization }) => {
        if (!canCreateProject(authorization)) throw new ForbiddenException();
        const search = query.s?.trim() ?? '';
        const scope = boundary(['eligible-principals', actorId, search]);
        const cursor = parseCursor(query.cursor, scope);
        const limit = limitFor(query.limit);
        const rows = await tx.user.findMany({
          where: {
            disabledAt: null,
            ...(search
              ? { displayName: { contains: search, mode: 'insensitive' } }
              : {}),
            ...(cursor
              ? {
                  OR: [
                    { displayName: { gt: cursor.order } },
                    { displayName: cursor.order, id: { gt: cursor.id } },
                  ],
                }
              : {}),
          },
          orderBy: [{ displayName: 'asc' }, { id: 'asc' }],
          select: { id: true, displayName: true },
          take: limit + 1,
        });
        return pageOf(
          rows,
          limit,
          scope,
          (user) => ({
            id: user.id,
            label: user.displayName,
          }),
          (user) => [user.displayName, user.id],
        );
      },
    );
  }

  create(request: Request, input: Creation) {
    return convertConflicts(
      this.auth.withGlobal(
        request,
        true,
        async ({ tx, actorId, authorization }) => {
          if (!canCreateProject(authorization)) throw new ForbiddenException();
          await activeUser(tx, input.primaryOwnerId);
          if (
            actorId !== input.primaryOwnerId &&
            input.confirmOwnerLink !== true
          ) {
            throw new UnprocessableEntityException();
          }
          const project = await tx.project.create({
            data: {
              ...projectData(input),
              name: input.name.trim(),
              nameKey: keyName(input.name),
              code: input.code.trim().toUpperCase(),
              primaryOwnerId: input.primaryOwnerId,
              createdById: actorId,
            },
          });
          await tx.projectMember.create({
            data: {
              projectId: project.id,
              userId: actorId,
              startedById: actorId,
              isManager: true,
            },
          });
          const capabilities = await this.auth.evaluate(
            tx,
            project.id,
            actorId,
          );
          const linkedUsers = [actorId];
          if (actorId !== input.primaryOwnerId) {
            if (!capabilities.includes('prj.members.manage'))
              throw new ConflictException();
            await tx.projectMember.create({
              data: {
                projectId: project.id,
                userId: input.primaryOwnerId,
                startedById: actorId,
              },
            });
            linkedUsers.push(input.primaryOwnerId);
          }
          await audit(tx, actorId, 'project.created', 'project', project.id);
          for (const userId of linkedUsers) {
            await audit(
              tx,
              actorId,
              'project.member.added',
              'project',
              project.id,
              {
                userId,
              },
            );
          }
          return projectView(project, capabilities);
        },
      ),
    );
  }

  detail(request: Request, projectId: string) {
    return this.auth.withProject(
      request,
      projectId,
      'prj.read',
      'read',
      ({ project, caps }) => projectView(project, caps),
    );
  }

  update(
    request: Request,
    projectId: string,
    input: ProjectEdit & { expectedRevision: Revision },
  ) {
    return convertConflicts(
      this.auth.withProject(
        request,
        projectId,
        'prj.update',
        'write',
        async ({ tx, actorId, project, caps }) => {
          assertRevision(project.revision, input.expectedRevision);
          const saved = await tx.project.update({
            where: { id: project.id },
            data: { ...projectData(input), revision: { increment: 1 } },
          });
          await audit(tx, actorId, 'project.updated', 'project', project.id);
          return projectView(saved, caps);
        },
      ),
    );
  }

  archive(
    request: Request,
    projectId: string,
    input: { expectedRevision: Revision },
  ) {
    return this.auth.withProject(
      request,
      projectId,
      'prj.archive',
      'archive',
      async ({ tx, actorId, project, caps, authorization }) => {
        assertRevision(project.revision, input.expectedRevision);
        if (project.archivedAt) return projectView(project, caps);
        const saved = await tx.project.update({
          where: { id: project.id },
          data: {
            archivedAt: await databaseClock(tx),
            archivedById: actorId,
            revision: { increment: 1 },
          },
        });
        await audit(tx, actorId, 'project.archived', 'project', project.id, {
          scope: projectAuditScope(authorization),
        });
        return projectView(saved, caps);
      },
    );
  }

  reactivate(
    request: Request,
    projectId: string,
    input: { expectedRevision: Revision; primaryOwnerId?: string },
  ) {
    return convertConflicts(
      this.auth.withProject(
        request,
        projectId,
        'prj.reactivate',
        'reactivate',
        async ({ tx, actorId, project, caps, authorization }) => {
          assertRevision(project.revision, input.expectedRevision);
          if (!project.archivedAt) {
            if (input.primaryOwnerId !== undefined)
              throw new ConflictException();
            return projectView(project, caps);
          }
          const currentOwnerValid = await memberIsActive(
            tx,
            project.id,
            project.primaryOwnerId,
          );
          if (
            (currentOwnerValid && input.primaryOwnerId !== undefined) ||
            (!currentOwnerValid && input.primaryOwnerId === undefined)
          ) {
            throw new ConflictException();
          }
          if (input.primaryOwnerId !== undefined) {
            if (!caps.includes('prj.owner.transfer'))
              throw new ForbiddenException();
            if (!(await memberIsActive(tx, project.id, input.primaryOwnerId))) {
              throw new UnprocessableEntityException();
            }
          }
          const saved = await tx.project.update({
            where: { id: project.id },
            data: {
              primaryOwnerId: input.primaryOwnerId,
              archivedAt: null,
              archivedById: null,
              revision: { increment: 1 },
            },
          });
          if (input.primaryOwnerId !== undefined) {
            await audit(
              tx,
              actorId,
              'project.principal.transferred',
              'project',
              project.id,
              {
                previousOwnerId: project.primaryOwnerId,
                newOwnerId: saved.primaryOwnerId,
                scope: projectAuditScope(authorization),
              },
            );
          }
          await audit(
            tx,
            actorId,
            'project.reactivated',
            'project',
            project.id,
            { scope: projectAuditScope(authorization) },
          );
          return projectView(saved, caps);
        },
      ),
    );
  }

  setDepthLimit(
    request: Request,
    projectId: string,
    input: {
      maxModuleDepth: number;
      expectedRevision: Revision;
      expectedTreeRevision: Revision;
    },
  ) {
    return this.auth.withProject(
      request,
      projectId,
      'prj.depth.update',
      'write',
      async ({ tx, actorId, project, caps }) => {
        assertRevision(project.revision, input.expectedRevision);
        assertRevision(project.treeRevision, input.expectedTreeRevision);
        if (project.maxModuleDepth === input.maxModuleDepth)
          return projectView(project, caps);
        verifyTree(await allNodes(tx, project.id), input.maxModuleDepth);
        const saved = await tx.project.update({
          where: { id: project.id },
          data: {
            maxModuleDepth: input.maxModuleDepth,
            revision: { increment: 1 },
            treeRevision: { increment: 1 },
          },
        });
        await audit(
          tx,
          actorId,
          'project.depth.updated',
          'project',
          project.id,
          {
            previousLimit: project.maxModuleDepth,
            newLimit: saved.maxModuleDepth,
          },
        );
        return projectView(saved, caps);
      },
    );
  }

  transferOwner(
    request: Request,
    projectId: string,
    input: { primaryOwnerId: string; expectedRevision: Revision },
  ) {
    return this.auth.withProject(
      request,
      projectId,
      'prj.owner.transfer',
      'write',
      async ({ tx, actorId, project, caps, authorization }) => {
        assertRevision(project.revision, input.expectedRevision);
        if (project.primaryOwnerId === input.primaryOwnerId)
          return projectView(project, caps);
        if (!(await memberIsActive(tx, project.id, input.primaryOwnerId))) {
          throw new UnprocessableEntityException();
        }
        const saved = await tx.project.update({
          where: { id: project.id },
          data: {
            primaryOwnerId: input.primaryOwnerId,
            revision: { increment: 1 },
          },
        });
        await audit(
          tx,
          actorId,
          'project.principal.transferred',
          'project',
          project.id,
          {
            previousOwnerId: project.primaryOwnerId,
            newOwnerId: saved.primaryOwnerId,
            scope: projectAuditScope(authorization),
          },
        );
        return projectView(saved, caps);
      },
    );
  }

  listModules(request: Request, projectId: string, query: ModuleQuery) {
    return this.auth.withProject(
      request,
      projectId,
      'prj.read',
      'read',
      async ({ tx, actorId, project }) => {
        const parentId = query.parentId ?? null;
        if (parentId !== null) await projectModule(tx, project.id, parentId);
        const state = query.state ?? 'ACTIVE';
        const search = query.s?.trim() ?? '';
        const scope = boundary([
          'modules',
          actorId,
          projectId,
          parentId,
          state,
          search,
        ]);
        const cursor = parseCursor(query.cursor, scope);
        const position = cursor ? Number(cursor.order) : undefined;
        if (
          position !== undefined &&
          (!Number.isInteger(position) || position < 1 || position > 2147483647)
        ) {
          throw new UnprocessableEntityException();
        }
        const limit = limitFor(query.limit);
        const archivedAt = state === 'ARCHIVED' ? { not: null } : null;
        const rows = await tx.projectModule.findMany({
          where: {
            projectId: project.id,
            parentId,
            archivedAt,
            ...(search
              ? { name: { contains: search, mode: 'insensitive' } }
              : {}),
            ...(cursor
              ? {
                  OR: [
                    { position: { gt: position } },
                    { position, id: { gt: cursor.id } },
                  ],
                }
              : {}),
          },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          take: limit + 1,
          include: {
            _count: { select: { children: { where: { archivedAt } } } },
          },
        });
        return {
          ...pageOf(
            rows,
            limit,
            scope,
            (row) => moduleView(row, project, row._count.children > 0),
            (row) => [String(row.position), row.id],
          ),
          treeRevision: String(project.treeRevision),
        };
      },
    );
  }

  getModule(request: Request, projectId: string, moduleId: string) {
    return this.auth.withProject(
      request,
      projectId,
      'prj.read',
      'read',
      async ({ tx, project }) =>
        moduleView(await projectModule(tx, project.id, moduleId), project),
    );
  }

  createModule(
    request: Request,
    projectId: string,
    input: {
      name: string;
      parentId?: string | null;
      expectedTreeRevision: Revision;
    },
  ) {
    return convertConflicts(
      this.auth.withProject(
        request,
        projectId,
        'prj.modules.create',
        'write',
        async ({ tx, actorId, project }) => {
          assertRevision(project.treeRevision, input.expectedTreeRevision);
          const parentId = input.parentId ?? null;
          if (parentId !== null) {
            onlyActive(await projectModule(tx, project.id, parentId));
            const depth = depths(await allNodes(tx, project.id)).get(parentId);
            if (depth === undefined || depth >= project.maxModuleDepth)
              throw new ConflictException();
          }
          const saved = await tx.projectModule.create({
            data: {
              projectId: project.id,
              parentId,
              name: input.name.trim(),
              nameKey: keyName(input.name),
              serial: await nextModuleNumber(tx, project.id),
              position: await nextPosition(tx, project.id, parentId),
              createdById: actorId,
            },
          });
          const updated = await treeRevision(tx, project.id);
          await audit(
            tx,
            actorId,
            'project.module.created',
            'project_module',
            saved.id,
          );
          return moduleView(saved, updated, false);
        },
      ),
    );
  }

  updateModule(
    request: Request,
    projectId: string,
    moduleId: string,
    input: { name: string; expectedTreeRevision: Revision },
  ) {
    return convertConflicts(
      this.auth.withProject(
        request,
        projectId,
        'prj.modules.update',
        'write',
        async ({ tx, actorId, project }) => {
          assertRevision(project.treeRevision, input.expectedTreeRevision);
          const node = await projectModule(tx, project.id, moduleId);
          onlyActive(node);
          const name = input.name.trim();
          if (node.name === name) return moduleView(node, project);
          const saved = await tx.projectModule.update({
            where: { id: node.id },
            data: { name, nameKey: keyName(name) },
          });
          const updated = await treeRevision(tx, project.id);
          await audit(
            tx,
            actorId,
            'project.module.updated',
            'project_module',
            node.id,
          );
          return moduleView(saved, updated);
        },
      ),
    );
  }

  moveModule(
    request: Request,
    projectId: string,
    moduleId: string,
    input: { parentId: string | null; expectedTreeRevision: Revision },
  ) {
    return convertConflicts(
      this.auth.withProject(
        request,
        projectId,
        'prj.modules.move',
        'write',
        async ({ tx, actorId, project }) => {
          assertRevision(project.treeRevision, input.expectedTreeRevision);
          const node = await projectModule(tx, project.id, moduleId);
          onlyActive(node);
          if (node.parentId === input.parentId)
            return moduleView(node, project);
          if (input.parentId !== null)
            onlyActive(await projectModule(tx, project.id, input.parentId));
          const proposed = (await allNodes(tx, project.id)).map((row) =>
            row.id === node.id ? { ...row, parentId: input.parentId } : row,
          );
          verifyTree(proposed, project.maxModuleDepth);
          const saved = await tx.projectModule.update({
            where: { id: node.id },
            data: {
              parentId: input.parentId,
              position: await nextPosition(tx, project.id, input.parentId),
            },
          });
          const updated = await treeRevision(tx, project.id);
          await audit(
            tx,
            actorId,
            'project.module.moved',
            'project_module',
            node.id,
            {
              previousParentId: node.parentId,
              newParentId: saved.parentId,
            },
          );
          return moduleView(saved, updated);
        },
      ),
    );
  }

  orderModules(
    request: Request,
    projectId: string,
    input: {
      parentId: string | null;
      moduleId: string;
      beforeId: string | null;
      expectedTreeRevision: Revision;
    },
  ) {
    return this.auth.withProject(
      request,
      projectId,
      'prj.modules.order',
      'write',
      async ({ tx, actorId, project }) => {
        assertRevision(project.treeRevision, input.expectedTreeRevision);
        const source = await projectModule(tx, project.id, input.moduleId);
        onlyActive(source);
        if (source.parentId !== input.parentId) throw new ConflictException();
        if (input.beforeId === source.id)
          throw new UnprocessableEntityException();
        if (input.beforeId !== null) {
          const anchor = await projectModule(tx, project.id, input.beforeId);
          onlyActive(anchor);
          if (anchor.parentId !== input.parentId) throw new ConflictException();
        }
        const siblings = await tx.projectModule.findMany({
          where: {
            projectId: project.id,
            parentId: input.parentId,
            archivedAt: null,
          },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          select: { id: true },
        });
        const ordered = siblings.filter((row) => row.id !== source.id);
        const sourcePosition =
          input.beforeId === null
            ? ordered.length
            : ordered.findIndex((row) => row.id === input.beforeId);
        if (sourcePosition < 0) throw new ConflictException();
        ordered.splice(sourcePosition, 0, { id: source.id });
        if (ordered.every((row, index) => row.id === siblings[index]?.id)) {
          return {
            position: source.position,
            treeRevision: String(project.treeRevision),
          };
        }
        const params = Prisma.join(
          ordered.map((row) => Prisma.sql`${row.id}::uuid`),
        );
        const now = await databaseClock(tx);
        await tx.$executeRaw`
        UPDATE "ProjectModule" m
          SET "position" = keys.rank::integer, "updatedAt" = ${now}
        FROM unnest(ARRAY[${params}]) WITH ORDINALITY AS keys(id, rank)
        WHERE m.id = keys.id AND m."projectId" = ${project.id}::uuid
          AND m."position" <> keys.rank`;
        const updated = await treeRevision(tx, project.id);
        await audit(
          tx,
          actorId,
          'project.module.reordered',
          'project_module',
          source.id,
          {
            position: sourcePosition + 1,
          },
        );
        return {
          position: sourcePosition + 1,
          treeRevision: String(updated.treeRevision),
        };
      },
    );
  }

  archiveModule(
    request: Request,
    projectId: string,
    moduleId: string,
    input: { expectedTreeRevision: Revision },
  ) {
    return this.auth.withProject(
      request,
      projectId,
      'prj.modules.archive',
      'write',
      async ({ tx, actorId, project }) => {
        assertRevision(project.treeRevision, input.expectedTreeRevision);
        const node = await projectModule(tx, project.id, moduleId);
        if (node.archivedAt) return moduleView(node, project);
        const [child, requirement] = await Promise.all([
          tx.$queryRaw<Array<{ id: string }>>`
          WITH RECURSIVE children AS (
            SELECT id, "archivedAt" FROM "ProjectModule"
              WHERE "projectId" = ${project.id}::uuid AND "parentId" = ${node.id}::uuid
            UNION
            SELECT m.id, m."archivedAt" FROM "ProjectModule" m
              JOIN children c ON m."parentId" = c.id
              WHERE m."projectId" = ${project.id}::uuid
          )
          SELECT id FROM children WHERE "archivedAt" IS NULL LIMIT 1`,
          tx.requirement.findFirst({
            where: {
              projectId: project.id,
              moduleId: node.id,
              archivedAt: null,
            },
            select: { id: true },
          }),
        ]);
        if (child.length || requirement) throw new ConflictException();
        const saved = await tx.projectModule.update({
          where: { id: node.id },
          data: { archivedAt: await databaseClock(tx), archivedById: actorId },
        });
        const updated = await treeRevision(tx, project.id);
        await audit(
          tx,
          actorId,
          'project.module.archived',
          'project_module',
          node.id,
        );
        return moduleView(saved, updated);
      },
    );
  }

  reactivateModule(
    request: Request,
    projectId: string,
    moduleId: string,
    input: { expectedTreeRevision: Revision },
  ) {
    return convertConflicts(
      this.auth.withProject(
        request,
        projectId,
        'prj.modules.reactivate',
        'write',
        async ({ tx, actorId, project }) => {
          assertRevision(project.treeRevision, input.expectedTreeRevision);
          const node = await projectModule(tx, project.id, moduleId);
          if (!node.archivedAt) return moduleView(node, project);
          if (node.parentId !== null)
            onlyActive(await projectModule(tx, project.id, node.parentId));
          verifyTree(await allNodes(tx, project.id), project.maxModuleDepth);
          const saved = await tx.projectModule.update({
            where: { id: node.id },
            data: {
              archivedAt: null,
              archivedById: null,
              position: await nextPosition(tx, project.id, node.parentId),
            },
          });
          const updated = await treeRevision(tx, project.id);
          await audit(
            tx,
            actorId,
            'project.module.reactivated',
            'project_module',
            node.id,
          );
          return moduleView(saved, updated);
        },
      ),
    );
  }
}
