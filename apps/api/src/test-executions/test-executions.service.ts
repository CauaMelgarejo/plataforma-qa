import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Request } from 'express';
import { databaseClock, writeIdentityAudit } from '../auth/identity-audit.js';
import { codeFor } from '../cases/case.service.js';
import type { Prisma, TestExecution } from '../database/generated/client.js';
import {
  ProjectAuthorizationService,
  type ProjectContext,
} from '../projects/project-authorization.service.js';
import {
  requirementCode,
  toPublicPriority,
} from '../requirements/requirements-query.js';
import {
  type ExecutionChange,
  type ExecutionSnapshot,
  type HistoryQuery,
  type StartExecution,
} from './execution-contract.js';
import {
  activeSuiteLink,
  openStates,
  readAttempts,
  readExecution,
  readWorkspace,
} from './execution-read.js';
import {
  calculateOutcome,
  checkFinish,
  deadline,
  elapsedMilliseconds,
} from './execution-rules.js';

async function journal(
  ctx: ProjectContext,
  id: string,
  action: string,
  now: Date,
  metadata: Prisma.InputJsonObject = {},
  actorId = ctx.actorId,
) {
  await ctx.tx.testExecutionEvent.create({
    data: { executionId: id, action, occurredAt: now, metadata, actorId },
  });
  await writeIdentityAudit(ctx.tx, {
    actorId,
    action: 'test-execution.' + action,
    resourceKind: 'testExecution',
    resourceId: id,
    metadata: { projectId: ctx.project.id },
  });
}

async function closeInterval(
  tx: Prisma.TransactionClient,
  id: string,
  at: Date,
) {
  await tx.testExecutionInterval.updateMany({
    where: { executionId: id, endedAt: null },
    data: { endedAt: at },
  });
}

async function settleIdle(
  ctx: ProjectContext,
  current: TestExecution,
  now: Date,
): Promise<TestExecution> {
  if (current.state !== 'RUNNING') return current;
  const expires = deadline(current.lastActivityAt, current.idleMinutes);
  if (!expires || expires > now) return current;
  await closeInterval(ctx.tx, current.id, expires);
  const updated = await ctx.tx.testExecution.update({
    where: { id: current.id },
    data: { state: 'PAUSED' },
  });
  await journal(
    { ...ctx, project: { ...ctx.project, id: current.projectId } },
    current.id,
    'idle-paused',
    expires,
    {},
    current.assigneeId,
  );
  return updated;
}

async function ensureClockFree(ctx: ProjectContext, now: Date) {
  const interval = await ctx.tx.testExecutionInterval.findFirst({
    where: { actorId: ctx.actorId, endedAt: null },
    include: { execution: true },
  });
  if (
    interval &&
    (await settleIdle(ctx, interval.execution, now)).state === 'RUNNING'
  )
    throw new ConflictException();
}

async function requireRunnablePlan(ctx: ProjectContext, itemId: string) {
  const item = await ctx.tx.testPlanItem.findFirst({
    where: { id: itemId, projectId: ctx.project.id },
    include: {
      cycle: { include: { plan: { select: { name: true, state: true } } } },
      links: {
        where: activeSuiteLink,
        include: { suite: { select: { name: true } } },
        orderBy: { suiteId: 'asc' },
      },
    },
  });
  if (!item) throw new NotFoundException();
  if (item.cycle.plan.state !== 'IN_PROGRESS' || !item.links.length)
    throw new ConflictException();
  return item;
}

