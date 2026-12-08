import {
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { databaseClock } from '../auth/identity-audit.js';
import { codeFor } from '../cases/case.service.js';
import type { ExecutionResult, Prisma } from '../database/generated/client.js';
import type { ProjectContext } from '../projects/project-authorization.service.js';
import {
  decodeCursor,
  pageScope,
  requirementPage,
  toPublicPriority,
} from '../requirements/requirements-query.js';
import { executionSnapshot, type HistoryQuery } from './execution-contract.js';
import {
  deadline,
  elapsedMilliseconds,
  percentage,
  validatedPercentage,
} from './execution-rules.js';

export const openStates = ['RUNNING', 'PAUSED'] as const;
export const executionRelations = {
  actor: { select: { displayName: true } },
  assignee: { select: { displayName: true } },
  item: { select: { planId: true, cycleId: true } },
  intervals: { select: { startedAt: true, endedAt: true } },
} as const satisfies Prisma.TestExecutionInclude;
type ReadRow = Prisma.TestExecutionGetPayload<{
  include: typeof executionRelations;
}>;

function timer(row: ReadRow, now: Date) {
  const idleDeadline =
    row.state === 'RUNNING'
      ? deadline(row.lastActivityAt, row.idleMinutes)
      : null;
  const expired = idleDeadline !== null && idleDeadline <= now;
  return {
    state: expired ? ('PAUSED' as const) : row.state,
    elapsedMs:
      elapsedMilliseconds(row.intervals, now, idleDeadline) +
      row.adjustmentSeconds * 1000,
    startedRunningAt:
      row.state === 'RUNNING' && !expired
        ? (row.intervals
            .find(({ endedAt }) => !endedAt)
            ?.startedAt.toISOString() ?? null)
        : null,
    idleDeadline: idleDeadline?.toISOString() ?? null,
  };
}

function summary(row: ReadRow, now: Date) {
  const snapshot = executionSnapshot.parse(row.snapshot);
  const { state, elapsedMs } = timer(row, now);
  return {
    id: row.id,
    caseId: row.caseId,
    itemId: row.itemId,
    planId: row.item?.planId ?? null,
    cycleId: row.item?.cycleId ?? null,
    suiteId: row.suiteId,
    state,
    calculatedResult: row.calculatedResult,
    finalResult: row.finalResult,
    actorId: row.actorId,
    actor: row.actor.displayName,
    assigneeId: row.assigneeId,
    assignee: row.assignee.displayName,
    startedAt: row.startedAt.toISOString(),
    finishedAt: row.finishedAt?.toISOString() ?? null,
    elapsedMs,
    code: snapshot.code,
    title: snapshot.title,
  };
}

export async function readExecution(
  ctx: ProjectContext,
  id: string,
  now?: Date,
) {
  const row = await ctx.tx.testExecution.findFirst({
    where: { id, projectId: ctx.project.id },
    include: {
      ...executionRelations,
      steps: true,
      events: { orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }], take: 50 },
    },
  });
  if (!row) throw new NotFoundException();
  const serverNow = now ?? (await databaseClock(ctx.tx));
  const snapshot = executionSnapshot.parse(row.snapshot);
  const results = new Map(row.steps.map((step) => [step.stepId, step]));
  const clock = timer(row, serverNow);
  return {
    ...summary(row, serverNow),
    revision: row.revision,
    notes: row.notes,
    idleMinutes: row.idleMinutes,
    serverNow: serverNow.toISOString(),
    startedRunningAt: clock.startedRunningAt,
    idleDeadline: clock.idleDeadline,
    snapshot,
    steps: snapshot.steps.map((step) => {
      const recorded = results.get(step.id);
      return {
        ...step,
        result: recorded?.result ?? ('PENDING' as const),
        actual: recorded?.actual ?? '',
        notes: recorded?.notes ?? '',
      };
    }),
    history: row.events.map(({ action, occurredAt, actorId, metadata }) => ({
      action,
      occurredAt: occurredAt.toISOString(),
      actorId,
      metadata,
    })),
  };
}

export async function readAttempts(ctx: ProjectContext, query: HistoryQuery) {
  const projectId = ctx.project.id;
  await ensureSuiteScope(ctx, query.planId, query.suiteId);
  const scope = pageScope([
    'execution-attempts',
    projectId,
    query.planId,
    query.suiteId,
    query.itemId,
    query.caseId,
  ]);
  const cursor = decodeCursor(scope, query.cursor);
  const where: Prisma.TestExecutionWhereInput = {
    projectId,
    itemId: query.itemId,
    caseId: query.caseId,
    item: query.planId
      ? {
          planId: query.planId,
          ...(query.suiteId
            ? {
                links: { some: { ...activeSuiteLink, suiteId: query.suiteId } },
              }
            : {}),
        }
      : undefined,
  };
  if (
    cursor &&
    !(await ctx.tx.testExecution.findFirst({
      where: { ...where, id: cursor },
      select: { id: true },
    }))
  )
    throw new UnprocessableEntityException();
  const rows = await ctx.tx.testExecution.findMany({
    where,
    include: executionRelations,
    orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: query.limit + 1,
  });
  const now = await databaseClock(ctx.tx);
  return requirementPage(rows, query.limit, scope, (row) => summary(row, now));
}

