import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import { databaseClock, writeIdentityAudit } from '../auth/identity-audit';
import type { Prisma, Requirement } from '../database/generated/client.js';
import {
  projectAuditScope,
  ProjectAuthorizationService,
} from '../projects/project-authorization.service.js';
import { currentRequestCorrelation } from '../security/request-correlation';
import type {
  CreateRequirementInput,
  RequirementHistoryQuery,
  RequirementListQuery,
  RequirementRevisionInput,
  UpdateRequirementInput,
} from './requirements.dto';
import {
  assertRevision,
  decodeCursor,
  pageScope,
  projectRequirement,
  requirementCode,
  requirementFilters,
  requirementPage,
  rethrowRequirementError,
  toDatabasePriority,
  toPublicPriority,
} from './requirements-query';

export async function requireScopedRequirement(
  tx: Prisma.TransactionClient,
  projectId: string,
  id: string,
) {
  const row = await tx.requirement.findFirst({ where: { id, projectId } });
  if (!row) throw new NotFoundException();
  return row;
}

async function requireScopedModule(
  tx: Prisma.TransactionClient,
  projectId: string,
  id: string,
  active: boolean,
) {
  const row = await tx.projectModule.findFirst({
    where: { id, projectId },
    select: { archivedAt: true },
  });
  if (!row) throw new NotFoundException();
  if (active && row.archivedAt) throw new ConflictException();
}

function requirementSnapshot(row: Requirement): Prisma.InputJsonObject {
  return {
    title: row.title,
    description: row.description,
    moduleId: row.moduleId,
    priority: toPublicPriority[row.priority],
    state: row.archivedAt ? 'ARCHIVED' : 'ACTIVE',
  };
}

export async function recordRequirementChange(
  tx: Prisma.TransactionClient,
  actorId: string,
  row: Requirement,
  event: string,
  before: Prisma.InputJsonObject,
  after: Prisma.InputJsonObject,
  item?: { id: string; kind: 'business-rule' | 'acceptance-criterion' },
  scope?: ReturnType<typeof projectAuditScope>,
): Promise<void> {
  const correlationId = currentRequestCorrelation() ?? randomUUID();
  await tx.requirementHistory.create({
    data: {
      requirementId: row.id,
      revision: row.revision,
      actorId,
      event,
      correlationId,
      changes: { before, after, ...(item ? { itemId: item.id } : {}) },
    },
  });
  await writeIdentityAudit(tx, {
    actorId,
    action: 'project.requirement.' + event,
    resourceKind: item?.kind ?? 'requirement',
    resourceId: item?.id ?? row.id,
    correlationId,
    metadata: {
      projectId: row.projectId,
      requirementId: row.id,
      revision: row.revision,
      ...(scope ? { scope } : {}),
    },
  });
}

function historyContent(changes: Prisma.JsonValue) {
  if (!changes || typeof changes !== 'object' || Array.isArray(changes))
    return {};
  return changes;
}

const requirementsOrder = [{ serial: 'asc' }, { id: 'asc' }] as const;
const unavailableCoverage = { status: 'NOT_AVAILABLE', value: null } as const;

function requirementCoverage(covered: number, active: number) {
  return active === 0
    ? unavailableCoverage
    : { status: 'AVAILABLE' as const, value: (covered / active) * 100 };
}

@Injectable()
export class RequirementsService {
  constructor(private readonly access: ProjectAuthorizationService) {}

  list(request: Request, projectId: string, query: RequirementListQuery) {
    return this.access.withProject(
      request,
      projectId,
      'prj.requirements.read',
      'read',
      async ({ tx, project }) => {
        if (query.moduleId)
          await requireScopedModule(tx, projectId, query.moduleId, false);
        const filtered = requirementFilters(projectId, project.code, query);
        const where = {
          ...filtered,
          archivedAt: query.state === 'ARCHIVED' ? { not: null } : null,
        };
        const scope = pageScope([
          'requirements',
          projectId,
          query.state,
          query.s,
          query.priority,
          query.moduleId,
          query.module,
        ]);
        const id = decodeCursor(scope, query.cursor);
        if (
          id &&
          !(await tx.requirement.findFirst({
            where: { ...where, id },
            select: { id: true },
          }))
        ) {
          throw new UnprocessableEntityException();
        }
        const rows = await tx.requirement.findMany({
          where,
          orderBy: [...requirementsOrder],
          take: query.limit + 1,
          ...(id ? { cursor: { id }, skip: 1 } : {}),
        });
        return requirementPage(rows, query.limit, scope, (row) =>
          projectRequirement(row, project.code),
        );
      },
    );
  }

