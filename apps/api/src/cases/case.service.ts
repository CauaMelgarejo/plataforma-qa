import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import { databaseClock, writeIdentityAudit } from '../auth/identity-audit';
import type {
  Prisma,
  TestCase,
  TestCaseStep,
} from '../database/generated/client.js';
import {
  projectAuditScope,
  ProjectAuthorizationService,
  type ProjectContext,
} from '../projects/project-authorization.service';
import {
  assertRevision,
  decodeCursor,
  pageScope,
  requirementCode,
  requirementPage,
  toDatabasePriority,
  toPublicPriority,
} from '../requirements/requirements-query';
import { currentRequestCorrelation } from '../security/request-correlation';
import type {
  CaseList,
  CasePageQuery,
  CaseSearch,
  CreateCase,
  LinkList,
  StepInput,
  UpdateCase,
} from './case-contract';

const orderedSteps = { orderBy: { position: 'asc' } } as const;
type WithSteps = TestCase & { steps: TestCaseStep[] };
type PreparedStep = Omit<TestCaseStep, 'testCaseId'>;

export function codeFor(projectCode: string, serial: bigint) {
  return projectCode + '-CASE-' + String(serial).padStart(4, '0');
}

export function caseSearchFilter(
  projectCode: string,
  query?: string,
): Prisma.TestCaseWhereInput {
  if (!query) return {};
  const prefix = projectCode.toUpperCase() + '-CASE-';
  const suffix = query.toUpperCase().startsWith(prefix)
    ? query.slice(prefix.length)
    : '';
  const serial = /^\d{1,18}$/.test(suffix) ? BigInt(suffix) : undefined;
  return {
    OR: [
      { title: { contains: query, mode: 'insensitive' } },
      ...(serial === undefined ? [] : [{ serial }]),
    ],
  };
}

function summary(row: TestCase, projectCode: string) {
  const { serial, revision, priority, ...values } = row;
  return {
    ...values,
    code: codeFor(projectCode, serial),
    revision: String(revision),
    priority: toPublicPriority[priority],
  };
}

function detail(row: WithSteps, projectCode: string) {
  const { steps, ...values } = row;
  return {
    ...summary(values, projectCode),
    steps: steps.map(stepView),
  };
}

function stepView({
  id,
  position,
  action,
  expected,
  keyword,
  text,
}: PreparedStep) {
  return { id, position, action, expected, keyword, text };
}