const listCase = {
  id: true,
  serial: true,
  title: true,
  priority: true,
  state: true,
  responsibleId: true,
  responsible: { select: { displayName: true } },
  requirementLinks: {
    where: { unlinkedAt: null, requirement: { archivedAt: null } },
    select: { requirementId: true },
  },
} as const satisfies Prisma.TestCaseSelect;
type ListCase = Prisma.TestCaseGetPayload<{ select: typeof listCase }>;

const listAttempt = {
  id: true,
  itemId: true,
  caseId: true,
  state: true,
  finalResult: true,
  adjustmentSeconds: true,
  assigneeId: true,
  assignee: { select: { displayName: true } },
  idleMinutes: true,
  lastActivityAt: true,
} as const satisfies Prisma.TestExecutionSelect;
type ListAttempt = Prisma.TestExecutionGetPayload<{
  select: typeof listAttempt;
}>;
export const activeSuiteLink = {
  endedAt: null,
  suite: { archivedAt: null },
} as const;

function queueRow(
  projectCode: string,
  testCase: ListCase,
  now: Date,
  attempts: readonly ListAttempt[],
  itemId: string | null,
  suiteId: string | null,
) {
  const active = attempts.find(
    (attempt) => attempt.state === 'RUNNING' || attempt.state === 'PAUSED',
  );
  const latest = attempts.find((attempt) => attempt.state === 'FINISHED');
  const owner = active ?? latest;
  const idleAt = active && deadline(active.lastActivityAt, active.idleMinutes);
  return {
    caseId: testCase.id,
    itemId,
    suiteId,
    code: codeFor(projectCode, testCase.serial),
    title: testCase.title,
    priority: toPublicPriority[testCase.priority],
    state: testCase.state,
    assigneeId: owner?.assigneeId ?? testCase.responsibleId,
    assignee:
      owner?.assignee.displayName ?? testCase.responsible?.displayName ?? null,
    result: latest?.finalResult ?? ('PENDING' as const),
    latestResultId: latest?.id,
    latestAdjustmentSeconds: latest?.adjustmentSeconds ?? 0,
    activeId: active?.id ?? null,
    activeState:
      idleAt && idleAt <= now ? ('PAUSED' as const) : (active?.state ?? null),
    historyCount: attempts.length,
  };
}

async function queueWithLatestTimes(
  ctx: ProjectContext,
  rows: ReturnType<typeof queueRow>[],
  now: Date,
) {
  const ids = rows.flatMap(({ latestResultId }) =>
    latestResultId ? [latestResultId] : [],
  );
  const byAttempt = new Map<
    string,
    { startedAt: Date; endedAt: Date | null }[]
  >();
  if (ids.length) {
    const intervals = await ctx.tx.testExecutionInterval.findMany({
      where: { executionId: { in: ids } },
      select: { executionId: true, startedAt: true, endedAt: true },
    });
    for (const { executionId, startedAt, endedAt } of intervals) {
      const values = byAttempt.get(executionId) ?? [];
      values.push({ startedAt, endedAt });
      byAttempt.set(executionId, values);
    }
  }
  return rows.map(({ latestResultId, latestAdjustmentSeconds, ...row }) => ({
    ...row,
    latestElapsedMs: latestResultId
      ? elapsedMilliseconds(byAttempt.get(latestResultId) ?? [], now, null) +
        latestAdjustmentSeconds * 1_000
      : null,
  }));
}

async function ensureSuiteScope(
  ctx: ProjectContext,
  planId?: string,
  suiteId?: string,
) {
  if (
    suiteId &&
    !(await ctx.tx.testSuite.findFirst({
      where: { projectId: ctx.project.id, planId, id: suiteId },
      select: { id: true },
    }))
  )
    throw new NotFoundException();
}

function emptyMetrics() {
  return {
    planned: 0,
    approved: 0,
    failed: 0,
    blocked: 0,
    pending: 0,
    inProgress: 0,
    conclusiveCoverage: null as number | null,
    approvalRate: null as number | null,
    failureRate: null as number | null,
    blockedRate: null as number | null,
    validatedCoverage: null as number | null,
  };
}