  get(request: Request, projectId: string, id: string) {
    return this.access.withProject(
      request,
      projectId,
      'prj.requirements.read',
      'read',
      async ({ tx, project }) => {
        const row = await requireScopedRequirement(tx, projectId, id);
        return projectRequirement(row, project.code);
      },
    );
  }

  create(request: Request, projectId: string, input: CreateRequirementInput) {
    return this.access
      .withProject(
        request,
        projectId,
        'prj.requirements.create',
        'write',
        async ({ tx, actorId, project }) => {
          if (input.moduleId)
            await requireScopedModule(tx, projectId, input.moduleId, true);
          const { lastNumber } = await tx.projectSequence.upsert({
            where: { projectId_kind: { projectId, kind: 'REQUIREMENT' } },
            create: { projectId, kind: 'REQUIREMENT', lastNumber: 1n },
            update: { lastNumber: { increment: 1n } },
            select: { lastNumber: true },
          });
          const row = await tx.requirement.create({
            data: {
              projectId,
              createdById: actorId,
              serial: lastNumber,
              title: input.title,
              description: input.description,
              priority: toDatabasePriority[input.priority],
              moduleId: input.moduleId ?? null,
            },
          });
          await recordRequirementChange(
            tx,
            actorId,
            row,
            'created',
            {},
            requirementSnapshot(row),
          );
          return projectRequirement(row, project.code);
        },
      )
      .catch(rethrowRequirementError);
  }

  update(
    request: Request,
    projectId: string,
    id: string,
    input: UpdateRequirementInput,
  ) {
    return this.access
      .withProject(
        request,
        projectId,
        'prj.requirements.update',
        'write',
        async ({ tx, actorId, project }) => {
          const original = await requireScopedRequirement(tx, projectId, id);
          assertRevision(original.revision, input.expectedRevision);
          if (original.archivedAt) throw new ConflictException();
          if (input.moduleId)
            await requireScopedModule(tx, projectId, input.moduleId, true);
          const data = {
            title: input.title ?? original.title,
            description: input.description ?? original.description,
            priority:
              input.priority === undefined
                ? original.priority
                : toDatabasePriority[input.priority],
            moduleId:
              input.moduleId === undefined ? original.moduleId : input.moduleId,
          };
          if (
            data.title === original.title &&
            data.description === original.description &&
            data.priority === original.priority &&
            data.moduleId === original.moduleId
          ) {
            return projectRequirement(original, project.code);
          }
          const row = await tx.requirement.update({
            where: { id, revision: original.revision },
            data: { ...data, revision: { increment: 1 } },
          });
          await recordRequirementChange(
            tx,
            actorId,
            row,
            'updated',
            requirementSnapshot(original),
            requirementSnapshot(row),
          );
          return projectRequirement(row, project.code);
        },
      )
      .catch(rethrowRequirementError);
  }

  changeState(
    request: Request,
    projectId: string,
    id: string,
    input: RequirementRevisionInput,
    archive: boolean,
  ) {
    const capability = archive
      ? 'prj.requirements.archive'
      : 'prj.requirements.reactivate';
    return this.access
      .withProject(
        request,
        projectId,
        capability,
        'write',
        async ({ tx, actorId, project, authorization }) => {
          const original = await requireScopedRequirement(tx, projectId, id);
          assertRevision(original.revision, input.expectedRevision);
          if (Boolean(original.archivedAt) === archive)
            return projectRequirement(original, project.code);
          if (!archive && original.moduleId)
            await requireScopedModule(tx, projectId, original.moduleId, true);
          const row = await tx.requirement.update({
            where: { id, revision: original.revision },
            data: {
              archivedAt: archive ? await databaseClock(tx) : null,
              archivedById: archive ? actorId : null,
              revision: { increment: 1 },
            },
          });
          await recordRequirementChange(
            tx,
            actorId,
            row,
            archive ? 'archived' : 'reactivated',
            requirementSnapshot(original),
            requirementSnapshot(row),
            undefined,
            projectAuditScope(authorization),
          );
          return projectRequirement(row, project.code);
        },
      )
      .catch(rethrowRequirementError);
  }

