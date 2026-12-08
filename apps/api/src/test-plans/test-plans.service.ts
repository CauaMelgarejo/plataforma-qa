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
import type {
  Prisma,
  TestPlan,
  TestPlanState,
  TestSuite,
} from '../database/generated/client.js';
import {
  assertRevision,
  decodeCursor,
  pageScope,
  requirementPage,
  toDatabasePriority,
  toPublicPriority,
} from '../requirements/requirements-query.js';
import {
  ProjectAuthorizationService,
  type ProjectContext,
} from '../projects/project-authorization.service.js';
import type { CreateCase } from '../cases/case-contract.js';
import {
  caseDetailInContext,
  caseSearchFilter,
  codeFor,
  createCaseInContext,
  linkCaseRequirementInContext,
  transitionCaseInContext,
} from '../cases/case.service.js';
import {
  openStates,
  readWorkspace,
} from '../test-executions/execution-read.js';
import {
  assertPlanTransition,
  assertSuitePlacement,
} from './test-plans-rules.js';

type Paging = { cursor?: string; limit: number; s?: string };
type Revision = { expectedRevision: string | number };
type PlanInput = { name: string; description?: string | null };
type LibraryQuery = Paging & {
  moduleId?: string;
  classification?: string;
  complexity?: number;
  priority?: keyof typeof toDatabasePriority;
  state?: 'DRAFT' | 'APPROVED' | 'ARCHIVED';
};
type PlanKey = { projectId: string; planId: string };
type SuiteCaseInput = Revision & {
  requestId: string;
  approve: boolean;
  requirementIds: string[];
  scenario: CreateCase;
};

const activeLinks = { endedAt: null, suite: { archivedAt: null } } as const;
const summarySelect = {
  id: true,
  name: true,
  description: true,
  state: true,
  revision: true,
  _count: { select: { suites: { where: { archivedAt: null } } } },
  cycles: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: 1,
    select: {
      id: true,
      _count: {
        select: { items: { where: { links: { some: activeLinks } } } },
      },
    },
  },
} as const satisfies Prisma.TestPlanSelect;

function summary(
  row: Prisma.TestPlanGetPayload<{ select: typeof summarySelect }>,
  associationCount: number,
) {
  const { cycles, _count, revision, ...plan } = row;
  const cycle = cycles[0];
  if (!cycle) throw new ConflictException();
  return {
    ...plan,
    revision: String(revision),
    cycleId: cycle.id,
    suiteCount: _count.suites,
    plannedCount: cycle._count.items,
    associationCount,
  };
}

const suiteSelection = {
  id: true,
  parentId: true,
  name: true,
  position: true,
  archivedAt: true,
  _count: { select: { links: { where: { endedAt: null } } } },
} as const satisfies Prisma.TestSuiteSelect;

const caseSelection = {
  id: true,
  serial: true,
  title: true,
  moduleId: true,
  classificationCode: true,
  classificationLabel: true,
  priority: true,
  complexity: true,
  state: true,
  _count: { select: { requirementLinks: { where: { unlinkedAt: null } } } },
} as const satisfies Prisma.TestCaseSelect;

function siblings(tree: readonly TestSuite[], parentId: string | null) {
  return tree.filter(
    (suite) => suite.parentId === parentId && !suite.archivedAt,
  );
}

async function tree(ctx: ProjectContext, planId: string) {
  return ctx.tx.testSuite.findMany({
    where: { projectId: ctx.project.id, planId },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
  });
}

async function audit(
  ctx: ProjectContext,
  planId: string,
  action: string,
  metadata: Prisma.InputJsonObject,
) {
  await writeIdentityAudit(ctx.tx, {
    actorId: ctx.actorId,
    resourceId: planId,
    resourceKind: 'testPlan',
    action,
    metadata: { projectId: ctx.project.id, ...metadata },
  });
}

async function resolvePlan(ctx: ProjectContext, id: string) {
  const plan = await ctx.tx.testPlan.findFirst({
    where: { projectId: ctx.project.id, id },
  });
  if (!plan) throw new NotFoundException();
  return plan;
}