const resultCounter = {
  APPROVED: 'approved',
  FAILED: 'failed',
  BLOCKED: 'blocked',
  PENDING: 'pending',
} as const satisfies Record<ExecutionResult, string>;

function countResult(
  metrics: ReturnType<typeof emptyMetrics>,
  row: ReturnType<typeof queueRow>,
) {
  metrics.planned++;
  metrics[resultCounter[row.result]]++;
  if (row.activeId) metrics.inProgress++;
}

function finalizeMetrics(
  metrics: ReturnType<typeof emptyMetrics>,
  validatedCoverage: number | null,
) {
  const conclusive = metrics.approved + metrics.failed;
  return {
    ...metrics,
    conclusiveCoverage: percentage(conclusive, metrics.planned),
    approvalRate: percentage(metrics.approved, conclusive),
    failureRate: percentage(metrics.failed, conclusive),
    blockedRate: percentage(metrics.blocked, metrics.planned),
    validatedCoverage,
  };
}

export async function readWorkspace(
  ctx: ProjectContext,
  planId?: string,
  suiteId?: string,
) {
  const { id: projectId, code } = ctx.project;
  const now = await databaseClock(ctx.tx);
  const metrics = emptyMetrics();
  if (!planId) {
    const cases = await ctx.tx.testCase.findMany({
      where: { projectId, state: 'APPROVED' },
      select: listCase,
      orderBy: [{ serial: 'asc' }, { id: 'asc' }],
    });
    const attempts = await ctx.tx.testExecution.findMany({
      where: {
        projectId,
        itemId: null,
        caseId: { in: cases.map(({ id }) => id) },
      },
      select: listAttempt,
      orderBy: [
        { finishedAt: { sort: 'desc', nulls: 'first' } },
        { startedAt: 'desc' },
        { id: 'desc' },
      ],
    });
    const byCase = new Map<string, ListAttempt[]>();
    for (const attempt of attempts) {
      const records = byCase.get(attempt.caseId) ?? [];
      records.push(attempt);
      byCase.set(attempt.caseId, records);
    }
    return {
      items: await queueWithLatestTimes(
        ctx,
        cases.map((testCase) =>
          queueRow(
            code,
            testCase,
            now,
            byCase.get(testCase.id) ?? [],
            null,
            null,
          ),
        ),
        now,
      ),
      metrics,
      suiteMetrics: null,
    };
  }
  const key = { projectId, planId };
  const cycle = await ctx.tx.testPlanCycle.findFirst({
    where: key,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true },
  });
  if (!cycle) throw new NotFoundException();
  await ensureSuiteScope(ctx, planId, suiteId);
  const plans = await ctx.tx.testPlanItem.findMany({
    where: { ...key, cycleId: cycle.id, links: { some: activeSuiteLink } },
    select: {
      id: true,
      testCase: { select: listCase },
      links: {
        where: activeSuiteLink,
        select: { suiteId: true },
        orderBy: { suiteId: 'asc' },
      },
      executions: {
        select: listAttempt,
        orderBy: [
          { finishedAt: { sort: 'desc', nulls: 'first' } },
          { startedAt: 'desc' },
          { id: 'desc' },
        ],
      },
    },
    orderBy: [{ testCase: { serial: 'asc' } }, { id: 'asc' }],
  });
  const items: ReturnType<typeof queueRow>[] = [];
  const suiteMetrics = suiteId ? emptyMetrics() : null;
  const eligible = new Map<string, ExecutionResult[]>();
  for (const item of plans) {
    const origin = suiteId
      ? item.links.find((link) => link.suiteId === suiteId)
      : item.links[0];
    const row = queueRow(
      code,
      item.testCase,
      now,
      item.executions,
      item.id,
      origin?.suiteId ?? null,
    );
    if (origin) {
      items.push(row);
      if (suiteMetrics) countResult(suiteMetrics, row);
    }
    countResult(metrics, row);
    if (item.testCase.state !== 'APPROVED') continue;
    for (const { requirementId } of item.testCase.requirementLinks) {
      const results = eligible.get(requirementId) ?? [];
      results.push(row.result);
      eligible.set(requirementId, results);
    }
  }
  const requirements = await ctx.tx.requirement.findMany({
    where: { projectId, archivedAt: null },
    select: { id: true },
  });
  const coverage = validatedPercentage(
    requirements.map(({ id }) => id),
    eligible,
  );
  return {
    items: await queueWithLatestTimes(ctx, items, now),
    metrics: finalizeMetrics(metrics, coverage),
    suiteMetrics: suiteMetrics ? finalizeMetrics(suiteMetrics, coverage) : null,
  };
}