async function buildSnapshot(ctx: ProjectContext, input: StartExecution) {
  const source = await ctx.tx.testCase.findFirst({
    where: { projectId: ctx.project.id, id: input.caseId },
    include: {
      steps: { orderBy: { position: 'asc' } },
      requirementLinks: {
        where: { unlinkedAt: null },
        orderBy: { requirementId: 'asc' },
        select: {
          requirement: { select: { id: true, serial: true, title: true } },
        },
      },
    },
  });
  if (!source) throw new NotFoundException();
  if (source.state !== 'APPROVED') throw new ConflictException();
  const item = input.itemId && (await requireRunnablePlan(ctx, input.itemId));
  if (item && item.caseId !== source.id) throw new NotFoundException();
  const origin =
    item &&
    (input.suiteId
      ? item.links.find((link) => link.suiteId === input.suiteId)
      : item.links[0]);
  if (input.suiteId && !origin) throw new NotFoundException();
  const snapshot: ExecutionSnapshot = {
    caseId: source.id,
    revision: source.revision,
    code: codeFor(ctx.project.code, source.serial),
    title: source.title,
    description: source.description,
    preconditions: source.preconditions,
    testData: source.testData,
    format: source.format,
    classification: source.classificationLabel,
    priority: toPublicPriority[source.priority],
    complexity: source.complexity,
    project: ctx.project.name,
    plan: item ? item.cycle.plan.name : null,
    suite: origin ? origin.suite.name : null,
    requirements: source.requirementLinks.map(({ requirement }) => ({
      id: requirement.id,
      code: requirementCode(ctx.project.code, requirement.serial),
      title: requirement.title,
    })),
    steps: source.steps.map(
      ({ id, position, action, expected, keyword, text }) => ({
        id,
        position,
        action,
        expected,
        keyword,
        text,
      }),
    ),
  };
  return { snapshot, suiteId: origin ? origin.suiteId : null };
}

async function applyText(
  ctx: ProjectContext,
  current: TestExecution,
  input: Extract<ExecutionChange, { action: 'save' | 'correct' }>,
) {
  const changes: Prisma.InputJsonObject = {};
  if (input.step) {
    const { id, ...next } = input.step;
    const found = await ctx.tx.testExecutionStep.findUnique({
      where: { executionId_stepId: { executionId: current.id, stepId: id } },
    });
    if (!found) throw new NotFoundException();
    const before = {
      result: found.result,
      actual: found.actual,
      notes: found.notes,
    };
    if (
      before.result !== next.result ||
      before.actual !== next.actual ||
      before.notes !== next.notes
    ) {
      await ctx.tx.testExecutionStep.update({
        where: { executionId_stepId: { executionId: current.id, stepId: id } },
        data: next,
      });
      Object.assign(changes, { stepId: id, before, after: next });
    }
  }
  if (input.notes !== undefined && input.notes !== current.notes) {
    Object.assign(changes, {
      notesBefore: current.notes,
      notesAfter: input.notes,
    });
  }
  if (
    input.action === 'save' &&
    input.idleMinutes !== undefined &&
    input.idleMinutes !== current.idleMinutes
  ) {
    Object.assign(changes, {
      idleMinutesBefore: current.idleMinutes,
      idleMinutesAfter: input.idleMinutes,
    });
  }
  const steps = await ctx.tx.testExecutionStep.findMany({
    where: { executionId: current.id },
    select: { result: true },
  });
  return {
    changes,
    calculatedResult: calculateOutcome(steps.map(({ result }) => result)),
  };
}

@Injectable()
export class TestExecutionsService {
  constructor(private readonly access: ProjectAuthorizationService) {}

  workspace(
    request: Request,
    projectId: string,
    query: { planId?: string; suiteId?: string },
  ) {
    return this.access.withProject(
      request,
      projectId,
      'case.read',
      'read',
      (ctx) => readWorkspace(ctx, query.planId, query.suiteId),
    );
  }

  list(request: Request, projectId: string, query: HistoryQuery) {
    return this.access.withProject(
      request,
      projectId,
      'case.read',
      'read',
      (ctx) => readAttempts(ctx, query),
    );
  }

  detail(request: Request, projectId: string, id: string) {
    return this.access.withProject(
      request,
      projectId,
      'case.read',
      'read',
      (ctx) => readExecution(ctx, id),
    );
  }