  history(
    request: Request,
    projectId: string,
    id: string,
    query: RequirementHistoryQuery,
  ) {
    return this.access.withProject(
      request,
      projectId,
      'prj.requirements.history.read',
      'read',
      async ({ tx }) => {
        await requireScopedRequirement(tx, projectId, id);
        const scope = pageScope(['history', projectId, id, query.kind]);
        const cursor = decodeCursor(scope, query.cursor);
        const where = {
          requirementId: id,
          ...(query.kind ? { event: query.kind } : {}),
        };
        if (
          cursor &&
          !(await tx.requirementHistory.findFirst({
            where: { ...where, id: cursor },
            select: { id: true },
          }))
        ) {
          throw new UnprocessableEntityException();
        }
        const rows = await tx.requirementHistory.findMany({
          where,
          orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
          take: query.limit + 1,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        });
        return requirementPage(rows, query.limit, scope, (row) => {
          const content = historyContent(row.changes);
          return {
            id: row.id,
            revision: String(row.revision),
            occurredAt: row.occurredAt,
            actorId: row.actorId,
            kind: row.event,
            previousValues: content.before ?? {},
            ...(typeof content.itemId === 'string'
              ? { itemId: content.itemId }
              : {}),
          };
        });
      },
    );
  }

  matrix(request: Request, projectId: string, query: RequirementListQuery) {
    return this.access.withProject(
      request,
      projectId,
      'prj.traceability.read',
      'read',
      async ({ tx, project }) => {
        if (query.moduleId)
          await requireScopedModule(tx, projectId, query.moduleId, false);
        const filtered = requirementFilters(projectId, project.code, query);
        const where = {
          ...filtered,
          archivedAt: query.state === 'ARCHIVED' ? { not: null } : null,
        };
        const scope = pageScope([
          'matrix',
          projectId,
          query.state,
          query.s,
          query.priority,
          query.moduleId,
          query.module,
        ]);
        const cursor = decodeCursor(scope, query.cursor);
        if (
          cursor &&
          !(await tx.requirement.findFirst({
            where: { ...where, id: cursor },
            select: { id: true },
          }))
        ) {
          throw new UnprocessableEntityException();
        }
        const active = { ...filtered, archivedAt: null };
        const eligibleLink = {
          projectId,
          unlinkedAt: null,
          testCase: { state: 'APPROVED' },
        } satisfies Prisma.TestCaseRequirementWhereInput;
        const [rows, activeRequirementCount, coveredRequirementCount] =
          await Promise.all([
            tx.requirement.findMany({
              where,
              include: {
                module: { select: { name: true } },
                _count: { select: { caseLinks: { where: eligibleLink } } },
              },
              orderBy: [...requirementsOrder],
              take: query.limit + 1,
              ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
            }),
            tx.requirement.count({ where: active }),
            tx.requirement.count({
              where: { ...active, caseLinks: { some: eligibleLink } },
            }),
          ]);
        return {
          ...requirementPage(rows, query.limit, scope, (row) => ({
            requirementId: row.id,
            code: requirementCode(project.code, row.serial),
            title: row.title,
            moduleId: row.moduleId,
            moduleName: row.module?.name ?? null,
            priority: toPublicPriority[row.priority],
            state: row.archivedAt ? ('ARCHIVED' as const) : ('ACTIVE' as const),
            coverage: row.archivedAt
              ? unavailableCoverage
              : requirementCoverage(Number(row._count.caseLinks > 0), 1),
          })),
          activeRequirementCount,
          coveredRequirementCount,
          requirementCoverage: requirementCoverage(
            coveredRequirementCount,
            activeRequirementCount,
          ),
          validatedCoverage: unavailableCoverage,
        };
      },
    );
  }
}
