import { z } from 'zod';
import { caseSearch } from '../cases/case-contract.js';

export const outcome = z.enum(['PENDING', 'APPROVED', 'FAILED', 'BLOCKED']);
export const executionState = z.enum([
  'RUNNING',
  'PAUSED',
  'FINISHED',
  'CANCELED',
]);
const uuid = z.uuid();
const date = z.iso.datetime();
export const startExecution = z
  .strictObject({
    caseId: uuid,
    itemId: uuid.optional(),
    suiteId: uuid.optional(),
    requestId: uuid,
  })
  .refine(({ itemId, suiteId }) => !suiteId || itemId);

const version = { revision: z.int().min(1).max(2_147_483_647) };
const reason = z.string().trim().min(1).max(2000);
const notes = z.string().max(8000);
const idleMinutes = z.int().min(1).max(1440).nullable();
const deltaSeconds = z.int().min(-2_147_483_647).max(2_147_483_647);
const recordedStep = z
  .strictObject({
    id: uuid,
    result: outcome,
    actual: z.string().max(12000),
    notes,
  })
  .refine((step) => step.result !== 'FAILED' || step.actual.trim().length > 0);

export const executionChange = z.union([
  z
    .strictObject({
      ...version,
      action: z.literal('save'),
      step: recordedStep.optional(),
      notes: notes.optional(),
      idleMinutes: idleMinutes.optional(),
    })
    .refine(
      (input) =>
        input.step !== undefined ||
        input.notes !== undefined ||
        input.idleMinutes !== undefined,
    ),
  z.strictObject({
    ...version,
    action: z.enum(['pause', 'resume', 'heartbeat']),
  }),
  z.strictObject({ ...version, action: z.literal('cancel'), reason }),
  z.strictObject({
    ...version,
    action: z.literal('adjust-time'),
    deltaSeconds: deltaSeconds.refine((seconds) => seconds !== 0),
    reason,
  }),
  z.strictObject({
    ...version,
    action: z.literal('finish'),
    result: outcome.optional(),
    reason: reason.optional(),
  }),
  z.strictObject({
    ...version,
    action: z.literal('transfer'),
    assigneeId: uuid,
    reason: reason.optional(),
  }),
  z
    .strictObject({
      ...version,
      action: z.literal('correct'),
      result: outcome.optional(),
      step: recordedStep.optional(),
      notes: notes.optional(),
      reason,
    })
    .refine(
      (input) =>
        input.result !== undefined ||
        input.step !== undefined ||
        input.notes !== undefined,
    ),
]);

export const workspaceQuery = z
  .strictObject({
    planId: uuid.optional(),
    suiteId: uuid.optional(),
  })
  .refine(({ planId, suiteId }) => !suiteId || planId);

export const historyQuery = caseSearch
  .omit({ s: true })
  .extend({
    planId: uuid.optional(),
    suiteId: uuid.optional(),
    itemId: uuid.optional(),
    caseId: uuid.optional(),
  })
  .refine(({ planId, suiteId }) => !suiteId || planId);

const snapshotStep = z.strictObject({
  id: uuid,
  position: z.int(),
  action: z.string().nullable(),
  expected: z.string().nullable(),
  keyword: z.string().nullable(),
  text: z.string().nullable(),
});
export const executionSnapshot = z.strictObject({
  caseId: uuid,
  revision: z.int(),
  code: z.string(),
  title: z.string(),
  description: z.string(),
  preconditions: z.string().nullable(),
  testData: z.string().nullable(),
  format: z.enum(['TRADITIONAL', 'BDD']),
  classification: z.string(),
  priority: z.string(),
  complexity: z.int(),
  project: z.string(),
  plan: z.string().nullable(),
  suite: z.string().nullable(),
  requirements: z.array(
    z.strictObject({ id: uuid, code: z.string(), title: z.string() }),
  ),
  steps: z.array(snapshotStep),
});
export const executionSummary = z.strictObject({
  id: uuid,
  caseId: uuid,
  itemId: uuid.nullable(),
  planId: uuid.nullable(),
  cycleId: uuid.nullable(),
  suiteId: uuid.nullable(),
  state: executionState,
  calculatedResult: outcome,
  finalResult: outcome.nullable(),
  actorId: uuid,
  actor: z.string(),
  assigneeId: uuid,
  assignee: z.string(),
  startedAt: date,
  finishedAt: date.nullable(),
  elapsedMs: z.number(),
  code: z.string(),
  title: z.string(),
});
export const executionHistoryEntry = z.strictObject({
  action: z.string(),
  occurredAt: date,
  actorId: uuid,
  metadata: z.unknown(),
});
export const executionDetail = executionSummary.extend({
  revision: z.int(),
  notes: z.string(),
  idleMinutes,
  serverNow: date,
  startedRunningAt: date.nullable(),
  idleDeadline: date.nullable(),
  steps: z.array(
    snapshotStep.extend({
      result: outcome,
      actual: z.string(),
      notes: z.string(),
    }),
  ),
  snapshot: executionSnapshot,
  history: z.array(executionHistoryEntry),
});
const executionMetrics = z.strictObject({
  planned: z.int(),
  approved: z.int(),
  failed: z.int(),
  blocked: z.int(),
  pending: z.int(),
  inProgress: z.int(),
  conclusiveCoverage: z.number().nullable(),
  approvalRate: z.number().nullable(),
  failureRate: z.number().nullable(),
  blockedRate: z.number().nullable(),
  validatedCoverage: z.number().nullable(),
});
export const executionWorkspace = z.strictObject({
  items: z.array(
    z.strictObject({
      caseId: uuid,
      itemId: uuid.nullable(),
      code: z.string(),
      title: z.string(),
      priority: z.string(),
      state: z.string(),
      assigneeId: uuid.nullable(),
      assignee: z.string().nullable(),
      suiteId: uuid.nullable(),
      result: outcome,
      latestElapsedMs: z.number().nullable(),
      activeId: uuid.nullable(),
      activeState: executionState.nullable(),
      historyCount: z.int(),
    }),
  ),
  metrics: executionMetrics,
  suiteMetrics: executionMetrics.nullable(),
});
export type ExecutionSnapshot = z.infer<typeof executionSnapshot>;
export type ExecutionChange = z.infer<typeof executionChange>;
export type StartExecution = z.infer<typeof startExecution>;
export type HistoryQuery = z.output<typeof historyQuery>;