  active(request: Request) {
    return this.access.withGlobal(
      request,
      false,
      async ({ tx, actorId, authorization }) => {
        const now = await databaseClock(tx);
        const interval = await tx.testExecutionInterval.findFirst({
          where: { actorId, endedAt: null },
          include: {
            execution: {
              include: {
                item: true,
                intervals: true,
                testCase: {
                  select: { project: { select: { archivedAt: true } } },
                },
              },
            },
          },
        });
        if (
          !interval ||
          authorization.role !== 'QA' ||
          interval.execution.testCase.project.archivedAt
        )
          return null;
        const expires = deadline(
          interval.execution.lastActivityAt,
          interval.execution.idleMinutes,
        );
        if (expires && expires <= now) return null;
        return {
          id: interval.executionId,
          projectId: interval.execution.projectId,
          planId: interval.execution.item?.planId ?? null,
          suiteId: interval.execution.suiteId,
          elapsedMs:
            elapsedMilliseconds(interval.execution.intervals, now, expires) +
            interval.execution.adjustmentSeconds * 1000,
          serverNow: now.toISOString(),
          idleDeadline: expires?.toISOString() ?? null,
        };
      },
    );
  }

  start(request: Request, projectId: string, input: StartExecution) {
    return this.access.withProject(
      request,
      projectId,
      'case.edit',
      'write',
      async (ctx) => {
        const existing = await ctx.tx.testExecution.findUnique({
          where: {
            actorId_requestId: {
              actorId: ctx.actorId,
              requestId: input.requestId,
            },
          },
        });
        if (existing) {
          if (
            existing.projectId !== projectId ||
            existing.caseId !== input.caseId ||
            existing.itemId !== (input.itemId ?? null) ||
            (input.suiteId && existing.suiteId !== input.suiteId)
          )
            throw new ConflictException();
          return readExecution(ctx, existing.id);
        }
        const now = await databaseClock(ctx.tx);
        await ensureClockFree(ctx, now);
        const open = await ctx.tx.testExecution.findFirst({
          where: {
            projectId,
            state: { in: [...openStates] },
            ...(input.itemId
              ? { itemId: input.itemId }
              : {
                  itemId: null,
                  caseId: input.caseId,
                  assigneeId: ctx.actorId,
                }),
          },
          select: { id: true },
        });
        if (open) throw new ConflictException();
        const { snapshot, suiteId } = await buildSnapshot(ctx, input);
        const execution = await ctx.tx.testExecution.create({
          data: {
            projectId,
            caseId: input.caseId,
            itemId: input.itemId,
            suiteId,
            requestId: input.requestId,
            actorId: ctx.actorId,
            assigneeId: ctx.actorId,
            startedAt: now,
            lastActivityAt: now,
            snapshot,
            steps: { create: snapshot.steps.map(({ id }) => ({ stepId: id })) },
            intervals: { create: { actorId: ctx.actorId, startedAt: now } },
          },
        });
        await journal(ctx, execution.id, 'started', now);
        return readExecution(ctx, execution.id, now);
      },
    );
  }

