import type { paths } from '@qa/contracts';
import { casePriorities } from '@/features/cases/case-model';
import type { Tone } from '@/components/ui/primitives';

export const executionResults = {
  PENDING: { label: 'Pendente', tone: 'neutral' },
  APPROVED: { label: 'Aprovado', tone: 'success' },
  FAILED: { label: 'Reprovado', tone: 'error' },
  BLOCKED: { label: 'Bloqueado', tone: 'warning' },
} as const satisfies Record<string, { label: string; tone: Tone }>;

type ExecutionListPath = '/api/v1/projects/{projectId}/test-executions';
type ExecutionDetailPath = `${ExecutionListPath}/{executionId}`;

export type ExecutionWorkspace =
  paths[`${ExecutionListPath}/workspace`]['get']['responses'][200]['content']['application/json'];
export type QueueItem = ExecutionWorkspace['items'][number];
export type Metrics = ExecutionWorkspace['metrics'];
export type AttemptSummary =
  paths[ExecutionListPath]['get']['responses'][200]['content']['application/json']['items'][number];
export type Attempt =
  paths[ExecutionDetailPath]['get']['responses'][200]['content']['application/json'];
export type ExecutionStep = Attempt['steps'][number];
export type Result = ExecutionStep['result'];
export type ExecutionState = Attempt['state'];
export const executionStates: Record<ExecutionState, string> = {
  RUNNING: 'Em execução',
  PAUSED: 'Pausada',
  FINISHED: 'Finalizada',
  CANCELED: 'Cancelada',
};

export type StepDraft = Pick<
  ExecutionStep,
  'id' | 'result' | 'actual' | 'notes'
>;
export type Command = {
  action:
    | 'save'
    | 'pause'
    | 'resume'
    | 'cancel'
    | 'finish'
    | 'transfer'
    | 'heartbeat'
    | 'correct'
    | 'adjust-time';
  step?: StepDraft;
  notes?: string;
  reason?: string;
  result?: Result;
  assigneeId?: string;
  idleMinutes?: number | null;
  deltaSeconds?: number;
};

export const resultValues = Object.keys(executionResults) as Result[];
export const executionEndpoint = (projectId: string) =>
  '/projects/' + projectId + '/test-executions';

export function priorityText(value: string) {
  return casePriorities.find(({ id }) => id === value)?.label ?? value;
}

export function durationText(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}