function snapshot(row: WithSteps, projectCode: string): Prisma.InputJsonObject {
  const { createdAt, updatedAt, ...values } = detail(row, projectCode);
  return {
    ...values,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
}

async function scopedCase(ctx: ProjectContext, id: string) {
  const found = await ctx.tx.testCase.findUnique({
    where: { projectId_id: { projectId: ctx.project.id, id } },
    include: { steps: orderedSteps },
  });
  if (!found) throw new NotFoundException();
  return found;
}

function assertEditable(row: WithSteps, expectedRevision: string) {
  assertRevision(row.revision, expectedRevision);
  if (row.state === 'ARCHIVED') throw new ConflictException();
}

function normalizeSteps(
  format: TestCase['format'],
  input: StepInput[],
  existing: TestCaseStep[],
): PreparedStep[] {
  const valid = new Set(existing.map(({ id }) => id));
  return input.map((step, position) => {
    const id = step.id?.toLowerCase();
    if (id && !valid.delete(id)) throw new UnprocessableEntityException();
    if (
      format === 'BDD'
        ? step.action !== undefined || step.expected !== undefined
        : step.keyword !== undefined || step.text !== undefined
    ) {
      throw new UnprocessableEntityException();
    }
    return {
      id: id ?? randomUUID(),
      position: position + 1,
      action: step.action || null,
      expected: step.expected || null,
      keyword: step.keyword ?? null,
      text: step.text || null,
    };
  });
}

export function isReadyForApproval(
  format: TestCase['format'],
  steps: PreparedStep[],
): boolean {
  if (steps.length === 0) return false;
  if (format === 'TRADITIONAL')
    return steps.every((step) => step.action && step.expected);
  const ordered = ['GIVEN', 'WHEN', 'THEN'];
  let current = -1;
  for (const { keyword, text } of steps) {
    if (!text || !keyword) return false;
    if (keyword === 'AND' || keyword === 'BUT') {
      if (current < 0) return false;
      continue;
    }
    const index = ordered.indexOf(keyword);
    if (index < current || index > current + 1) return false;
    current = index;
  }
  return current === ordered.length - 1;
}

async function auditChange(
  ctx: ProjectContext,
  row: WithSteps,
  event: string,
  changes: Prisma.InputJsonObject,
) {
  const correlationId = currentRequestCorrelation() ?? randomUUID();
  await ctx.tx.testCaseHistory.create({
    data: {
      testCaseId: row.id,
      revision: row.revision,
      actorId: ctx.actorId,
      event,
      changes,
      correlationId,
    },
  });
  await writeIdentityAudit(ctx.tx, {
    actorId: ctx.actorId,
    action: 'project.case.' + event,
    resourceKind: 'test-case',
    resourceId: row.id,
    correlationId,
    metadata: {
      projectId: ctx.project.id,
      scope: projectAuditScope(),
      revision: row.revision,
    },
  });
}

async function classificationLabel(ctx: ProjectContext, code: string) {
  const row = await ctx.tx.caseClassification.findUnique({
    where: { projectId_code: { projectId: ctx.project.id, code } },
  });
  if (!row?.active) throw new UnprocessableEntityException();
  return row.label;
}

async function checkComplexity(ctx: ProjectContext, value: number) {
  const row = await ctx.tx.caseComplexity.findUnique({
    where: { projectId_value: { projectId: ctx.project.id, value } },
  });
  if (!row?.active) throw new UnprocessableEntityException();
}

async function checkAssociations(
  ctx: ProjectContext,
  input: { moduleId?: string | null; responsibleId?: string | null },
) {
  if (input.moduleId) {
    const module = await ctx.tx.projectModule.findUnique({
      where: {
        projectId_id: { projectId: ctx.project.id, id: input.moduleId },
      },
    });
    if (!module) throw new NotFoundException();
    if (module.archivedAt) throw new ConflictException();
  }
  if (input.responsibleId) {
    const member = await ctx.tx.projectMember.findFirst({
      where: {
        projectId: ctx.project.id,
        userId: input.responsibleId,
        endedAt: null,
        user: { disabledAt: null },
      },
      select: { id: true },
    });
    if (!member) throw new UnprocessableEntityException();
  }
}

function queryById(cursor: string | undefined) {
  return cursor ? { id: { gt: cursor } } : {};
}

function caseContent(row: WithSteps) {
  return {
    title: row.title,
    description: row.description,
    moduleId: row.moduleId,
    responsibleId: row.responsibleId,
    classificationCode: row.classificationCode,
    classificationLabel: row.classificationLabel,
    complexity: row.complexity,
    format: row.format,
    priority: row.priority,
    preconditions: row.preconditions,
    testData: row.testData,
    steps: row.steps.map(stepView),
  };
}

export async function createCaseInContext(
  ctx: ProjectContext,
  input: CreateCase,
  id?: string,
) {
  const { tx, actorId, project } = ctx;
  const { steps, priority, preconditions, testData, ...fields } = input;
  await checkAssociations(ctx, fields);
  await checkComplexity(ctx, fields.complexity);
  const label = await classificationLabel(ctx, fields.classificationCode);
  const content = normalizeSteps(fields.format, steps, []);
  const { lastNumber } = await tx.projectSequence.upsert({
    where: { projectId_kind: { projectId: project.id, kind: 'CASE' } },
    create: { projectId: project.id, kind: 'CASE', lastNumber: 1n },
    update: { lastNumber: { increment: 1n } },
    select: { lastNumber: true },
  });
  const row = await tx.testCase.create({
    data: {
      ...fields,
      id,
      projectId: project.id,
      createdById: actorId,
      serial: lastNumber,
      classificationLabel: label,
      priority: toDatabasePriority[priority],
      preconditions: preconditions || null,
      testData: testData || null,
      steps: { create: content },
    },
    include: { steps: orderedSteps },
  });
  await auditChange(ctx, row, 'created', {
    after: snapshot(row, project.code),
  });
  return row;
}

export function caseDetailInContext(ctx: ProjectContext, row: WithSteps) {
  return detail(row, ctx.project.code);
}

export async function transitionCaseInContext(
  ctx: ProjectContext,
  original: WithSteps,
  target: TestCase['state'],
) {
  if (original.state === target) return original;
  if (
    target === 'DRAFT'
      ? original.state !== 'ARCHIVED'
      : target === 'APPROVED' && original.state !== 'DRAFT'
  )
    throw new ConflictException();
  if (
    target === 'APPROVED' &&
    !isReadyForApproval(original.format, original.steps)
  )
    throw new UnprocessableEntityException();
  const saved = await ctx.tx.testCase.update({
    where: { id: original.id, revision: original.revision },
    data: { state: target, revision: { increment: 1 } },
    include: { steps: orderedSteps },
  });
  const event = {
    APPROVED: 'approved',
    ARCHIVED: 'archived',
    DRAFT: 'reactivated',
  }[target];
  await auditChange(ctx, saved, event, {
    before: { state: original.state },
    after: { state: target },
  });
  return saved;
}

export async function linkCaseRequirementInContext(
  ctx: ProjectContext,
  original: WithSteps,
  requirementId: string,
  linked: boolean,
) {
  const { tx, actorId, project } = ctx;
  const requirement = await scopedRequirement(tx, project.id, requirementId);
  const where = {
    projectId: project.id,
    testCaseId: original.id,
    requirementId,
  };
  const known = await tx.testCaseRequirement.findFirst({
    where: { ...where, unlinkedAt: null },
  });
  if (Boolean(known) === linked) return original;
  if (linked && requirement.archivedAt) throw new ConflictException();
  const link = known
    ? await tx.testCaseRequirement.update({
        where: { id: known.id },
        data: {
          unlinkedAt: await databaseClock(tx),
          unlinkedById: actorId,
        },
      })
    : await tx.testCaseRequirement.create({
        data: { ...where, linkedById: actorId },
      });
  const saved = await tx.testCase.update({
    where: { id: original.id, revision: original.revision },
    data: { state: 'DRAFT', revision: { increment: 1 } },
    include: { steps: orderedSteps },
  });
  await auditChange(
    ctx,
    saved,
    linked ? 'requirement.linked' : 'requirement.unlinked',
    {
      requirementId,
      linkId: link.id,
      before: { state: original.state },
      after: { state: saved.state },
    },
  );
  return saved;
}

@Injectable()
export class CaseService {
  constructor(private readonly access: ProjectAuthorizationService) {}

  list(request: Request, projectId: string, query: CaseList) {
    return this.access.withProject(
      request,
      projectId,
      'case.read',
      'read',
      async (ctx) => {
        const { tx, project } = ctx;
        const { state, format, priority, moduleId, s } = query;
        const scope = pageScope([
          'cases',
          projectId,
          state,
          format,
          priority,
          moduleId,
          s,
        ]);
        const where: Prisma.TestCaseWhereInput = {
          projectId,
          state,
          format,
          moduleId,
          ...(priority ? { priority: toDatabasePriority[priority] } : {}),
          ...caseSearchFilter(project.code, s),
        };
        const cursor = decodeCursor(scope, query.cursor);
        if (
          cursor &&
          !(await tx.testCase.findFirst({
            where: { ...where, id: cursor },
            select: { id: true },
          }))
        ) {
          throw new UnprocessableEntityException();
        }
        const rows = await tx.testCase.findMany({
          where,
          orderBy: [{ serial: 'asc' }, { id: 'asc' }],
          take: query.limit + 1,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        });
        return requirementPage(rows, query.limit, scope, (row) =>
          summary(row, project.code),
        );
      },
    );
  }

  get(request: Request, projectId: string, id: string) {
    return this.access.withProject(
      request,
      projectId,
      'case.read',
      'read',
      async (ctx) => detail(await scopedCase(ctx, id), ctx.project.code),
    );
  }

  create(request: Request, projectId: string, input: CreateCase) {
    return this.access.withProject(
      request,
      projectId,
      'case.edit',
      'write',
      async (ctx) =>
        caseDetailInContext(ctx, await createCaseInContext(ctx, input)),
    );
  }

  update(request: Request, projectId: string, id: string, input: UpdateCase) {
    return this.access.withProjectResource(
      request,
      projectId,
      'case.edit',
      'write',
      (ctx) => scopedCase(ctx, id),
      async (ctx, original) => {
        const { tx, project } = ctx;
        assertEditable(original, input.expectedRevision);
        const {
          confirmedFormatChange,
          steps,
          priority,
          preconditions,
          testData,
        } = input;
        const fields = {
          title: input.title,
          description: input.description,
          format: input.format,
          classificationCode: input.classificationCode,
          complexity: input.complexity,
          moduleId: input.moduleId,
          responsibleId: input.responsibleId,
        };
        const format = fields.format ?? original.format;
        const switched = format !== original.format;
        if (switched && (!confirmedFormatChange || !steps))
          throw new UnprocessableEntityException();
        if (
          (fields.moduleId !== undefined &&
            fields.moduleId !== original.moduleId) ||
          (fields.responsibleId !== undefined &&
            fields.responsibleId !== original.responsibleId)
        ) {
          await checkAssociations(ctx, {
            moduleId:
              fields.moduleId === original.moduleId
                ? undefined
                : fields.moduleId,
            responsibleId:
              fields.responsibleId === original.responsibleId
                ? undefined
                : fields.responsibleId,
          });
        }
        if (
          fields.complexity !== undefined &&
          fields.complexity !== original.complexity
        )
          await checkComplexity(ctx, fields.complexity);
        const label =
          fields.classificationCode &&
          fields.classificationCode !== original.classificationCode
            ? await classificationLabel(ctx, fields.classificationCode)
            : original.classificationLabel;
        const changes = {
          ...fields,
          classificationLabel: label,
          ...(priority !== undefined
            ? { priority: toDatabasePriority[priority] }
            : {}),
          ...(preconditions !== undefined
            ? { preconditions: preconditions || null }
            : {}),
          ...(testData !== undefined ? { testData: testData || null } : {}),
        };
        const content = steps
          ? normalizeSteps(format, steps, switched ? [] : original.steps)
          : undefined;
        const updated: WithSteps = {
          ...original,
          ...Object.fromEntries(
            Object.entries(changes).filter(([, value]) => value !== undefined),
          ),
          steps:
            content?.map((step) => ({ ...step, testCaseId: id })) ??
            original.steps,
        };
        if (
          JSON.stringify(caseContent(original)) ===
          JSON.stringify(caseContent(updated))
        ) {
          const result =
            input.approve && original.state === 'DRAFT'
              ? await transitionCaseInContext(ctx, original, 'APPROVED')
              : original;
          return detail(result, project.code);
        }
        if (content) {
          await tx.testCaseStep.deleteMany({ where: { testCaseId: id } });
          if (content.length) {
            await tx.testCaseStep.createMany({
              data: content.map((step) => ({ ...step, testCaseId: id })),
            });
          }
        }
        const saved = await tx.testCase.update({
          where: { id, revision: original.revision },
          data: { ...changes, state: 'DRAFT', revision: { increment: 1 } },
          include: { steps: orderedSteps },
        });
        await auditChange(ctx, saved, switched ? 'format.changed' : 'updated', {
          before: snapshot(original, project.code),
          after: snapshot(saved, project.code),
        });
        const result = input.approve
          ? await transitionCaseInContext(ctx, saved, 'APPROVED')
          : saved;
        return detail(result, project.code);
      },
    );
  }

  transition(
    request: Request,
    projectId: string,
    id: string,
    revision: string,
    target: TestCase['state'],
  ) {
    return this.access.withProjectResource(
      request,
      projectId,
      'case.edit',
      'write',
      (ctx) => scopedCase(ctx, id),
      async (ctx, original) => {
        assertRevision(original.revision, revision);
        return caseDetailInContext(
          ctx,
          await transitionCaseInContext(ctx, original, target),
        );
      },
    );
  }

  history(
    request: Request,
    projectId: string,
    id: string,
    query: CasePageQuery,
  ) {
    return this.access.withProject(
      request,
      projectId,
      'case.read',
      'read',
      async (ctx) => {
        const { tx } = ctx;
        await scopedCase(ctx, id);
        const scope = pageScope(['case-history', projectId, id]);
        const cursor = decodeCursor(scope, query.cursor);
        const where = { testCaseId: id };
        if (
          cursor &&
          !(await tx.testCaseHistory.findFirst({
            where: { ...where, id: cursor },
            select: { id: true },
          }))
        ) {
          throw new UnprocessableEntityException();
        }
        const rows = await tx.testCaseHistory.findMany({
          where,
          orderBy: [{ revision: 'desc' }, { id: 'asc' }],
          take: query.limit + 1,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        });
        return requirementPage(
          rows,
          query.limit,
          scope,
          ({ id, revision, event, actorId, occurredAt, changes }) => ({
            id,
            revision: String(revision),
            event,
            actorId,
            occurredAt,
            changes,
          }),
        );
      },
    );
  }

  settings(request: Request, projectId: string) {
    return this.access.withProject(
      request,
      projectId,
      'case.read',
      'read',
      async ({ tx }) => {
        const [classifications, complexities] = await Promise.all([
          tx.caseClassification.findMany({
            where: { projectId },
            select: { code: true, label: true, active: true },
            orderBy: { label: 'asc' },
          }),
          tx.caseComplexity.findMany({
            where: { projectId },
            select: { value: true, active: true },
            orderBy: { value: 'asc' },
          }),
        ]);
        return { classifications, complexities };
      },
    );
  }

  classification(
    request: Request,
    projectId: string,
    code: string,
    data: { label: string; active: boolean },
  ) {
    return this.access.withProject(
      request,
      projectId,
      'case.settings.manage',
      'write',
      async (ctx) => {
        const { tx, actorId } = ctx;
        const where = { projectId_code: { projectId, code } };
        const before = await tx.caseClassification.findUnique({
          where,
          select: { label: true, active: true },
        });
        if (
          !before ||
          before.label !== data.label ||
          before.active !== data.active
        ) {
          await tx.caseClassification.upsert({
            where,
            create: { projectId, code, ...data },
            update: data,
          });
          await writeIdentityAudit(tx, {
            actorId,
            resourceKind: 'project',
            resourceId: projectId,
            action: 'project.case.classification.updated',
            metadata: {
              code,
              before,
              after: data,
              scope: projectAuditScope(),
            },
          });
        }
      },
    );
  }

  complexity(
    request: Request,
    projectId: string,
    value: number,
    active: boolean,
  ) {
    return this.access.withProject(
      request,
      projectId,
      'case.settings.manage',
      'write',
      async (ctx) => {
        const { tx, actorId } = ctx;
        if (value === 1 && !active) throw new UnprocessableEntityException();
        const where = { projectId_value: { projectId, value } };
        const before = await tx.caseComplexity.findUnique({
          where,
          select: { active: true },
        });
        if (!before || before.active !== active) {
          await tx.caseComplexity.upsert({
            where,
            create: { projectId, value, active },
            update: { active },
          });
          await writeIdentityAudit(tx, {
            actorId,
            resourceKind: 'project',
            resourceId: projectId,
            action: 'project.case.complexity.updated',
            metadata: {
              value,
              before,
              after: { active },
              scope: projectAuditScope(),
            },
          });
        }
      },
    );
  }

  responsibleOptions(request: Request, projectId: string, query: CaseSearch) {
    return this.access.withProject(
      request,
      projectId,
      'case.edit',
      'read',
      async ({ tx }) => {
        const scope = pageScope(['case-responsibles', projectId, query.s]);
        const rows = await tx.user.findMany({
          where: {
            ...queryById(decodeCursor(scope, query.cursor)),
            disabledAt: null,
            projectMemberUserRows: { some: { projectId, endedAt: null } },
            ...(query.s
              ? { displayName: { contains: query.s, mode: 'insensitive' } }
              : {}),
          },
          select: { id: true, displayName: true },
          orderBy: { id: 'asc' },
          take: query.limit + 1,
        });
        return requirementPage(
          rows,
          query.limit,
          scope,
          ({ id, displayName }) => ({ id, label: displayName }),
        );
      },
    );
  }

  requirements(
    request: Request,
    projectId: string,
    id: string,
    query: LinkList,
  ) {
    return this.access.withProject(
      request,
      projectId,
      'case.read',
      'read',
      async (ctx) => {
        await scopedCase(ctx, id);
        const scope = pageScope([
          'case-requirements',
          projectId,
          id,
          query.linkState,
        ]);
        const rows = await ctx.tx.testCaseRequirement.findMany({
          where: {
            projectId,
            testCaseId: id,
            ...queryById(decodeCursor(scope, query.cursor)),
            ...linkFilter(query.linkState),
          },
          include: {
            requirement: { select: { id: true, title: true, serial: true } },
          },
          orderBy: { id: 'asc' },
          take: query.limit + 1,
        });
        return requirementPage(
          rows,
          query.limit,
          scope,
          ({ id, linkedAt, unlinkedAt, requirement }) => ({
            id,
            linkedAt,
            unlinkedAt,
            requirementId: requirement.id,
            title: requirement.title,
            code: requirementCode(ctx.project.code, requirement.serial),
          }),
        );
      },
    );
  }

  byRequirement(
    request: Request,
    projectId: string,
    requirementId: string,
    query: LinkList,
  ) {
    return this.access.withProject(
      request,
      projectId,
      'case.read',
      'read',
      async ({ tx, project }) => {
        await scopedRequirement(tx, projectId, requirementId);
        const scope = pageScope([
          'requirement-cases',
          projectId,
          requirementId,
          query.linkState,
        ]);
        const rows = await tx.testCaseRequirement.findMany({
          where: {
            projectId,
            requirementId,
            ...queryById(decodeCursor(scope, query.cursor)),
            ...linkFilter(query.linkState),
          },
          include: {
            testCase: {
              select: { id: true, title: true, serial: true, state: true },
            },
          },
          orderBy: { id: 'asc' },
          take: query.limit + 1,
        });
        return requirementPage(
          rows,
          query.limit,
          scope,
          ({ id, linkedAt, unlinkedAt, testCase }) => ({
            id,
            linkedAt,
            unlinkedAt,
            caseId: testCase.id,
            title: testCase.title,
            state: testCase.state,
            code: codeFor(project.code, testCase.serial),
          }),
        );
      },
    );
  }

  link(
    request: Request,
    projectId: string,
    id: string,
    requirementId: string,
    input: { linked: boolean; expectedRevision: string },
  ) {
    return this.access.withProjectResource(
      request,
      projectId,
      'case.edit',
      'write',
      (ctx) => scopedCase(ctx, id),
      async (ctx, original) => {
        assertEditable(original, input.expectedRevision);
        return caseDetailInContext(
          ctx,
          await linkCaseRequirementInContext(
            ctx,
            original,
            requirementId,
            input.linked,
          ),
        );
      },
    );
  }
}

function linkFilter(
  state: LinkList['linkState'],
): Prisma.TestCaseRequirementWhereInput {
  if (state === 'ALL') return {};
  return { unlinkedAt: state === 'ENDED' ? { not: null } : null };
}

async function scopedRequirement(
  tx: Prisma.TransactionClient,
  projectId: string,
  id: string,
) {
  const row = await tx.requirement.findUnique({
    where: { projectId_id: { projectId, id } },
    select: { archivedAt: true },
  });
  if (!row) throw new NotFoundException();
  return row;
}