  change(
    request: Request,
    projectId: string,
    id: string,
    input: ExecutionChange,
  ) {
    return this.access.withProjectResource(
      request,
      projectId,
      'case.edit',
      'write',
      async (ctx) => {
        const row = await ctx.tx.testExecution.findFirst({
          where: { id, projectId },
        });
        if (!row) throw new NotFoundException();
        return row;
      },
      async (ctx, row) => {
        if (row.revision !== input.revision) throw new ConflictException();
        if (
          row.assigneeId !== ctx.actorId &&
          input.action !== 'transfer' &&
          input.action !== 'cancel'
        )
          throw new ForbiddenException();
        const now = await databaseClock(ctx.tx);
        const current = await settleIdle(ctx, row, now);
        const open = current.state === 'RUNNING' || current.state === 'PAUSED';
        const allowed =
          input.action === 'correct'
            ? current.state === 'FINISHED'
            : input.action === 'adjust-time'
              ? current.state === 'PAUSED' || current.state === 'FINISHED'
              : open;
        if (!allowed) throw new ConflictException();
        const data: Prisma.TestExecutionUncheckedUpdateInput = {
          revision: { increment: 1 },
        };
        let metadata: Prisma.InputJsonObject = {};
        switch (input.action) {
          case 'heartbeat':
            if (current.state === 'RUNNING') {
              await ctx.tx.testExecution.update({
                where: { id },
                data: { lastActivityAt: now },
              });
            }
            return readExecution(ctx, id, now);
          case 'save':
          case 'correct': {
            const result = await applyText(ctx, current, input);
            metadata = result.changes;
            data.calculatedResult = result.calculatedResult;
            data.notes = input.notes;
            if (input.action === 'save') {
              data.idleMinutes = input.idleMinutes;
              if (current.state === 'RUNNING') data.lastActivityAt = now;
            } else {
              const finalResult =
                input.result ??
                (input.step ? result.calculatedResult : current.finalResult);
              data.finalResult = finalResult;
              metadata = {
                ...metadata,
                reason: input.reason,
                originalFinalResult: current.finalResult,
                finalResult,
              };
            }
            break;
          }
          case 'pause':
            if (current.state === 'PAUSED') return readExecution(ctx, id, now);
            await closeInterval(ctx.tx, id, now);
            data.state = 'PAUSED';
            break;
          case 'adjust-time': {
            const intervals = await ctx.tx.testExecutionInterval.findMany({
              where: { executionId: id },
              select: { startedAt: true, endedAt: true },
            });
            const recordedMs = elapsedMilliseconds(intervals, now, null);
            const adjustment = current.adjustmentSeconds + input.deltaSeconds;
            const elapsedAfterMs = recordedMs + adjustment * 1000;
            if (elapsedAfterMs < 0 || Math.abs(adjustment) > 2_147_483_647)
              throw new UnprocessableEntityException();
            data.adjustmentSeconds = adjustment;
            metadata = {
              deltaSeconds: input.deltaSeconds,
              elapsedBeforeMs: recordedMs + current.adjustmentSeconds * 1000,
              elapsedAfterMs,
              reason: input.reason,
            };
            break;
          }
          case 'resume':
            if (current.state !== 'PAUSED') throw new ConflictException();
            if (current.itemId) await requireRunnablePlan(ctx, current.itemId);
            await ensureClockFree(ctx, now);
            await ctx.tx.testExecutionInterval.create({
              data: { executionId: id, actorId: ctx.actorId, startedAt: now },
            });
            data.state = 'RUNNING';
            data.lastActivityAt = now;
            break;
          case 'cancel':
            await closeInterval(ctx.tx, id, now);
            data.state = 'CANCELED';
            data.finishedAt = now;
            metadata = { reason: input.reason };
            break;
          case 'transfer': {
            const assignee = await ctx.tx.user.findFirst({
              where: {
                id: input.assigneeId,
                functionalRole: 'QA',
                disabledAt: null,
              },
              select: { id: true },
            });
            if (!assignee || assignee.id === current.assigneeId)
              throw new UnprocessableEntityException();
            await closeInterval(ctx.tx, id, now);
            data.assigneeId = assignee.id;
            data.state = 'PAUSED';
            metadata = {
              from: current.assigneeId,
              to: assignee.id,
              reason: input.reason ?? null,
            };
            break;
          }
          case 'finish': {
            const steps = await ctx.tx.testExecutionStep.findMany({
              where: { executionId: id },
              select: { result: true },
            });
            const results = steps.map(({ result }) => result);
            const calculated = calculateOutcome(results);
            const final = input.result ?? calculated;
            checkFinish(results, calculated, final, input.reason);
            await closeInterval(ctx.tx, id, now);
            data.state = 'FINISHED';
            data.finishedAt = now;
            data.calculatedResult = calculated;
            data.finalResult = final;
            metadata = { calculated, final, reason: input.reason ?? null };
            break;
          }
        }
        await ctx.tx.testExecution.update({ where: { id }, data });
        await journal(ctx, id, input.action, now, metadata);
        return readExecution(ctx, id, now);
      },
    );
  }
}