async function resolveSuite(ctx: ProjectContext, key: PlanKey, id: string) {
  const suite = await ctx.tx.testSuite.findFirst({ where: { ...key, id } });
  if (!suite) throw new NotFoundException();
  return suite;
}

function assertSuiteActive(suite: TestSuite) {
  if (suite.archivedAt) throw new ConflictException();
}

function assertPlanEditable(
  plan: TestPlan,
  expectedRevision: Revision['expectedRevision'],
) {
  assertRevision(plan.revision, String(expectedRevision));
  if (plan.state === 'COMPLETED' || plan.state === 'ARCHIVED')
    throw new ConflictException();
}

function firstCycle(ctx: ProjectContext, key: PlanKey) {
  return ctx.tx.testPlanCycle.findFirstOrThrow({
    where: key,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true },
  });
}

const suiteCaseCreated = 'test-plan.suite.case.created';

async function readCases(
  ctx: ProjectContext,
  query: LibraryQuery,
  scopeKey?: PlanKey & { cycleId: string; suiteId?: string },
) {
  const { moduleId, classification, complexity, state, priority, s, limit } =
    query;
  const scope = pageScope([
    'test-plan-cases',
    ctx.project.id,
    scopeKey,
    moduleId,
    classification,
    complexity,
    state,
    priority,
    s,
  ]);
  const cursor = decodeCursor(scope, query.cursor);
  const where: Prisma.TestCaseWhereInput = {
    projectId: ctx.project.id,
    ...caseSearchFilter(ctx.project.code, s),
    moduleId,
    classificationCode: classification,
    complexity,
    state,
    ...(priority ? { priority: toDatabasePriority[priority] } : {}),
    ...(scopeKey
      ? {
          plannedItems: {
            some: {
              projectId: scopeKey.projectId,
              planId: scopeKey.planId,
              cycleId: scopeKey.cycleId,
              links: {
                some: scopeKey.suiteId
                  ? { suiteId: scopeKey.suiteId, endedAt: null }
                  : activeLinks,
              },
            },
          },
        }
      : {}),
  };
  if (
    cursor &&
    !(await ctx.tx.testCase.findFirst({
      where: { ...where, id: cursor },
      select: { id: true },
    }))
  ) {
    throw new UnprocessableEntityException();
  }
  const rows = await ctx.tx.testCase.findMany({
    where,
    select: caseSelection,
    orderBy: [{ serial: 'asc' }, { id: 'asc' }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
  return requirementPage(
    rows,
    limit,
    scope,
    ({ serial, _count, priority: storedPriority, ...rest }) => ({
      ...rest,
      code: codeFor(ctx.project.code, serial),
      requirementCount: _count.requirementLinks,
      priority: toPublicPriority[storedPriority],
    }),
  );
}

@Injectable()
export class TestPlansService {
  constructor(private readonly access: ProjectAuthorizationService) {}

  list(request: Request, projectId: string, query: Paging) {
    return this.access.withProject(
      request,
      projectId,
      'prj.read',
      'read',
      async ({ tx }) => {
        const scope = pageScope(['test-plans', projectId, query.s]);
        const cursor = decodeCursor(scope, query.cursor);
        const where: Prisma.TestPlanWhereInput = {
          projectId,
          ...(query.s
            ? { name: { contains: query.s, mode: 'insensitive' } }
            : {}),
        };
        if (
          cursor &&
          !(await tx.testPlan.findFirst({
            where: { ...where, id: cursor },
            select: { id: true },
          }))
        ) {
          throw new UnprocessableEntityException();
        }
        const rows = await tx.testPlan.findMany({
          where,
          select: summarySelect,
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          take: query.limit + 1,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        });
        const totals = await tx.testSuiteItem.groupBy({
          by: ['planId'],
          where: {
            projectId,
            planId: { in: rows.map(({ id }) => id) },
            ...activeLinks,
          },
          _count: { _all: true },
        });
        const counts = new Map(
          totals.map((row) => [row.planId, row._count._all]),
        );
        return {
          ...requirementPage(rows, query.limit, scope, (row) =>
            summary(row, counts.get(row.id) ?? 0),
          ),
          totalCount: await tx.testPlan.count({ where }),
        };
      },
    );
  }

  detail(request: Request, projectId: string, planId: string) {
    return this.access.withProject(
      request,
      projectId,
      'prj.read',
      'read',
      async ({ tx }) => {
        const plan = await tx.testPlan.findFirst({
          where: { projectId, id: planId },
          select: {
            ...summarySelect,
            suites: {
              orderBy: [{ position: 'asc' }, { id: 'asc' }],
              select: suiteSelection,
            },
          },
        });
        if (!plan) throw new NotFoundException();
        const { suites, ...row } = plan;
        const associationCount = suites.reduce(
          (total, suite) => total + (suite.archivedAt ? 0 : suite._count.links),
          0,
        );
        return {
          ...summary(row, associationCount),
          suites: suites.map(({ archivedAt, _count, ...suite }) => ({
            ...suite,
            archived: archivedAt !== null,
            plannedCount: _count.links,
          })),
        };
      },
    );
  }

  create(request: Request, projectId: string, input: PlanInput) {
    return this.access.withProject(
      request,
      projectId,
      'prj.update',
      'write',
      async (ctx) => {
        const plan = await ctx.tx.testPlan.create({
          data: { ...input, projectId, cycles: { create: {} } },
          select: summarySelect,
        });
        await audit(ctx, plan.id, 'test-plan.created', {
          name: plan.name,
          state: plan.state,
        });
        return summary(plan, 0);
      },
    );
  }

  private mutate(
    request: Request,
    projectId: string,
    planId: string,
    expected: Revision['expectedRevision'],
    action: string,
    change: (
      ctx: ProjectContext,
      key: PlanKey,
    ) => Promise<Prisma.InputJsonObject | undefined>,
  ) {
    return this.access.withProjectResource(
      request,
      projectId,
      'prj.update',
      'write',
      (ctx) => resolvePlan(ctx, planId),
      async (ctx, plan) => {
        assertPlanEditable(plan, expected);
        const metadata = await change(ctx, { projectId, planId });
        if (!metadata) return;
        await ctx.tx.testPlan.update({
          where: { id: planId },
          data: { revision: { increment: 1 } },
        });
        await audit(ctx, planId, action, metadata);
      },
    );
  }

  edit(
    request: Request,
    projectId: string,
    planId: string,
    input: Revision & PlanInput,
  ) {
    const { expectedRevision, ...data } = input;
    return this.mutate(
      request,
      projectId,
      planId,
      expectedRevision,
      'test-plan.updated',
      async (ctx) => {
        const before = await resolvePlan(ctx, planId);
        const after = await ctx.tx.testPlan.update({
          where: { id: planId },
          data,
        });
        return {
          before: { name: before.name, description: before.description },
          after: { name: after.name, description: after.description },
        };
      },
    );
  }

  transition(
    request: Request,
    projectId: string,
    planId: string,
    input: Revision & { state: TestPlanState; reason?: string },
  ) {
    return this.access.withProjectResource(
      request,
      projectId,
      'prj.update',
      'write',
      (ctx) => resolvePlan(ctx, planId),
      async (ctx, plan) => {
        assertRevision(plan.revision, String(input.expectedRevision));
        assertPlanTransition(plan.state, input.state, input.reason);
        if (input.state === 'COMPLETED' || input.state === 'ARCHIVED') {
          const open = await ctx.tx.testExecution.findFirst({
            where: {
              projectId,
              item: { planId },
              state: { in: [...openStates] },
            },
            select: { id: true },
          });
          if (open) throw new ConflictException();
        }
        if (input.state === 'COMPLETED' && !input.reason) {
          const { metrics } = await readWorkspace(ctx, planId);
          if (metrics.pending || metrics.blocked)
            throw new UnprocessableEntityException();
        }
        await ctx.tx.testPlan.update({
          where: { id: planId },
          data: {
            state: input.state,
            revision: { increment: 1 },
            ...(input.state === 'ARCHIVED'
              ? { archivedAt: await databaseClock(ctx.tx) }
              : {}),
          },
        });
        await audit(ctx, planId, 'test-plan.state.changed', {
          before: plan.state,
          after: input.state,
          reason: input.reason ?? null,
        });
      },
    );
  }

  createSuite(
    request: Request,
    projectId: string,
    planId: string,
    input: Revision & { name: string; parentId?: string | null },
  ) {
    return this.mutate(
      request,
      projectId,
      planId,
      input.expectedRevision,
      'test-plan.suite.created',
      async (ctx, key) => {
        const parentId = input.parentId ?? null;
        const nodes = await tree(ctx, planId);
        assertSuitePlacement(nodes, parentId);
        const last = siblings(nodes, parentId).at(-1);
        const suite = await ctx.tx.testSuite.create({
          data: {
            ...key,
            name: input.name,
            parentId,
            position: last ? last.position + 1 : 0,
          },
        });
        return {
          suiteId: suite.id,
          name: suite.name,
          parentId,
          position: suite.position,
        };
      },
    );
  }

  editSuite(
    request: Request,
    projectId: string,
    planId: string,
    suiteId: string,
    input: Revision & { name: string },
  ) {
    return this.mutate(
      request,
      projectId,
      planId,
      input.expectedRevision,
      'test-plan.suite.updated',
      async (ctx, key) => {
        const suite = await resolveSuite(ctx, key, suiteId);
        assertSuiteActive(suite);
        if (suite.name === input.name) return;
        await ctx.tx.testSuite.update({
          where: { id: suiteId },
          data: { name: input.name },
        });
        return { suiteId, before: suite.name, after: input.name };
      },
    );
  }

  moveSuite(
    request: Request,
    projectId: string,
    planId: string,
    suiteId: string,
    input: Revision & { parentId: string | null; position: number },
  ) {
    return this.mutate(
      request,
      projectId,
      planId,
      input.expectedRevision,
      'test-plan.suite.moved',
      async (ctx, key) => {
        const suite = await resolveSuite(ctx, key, suiteId);
        assertSuiteActive(suite);
        const nodes = await tree(ctx, planId);
        assertSuitePlacement(nodes, input.parentId, suiteId);
        const sameParent = suite.parentId === input.parentId;
        const from = siblings(nodes, suite.parentId).filter(
          ({ id }) => id !== suiteId,
        );
        const to = sameParent ? from : siblings(nodes, input.parentId);
        if (input.position > to.length) throw new ConflictException();
        to.splice(input.position, 0, suite);
        for (const group of sameParent
          ? [{ nodes: to, parentId: input.parentId }]
          : [
              { nodes: from, parentId: suite.parentId },
              { nodes: to, parentId: input.parentId },
            ]) {
          await Promise.all(
            group.nodes.map((node, position) => {
              if (
                node.parentId === group.parentId &&
                node.position === position
              )
                return;
              return ctx.tx.testSuite.update({
                where: { id: node.id },
                data: { parentId: group.parentId, position },
              });
            }),
          );
        }
        return {
          suiteId,
          before: { parentId: suite.parentId, position: suite.position },
          after: { parentId: input.parentId, position: input.position },
        };
      },
    );
  }

  archiveSuite(
    request: Request,
    projectId: string,
    planId: string,
    suiteId: string,
    input: Revision & { reason?: string },
  ) {
    return this.mutate(
      request,
      projectId,
      planId,
      input.expectedRevision,
      'test-plan.suite.archived',
      async (ctx, key) => {
        const suite = await resolveSuite(ctx, key, suiteId);
        assertSuiteActive(suite);
        const nodes = await tree(ctx, planId);
        const branch = new Set([suiteId]);
        for (let size = 0; size !== branch.size;) {
          size = branch.size;
          for (const node of nodes)
            if (node.parentId && branch.has(node.parentId)) branch.add(node.id);
        }
        const impacted = {
          projectId,
          item: {
            planId,
            links: { some: { endedAt: null, suiteId: { in: [...branch] } } },
          },
        };
        const open = await ctx.tx.testExecution.findFirst({
          where: { ...impacted, state: { in: [...openStates] } },
          select: { id: true },
        });
        if (open) throw new ConflictException();
        if (
          !input.reason &&
          (await ctx.tx.testExecution.findFirst({
            where: { ...impacted, state: 'FINISHED' },
            select: { id: true },
          }))
        )
          throw new UnprocessableEntityException();
        await ctx.tx.testSuite.updateMany({
          where: { ...key, id: { in: [...branch] }, archivedAt: null },
          data: { archivedAt: await databaseClock(ctx.tx) },
        });
        return { suiteId, branch: [...branch], reason: input.reason ?? null };
      },
    );
  }

  cases(
    request: Request,
    projectId: string,
    planId: string,
    query: LibraryQuery,
    suiteId?: string,
  ) {
    return this.access.withProject(
      request,
      projectId,
      'prj.read',
      'read',
      async (ctx) => {
        const key = { projectId, planId };
        await resolvePlan(ctx, planId);
        if (suiteId) await resolveSuite(ctx, key, suiteId);
        const cycle = await firstCycle(ctx, key);
        return readCases(ctx, query, { ...key, cycleId: cycle.id, suiteId });
      },
    );
  }

  library(request: Request, projectId: string, query: LibraryQuery) {
    return this.access.withProject(
      request,
      projectId,
      'prj.read',
      'read',
      (ctx) => readCases(ctx, query),
    );
  }

  createSuiteCase(
    request: Request,
    projectId: string,
    planId: string,
    suiteId: string,
    input: SuiteCaseInput,
  ) {
    return this.access.withProjectResource(
      request,
      projectId,
      'prj.update',
      'write',
      (ctx) => resolvePlan(ctx, planId),
      async (ctx, plan) => {
        if (!ctx.caps.includes('case.edit')) throw new ForbiddenException();
        const key = { projectId, planId };
        const suite = await resolveSuite(ctx, key, suiteId);
        const { tx, actorId } = ctx;
        const { requestId, approve, scenario, requirementIds } = input;
        const links = [...requirementIds].sort();
        const intentDigest = createHash('sha256')
          .update(JSON.stringify([suiteId, approve, links, scenario]))
          .digest('hex');
        const existing = await tx.testCase.findUnique({
          where: { projectId_id: { projectId, id: requestId } },
          include: { steps: { orderBy: { position: 'asc' } } },
        });
        if (existing) {
          const matchingRequest = await tx.auditLog.findFirst({
            where: {
              resourceId: planId,
              resourceKind: 'testPlan',
              action: suiteCaseCreated,
              actorId,
              AND: [
                { metadata: { path: ['caseId'], equals: requestId } },
                { metadata: { path: ['intentDigest'], equals: intentDigest } },
              ],
            },
            select: { id: true },
          });
          if (!matchingRequest) throw new ConflictException();
          return caseDetailInContext(ctx, existing);
        }
        assertPlanEditable(plan, input.expectedRevision);
        assertSuiteActive(suite);
        const cycle = await firstCycle(ctx, key);
        let scenarioRow = await createCaseInContext(ctx, scenario, requestId);
        for (const requirementId of links) {
          scenarioRow = await linkCaseRequirementInContext(
            ctx,
            scenarioRow,
            requirementId,
            true,
          );
        }
        if (approve)
          scenarioRow = await transitionCaseInContext(
            ctx,
            scenarioRow,
            'APPROVED',
          );
        const item = await tx.testPlanItem.create({
          data: { ...key, cycleId: cycle.id, caseId: scenarioRow.id },
          select: { id: true },
        });
        await tx.testSuiteItem.create({
          data: { ...key, suiteId, itemId: item.id },
        });
        await tx.testPlan.update({
          where: { id: planId },
          data: { revision: { increment: 1 } },
        });
        await audit(ctx, planId, suiteCaseCreated, {
          suiteId,
          cycleId: cycle.id,
          caseId: scenarioRow.id,
          itemId: item.id,
          intentDigest,
        });
        return caseDetailInContext(ctx, scenarioRow);
      },
    );
  }

  setCases(
    request: Request,
    projectId: string,
    planId: string,
    suiteId: string,
    input: Revision & { caseIds: string[]; linked: boolean; reason?: string },
  ) {
    return this.mutate(
      request,
      projectId,
      planId,
      input.expectedRevision,
      'test-plan.suite.cases.changed',
      async (ctx, key) => {
        assertSuiteActive(await resolveSuite(ctx, key, suiteId));
        const { caseIds, linked } = input;
        const cases = await ctx.tx.testCase.findMany({
          where: { projectId, id: { in: caseIds } },
          select: { id: true, state: true },
        });
        if (cases.length !== caseIds.length) throw new NotFoundException();
        if (linked && cases.some(({ state }) => state === 'ARCHIVED'))
          throw new ConflictException();
        const cycle = await firstCycle(ctx, key);
        if (linked) {
          await ctx.tx.testPlanItem.createMany({
            data: caseIds.map((caseId) => ({
              ...key,
              cycleId: cycle.id,
              caseId,
            })),
            skipDuplicates: true,
          });
        }
        const items = await ctx.tx.testPlanItem.findMany({
          where: { ...key, cycleId: cycle.id, caseId: { in: caseIds } },
          select: {
            id: true,
            caseId: true,
            links: { where: { suiteId }, select: { endedAt: true } },
          },
        });
        const changed = items.filter(({ links }) =>
          linked
            ? !links.length || links[0]?.endedAt !== null
            : links[0]?.endedAt === null,
        );
        if (!changed.length) return;
        const now = await databaseClock(ctx.tx);
        if (linked) {
          await Promise.all(
            changed.map((item) =>
              ctx.tx.testSuiteItem.upsert({
                where: { suiteId_itemId: { suiteId, itemId: item.id } },
                create: { ...key, suiteId, itemId: item.id, linkedAt: now },
                update: { linkedAt: now, endedAt: null },
              }),
            ),
          );
        } else {
          const where = {
            projectId,
            itemId: { in: changed.map(({ id }) => id) },
          };
          if (
            await ctx.tx.testExecution.findFirst({
              where: { ...where, state: { in: [...openStates] } },
              select: { id: true },
            })
          )
            throw new ConflictException();
          if (
            !input.reason &&
            (await ctx.tx.testExecution.findFirst({
              where: { ...where, state: 'FINISHED' },
              select: { id: true },
            }))
          )
            throw new UnprocessableEntityException();
          await ctx.tx.testSuiteItem.updateMany({
            where: {
              ...key,
              suiteId,
              itemId: { in: changed.map(({ id }) => id) },
            },
            data: { endedAt: now },
          });
        }
        return {
          suiteId,
          cycleId: cycle.id,
          caseIds: changed.map(({ caseId }) => caseId),
          linked,
          ...(linked ? {} : { reason: input.reason ?? null }),
        };
      },
    );
  }

  history(request: Request, projectId: string, planId: string, query: Paging) {
    return this.access.withProject(
      request,
      projectId,
      'prj.read',
      'read',
      async (ctx) => {
        await resolvePlan(ctx, planId);
        const scope = pageScope(['test-plan-history', projectId, planId]);
        const cursor = decodeCursor(scope, query.cursor);
        const where = { resourceId: planId, resourceKind: 'testPlan' };
        if (
          cursor &&
          !(await ctx.tx.auditLog.findFirst({
            where: { ...where, id: cursor },
            select: { id: true },
          }))
        ) {
          throw new UnprocessableEntityException();
        }
        const entries = await ctx.tx.auditLog.findMany({
          where,
          select: {
            id: true,
            action: true,
            occurredAt: true,
            actor: { select: { displayName: true } },
            metadata: true,
          },
          orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
          take: query.limit + 1,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        });
        return requirementPage(
          entries,
          query.limit,
          scope,
          ({ actor, ...entry }) => ({
            ...entry,
            actor: actor?.displayName ?? null,
          }),
        );
      },
    );
  }
}
