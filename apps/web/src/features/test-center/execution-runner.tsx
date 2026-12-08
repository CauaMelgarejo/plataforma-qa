'use client';

import { ArrowLeft, ArrowRight, Timer } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { FormField } from '@/components/forms/fields';
import { Alert, StatusIndicator } from '@/components/feedback/states';
import { Dialog } from '@/components/ui/overlays';
import {
  Button,
  Checkbox,
  Input,
  Link,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { showDate } from '@/features/identity/common';
import type { UserSummary } from '@/features/identity/types';
import { Listing, text } from '@/features/projects/resources';
import {
  durationText,
  executionResults,
  executionStates,
  priorityText,
  resultValues,
  type Attempt,
  type Command,
  type ExecutionStep,
  type Result,
} from './execution-model';
import { useRunner } from './use-runner';

const stepKeywords: Record<string, string> = {
  GIVEN: 'Dado',
  WHEN: 'Quando',
  THEN: 'Então',
  AND: 'E',
  BUT: 'Mas',
};

const saveLabels = {
  idle: '',
  pending: 'Alterações pendentes',
  saving: 'Salvando',
  saved: 'Alterações salvas',
  failed: 'Falha ao salvar',
} as const;

function TimerReadout({ attempt }: { attempt: Attempt }) {
  const [extension, setExtension] = useState(0);
  useEffect(() => {
    if (attempt.state !== 'RUNNING') return;
    const started = performance.now();
    const tick = window.setInterval(() => {
      setExtension(performance.now() - started);
    }, 1000);
    return () => window.clearInterval(tick);
  }, [attempt.state]);
  const deadline = attempt.idleDeadline
    ? Math.max(
        0,
        Date.parse(attempt.idleDeadline) - Date.parse(attempt.serverNow),
      )
    : Infinity;
  const interval =
    attempt.state === 'RUNNING' ? Math.min(extension, deadline) : 0;
  return (
    <div className="qa-runner-time">
      <Timer size={20} aria-hidden="true" />
      <time aria-label="Tempo em execução">
        {durationText(attempt.elapsedMs + interval)}
      </time>
    </div>
  );
}

function Outcome({ result }: { result: Result }) {
  const { tone, label } = executionResults[result];
  return <StatusIndicator tone={tone}>{label}</StatusIndicator>;
}

function ResultOptions() {
  return resultValues.map((result) => (
    <option key={result} value={result}>
      {executionResults[result].label}
    </option>
  ));
}

function StepInstructions({ step }: { step: ExecutionStep }) {
  return (
    <dl className="qa-runner-fields">
      <div>
        <dt>{step.keyword ? 'Instrução BDD' : 'Ação'}</dt>
        <dd>
          {step.keyword
            ? (stepKeywords[step.keyword] ?? step.keyword) +
              ' ' +
              (step.text ?? '')
            : step.action || '—'}
        </dd>
      </div>
      <div>
        <dt>Resultado esperado</dt>
        <dd>{step.expected || (step.keyword === 'THEN' ? step.text : '—')}</dd>
      </div>
    </dl>
  );
}

function TestContext({
  snapshot,
  projectId,
}: {
  snapshot: Attempt['snapshot'];
  projectId: string;
}) {
  return (
    <details open className="qa-runner-context">
      <summary>Contexto do teste</summary>
      <dl className="qa-runner-fields">
        <div>
          <dt>Descrição</dt>
          <dd>{snapshot.description || '—'}</dd>
        </div>
        <div>
          <dt>Pré-condições</dt>
          <dd>{snapshot.preconditions || '—'}</dd>
        </div>
        <div>
          <dt>Massa de teste</dt>
          <dd>{snapshot.testData || '—'}</dd>
        </div>
        <div>
          <dt>Prioridade</dt>
          <dd>{priorityText(snapshot.priority)}</dd>
        </div>
        <div>
          <dt>Complexidade</dt>
          <dd>{snapshot.complexity}</dd>
        </div>
        <div>
          <dt>Classificação</dt>
          <dd>{snapshot.classification}</dd>
        </div>
        <div>
          <dt>Formato do cenário</dt>
          <dd>{snapshot.format === 'BDD' ? 'BDD' : 'Tradicional'}</dd>
        </div>
        <div>
          <dt>Revisão do cenário</dt>
          <dd>{snapshot.revision}</dd>
        </div>
        <div>
          <dt>Requisitos vinculados na captura</dt>
          <dd>
            {snapshot.requirements.length ? (
              <ul>
                {snapshot.requirements.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={'/projetos/' + projectId + '/requisitos/' + item.id}
                    >
                      {item.code} · {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              'Nenhum requisito vinculado.'
            )}
          </dd>
        </div>
      </dl>
    </details>
  );
}

const actionLabels = {
  cancel: 'Cancelar execução',
  finish: 'Finalizar execução',
  transfer: 'Transferir responsabilidade',
  correct: 'Corrigir registro',
  'adjust-time': 'Ajustar tempo efetivo',
  settings: 'Configurar inatividade',
} as const;
type DialogAction = keyof typeof actionLabels | 'conflict';

function ExecutionAction({
  action,
  attempt,
  onClose,
  onConfirm,
  message,
  busy,
}: {
  action: DialogAction;
  attempt: Attempt;
  onClose: () => void;
  onConfirm: (command?: Command) => Promise<void>;
  message: string;
  busy: boolean;
}) {
  const [idle, setIdle] = useState(attempt.idleMinutes !== null);
  const [override, setOverride] = useState(false);
  const [correction, setCorrection] = useState('result');
  const [correctedStep, setCorrectedStep] = useState(attempt.steps[0]?.id);
  const [correctedResult, setCorrectedResult] = useState<Result | undefined>();
  const step = attempt.steps.find(({ id }) => id === correctedStep);
  const stepResult = correctedResult ?? step?.result;
  const pending =
    !attempt.steps.length ||
    attempt.steps.some(({ result }) => result === 'PENDING');
  const needsReason =
    action === 'cancel' ||
    action === 'transfer' ||
    action === 'correct' ||
    action === 'adjust-time' ||
    (action === 'finish' && (pending || override));
  const conditionalSummary =
    action === 'finish' && pending
      ? 'Ainda há passos pendentes. A justificativa preserva o motivo da finalização.'
      : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (action === 'conflict') {
      void onConfirm();
      return;
    }
    if (action === 'settings') {
      void onConfirm({
        action: 'save',
        idleMinutes: idle ? Number(text(data, 'minutes')) : null,
      });
      return;
    }
    if (action === 'adjust-time') {
      const field = event.currentTarget.elements.namedItem('deltaSeconds');
      const deltaSeconds = Number(text(data, 'deltaSeconds'));
      if (!(field instanceof HTMLInputElement)) return;
      if (!Number.isSafeInteger(deltaSeconds) || deltaSeconds === 0) {
        field.setCustomValidity('Informe um número inteiro diferente de zero.');
        field.reportValidity();
        return;
      }
      void onConfirm({ action, deltaSeconds, reason: text(data, 'reason') });
      return;
    }
    void onConfirm({
      action,
      reason: text(data, 'reason') || undefined,
      assigneeId: text(data, 'assignee') || undefined,
      result: (text(data, 'result') as Result) || undefined,
      step:
        action === 'correct' && correction === 'step' && step && stepResult
          ? {
              id: step.id,
              result: stepResult,
              actual: text(data, 'actual'),
              notes: text(data, 'stepNotes'),
            }
          : undefined,
      notes:
        action === 'correct' && correction === 'notes'
          ? text(data, 'notes')
          : undefined,
    });
  }

  return (
    <Dialog
      open
      title={
        action === 'conflict'
          ? 'Revisão atualizada no servidor'
          : actionLabels[action]
      }
      description={
        action === 'conflict'
          ? 'Recarregar a revisão reaplicará suas alterações pendentes à versão atual. Confira os dados antes de prosseguir.'
          : conditionalSummary
      }
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <form className="qa-stack" onSubmit={submit}>
        {action === 'cancel' && (
          <p>
            A tentativa permanecerá no histórico, e o item manterá seu último
            resultado válido.
          </p>
        )}
        {action === 'finish' && (
          <>
            <p>
              Resultado calculado: <Outcome result={attempt.calculatedResult} />
              .
            </p>
            <label className="qa-runner-choice">
              <Checkbox
                checked={override}
                onChange={(event) => setOverride(event.target.checked)}
              />
              Registrar um resultado final diferente
            </label>
          </>
        )}
        {action === 'correct' && (
          <FormField label="Registro a corrigir">
            {(props) => (
              <Select
                {...props}
                value={correction}
                onChange={(event) => setCorrection(event.target.value)}
              >
                <option value="result">Resultado final</option>
                {attempt.steps.length > 0 && (
                  <option value="step">
                    Resultado e observações de um passo
                  </option>
                )}
                <option value="notes">Observações da tentativa</option>
              </Select>
            )}
          </FormField>
        )}
        {(override || (action === 'correct' && correction === 'result')) && (
          <FormField label="Resultado final" required>
            {(props) => (
              <Select
                {...props}
                name="result"
                defaultValue={attempt.finalResult ?? attempt.calculatedResult}
              >
                <ResultOptions />
              </Select>
            )}
          </FormField>
        )}
        {action === 'correct' && correction === 'step' && step && (
          <>
            <FormField label="Passo">
              {(props) => (
                <Select
                  {...props}
                  value={step.id}
                  onChange={(event) => {
                    setCorrectedStep(event.target.value);
                    setCorrectedResult(undefined);
                  }}
                >
                  {attempt.steps.map(({ id, position }) => (
                    <option key={id} value={id}>
                      Passo {position}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            <FormField label="Resultado do passo" required>
              {(props) => (
                <Select
                  {...props}
                  value={stepResult}
                  onChange={(event) =>
                    setCorrectedResult(event.target.value as Result)
                  }
                >
                  <ResultOptions />
                </Select>
              )}
            </FormField>
            <FormField
              label="Resultado obtido"
              required={stepResult === 'FAILED'}
            >
              {(props) => (
                <Textarea
                  {...props}
                  key={step.id}
                  name="actual"
                  defaultValue={step.actual}
                  maxLength={12000}
                />
              )}
            </FormField>
            <FormField label="Observações do passo">
              {(props) => (
                <Textarea
                  {...props}
                  key={step.id}
                  name="stepNotes"
                  defaultValue={step.notes}
                  maxLength={8000}
                />
              )}
            </FormField>
          </>
        )}
        {action === 'correct' && correction === 'notes' && (
          <FormField label="Observações da tentativa">
            {(props) => (
              <Textarea
                {...props}
                name="notes"
                defaultValue={attempt.notes}
                maxLength={8000}
              />
            )}
          </FormField>
        )}
        {action === 'transfer' && (
          <Listing<UserSummary> path="/users" filters={{ status: 'ACTIVE' }}>
            {(people) => (
              <FormField label="Novo responsável" required>
                {(props) => (
                  <Select {...props} name="assignee" defaultValue="">
                    <option value="">Selecione um QA</option>
                    {people
                      .filter(
                        ({ id, role }) =>
                          id !== attempt.assigneeId && role === 'QA',
                      )
                      .map(({ id, displayName }) => (
                        <option value={id} key={id}>
                          {displayName}
                        </option>
                      ))}
                  </Select>
                )}
              </FormField>
            )}
          </Listing>
        )}
        {action === 'settings' && (
          <>
            <label className="qa-runner-choice">
              <Checkbox
                checked={idle}
                onChange={(event) => setIdle(event.target.checked)}
              />
              Pausar automaticamente por inatividade
            </label>
            {idle && (
              <FormField label="Minutos até a pausa" required>
                {(props) => (
                  <Input
                    {...props}
                    type="number"
                    name="minutes"
                    min={1}
                    max={1440}
                    defaultValue={attempt.idleMinutes ?? 15}
                  />
                )}
              </FormField>
            )}
          </>
        )}
        {action === 'adjust-time' && (
          <FormField
            label="Ajuste em segundos"
            description="Use um número positivo para adicionar tempo ou negativo para descontar."
            required
          >
            {(props) => (
              <Input
                {...props}
                type="number"
                name="deltaSeconds"
                step={1}
                min={-2147483647}
                max={2147483647}
                onChange={(event) => event.currentTarget.setCustomValidity('')}
              />
            )}
          </FormField>
        )}
        {needsReason && (
          <FormField label="Justificativa" required>
            {(props) => <Textarea {...props} name="reason" maxLength={2000} />}
          </FormField>
        )}
        {message && (
          <Alert tone="error" live="polite">
            {message}
          </Alert>
        )}
        <div className="qa-actions">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={busy}
          >
            Voltar
          </Button>
          <Button
            type="submit"
            busy={busy}
            variant={action === 'cancel' ? 'danger' : 'primary'}
          >
            {action === 'conflict'
              ? 'Recarregar e reaplicar'
              : action === 'settings'
                ? 'Salvar configuração'
                : actionLabels[action]}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

const historyLabels: Record<string, string> = {
  started: 'Início da tentativa',
  save: 'Registro de resultados',
  pause: 'Pausa',
  resume: 'Retomada',
  finish: 'Finalização',
  cancel: 'Cancelamento',
  transfer: 'Transferência de responsabilidade',
  correct: 'Correção de registro',
  'adjust-time': 'Ajuste de tempo efetivo',
  'idle-paused': 'Pausa por inatividade',
};

function historyReason(metadata: unknown) {
  if (metadata && typeof metadata === 'object' && 'reason' in metadata)
    return typeof metadata.reason === 'string' ? metadata.reason : undefined;
}

function historyTimeChange(metadata: unknown) {
  if (
    metadata &&
    typeof metadata === 'object' &&
    'elapsedBeforeMs' in metadata &&
    typeof metadata.elapsedBeforeMs === 'number' &&
    'elapsedAfterMs' in metadata &&
    typeof metadata.elapsedAfterMs === 'number'
  ) {
    return (
      durationText(metadata.elapsedBeforeMs) +
      ' → ' +
      durationText(metadata.elapsedAfterMs)
    );
  }
}

export function ExecutionRunner({
  initial,
  endpoint,
  projectId,
  identityId,
  writable,
  close,
  previous,
  next,
}: {
  initial: Attempt;
  endpoint: string;
  projectId: string;
  identityId: string;
  writable: boolean;
  close: () => void;
  previous?: () => void;
  next?: () => void;
}) {
  const runner = useRunner(initial, endpoint, identityId, writable);
  const { attempt, draft, hasPending, busy, conflict, message, status } =
    runner;
  const [index, setIndex] = useState(0);
  const [action, setAction] = useState<DialogAction>();
  const step = attempt.steps[index];
  const stepDraft = step ? (draft.steps[step.id] ?? step) : undefined;
  const open = attempt.state === 'RUNNING' || attempt.state === 'PAUSED';
  const editable = writable && open && identityId === attempt.assigneeId;
  const canControl = writable && open;
  const incompleteFailure = Object.values(draft.steps).some(
    (item) => item.result === 'FAILED' && !item.actual.trim(),
  );
  const complete = attempt.steps.filter(
    ({ result }) => result !== 'PENDING',
  ).length;
  const navigationLocked = hasPending || busy;
  const pendingLabel =
    status === 'saved' && hasPending ? saveLabels.pending : saveLabels[status];

  async function confirm(command?: Command) {
    if (!command) {
      await runner.reloadRevision();
      setAction(undefined);
      return;
    }
    if (await runner.perform(command)) setAction(undefined);
  }

  return (
    <section
      className="qa-runner qa-stack"
      onPointerDown={runner.markInteraction}
      onKeyDown={runner.markInteraction}
    >
      <header className="qa-runner-head qa-stack">
        <div className="qa-center-section-heading">
          <Button
            variant="ghost"
            onClick={close}
            disabled={busy || (hasPending && !runner.draftStored)}
          >
            <ArrowLeft size={16} aria-hidden="true" /> Voltar à fila
          </Button>
          {(previous || next) && (
            <div
              className="qa-actions"
              role="group"
              aria-label="Cenários da sequência"
            >
              <Button
                size="sm"
                variant="secondary"
                onClick={previous}
                disabled={!previous || navigationLocked}
              >
                Cenário anterior
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={next}
                disabled={!next || navigationLocked}
              >
                Próximo cenário
              </Button>
            </div>
          )}
        </div>
        <div className="qa-runner-heading">
          <div>
            <p className="qa-runner-code">{attempt.snapshot.code}</p>
            <h2>{attempt.snapshot.title}</h2>
            <p className="qa-center-count">
              {[
                attempt.snapshot.project,
                attempt.snapshot.plan,
                attempt.snapshot.suite,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <TimerReadout
            key={[attempt.serverNow, attempt.state].join(':')}
            attempt={attempt}
          />
        </div>
        <div className="qa-actions qa-runner-summary">
          <StatusIndicator
            tone={attempt.state === 'RUNNING' ? 'success' : 'neutral'}
          >
            {executionStates[attempt.state]}
          </StatusIndicator>
          <span>Responsável: {attempt.assignee ?? '—'}</span>
          <span>
            {complete} de {attempt.steps.length} passos registrados
          </span>
          {attempt.finalResult && (
            <span>
              Final: <Outcome result={attempt.finalResult} />
            </span>
          )}
        </div>
        {attempt.steps.length > 0 && (
          <progress
            className="qa-runner-progress"
            value={complete}
            max={attempt.steps.length}
            aria-label="Passos registrados"
          />
        )}
      </header>

      <div className="qa-runner-grid">
        <TestContext snapshot={attempt.snapshot} projectId={projectId} />
        <section
          className="qa-runner-step qa-stack"
          aria-label="Passos da execução"
        >
          {step && stepDraft ? (
            <>
              <div className="qa-center-section-heading">
                <h3>
                  Passo {index + 1} de {attempt.steps.length}
                </h3>
                <Outcome result={stepDraft.result} />
              </div>
              <div
                className="qa-runner-step-list"
                role="group"
                aria-label="Selecionar passo"
              >
                {attempt.steps.map((item, position) => (
                  <Button
                    key={item.id}
                    size="sm"
                    variant={index === position ? 'primary' : 'secondary'}
                    aria-current={index === position ? 'step' : undefined}
                    aria-label={
                      'Passo ' +
                      (position + 1) +
                      ': ' +
                      executionResults[(draft.steps[item.id] ?? item).result]
                        .label
                    }
                    onClick={() => setIndex(position)}
                  >
                    {position + 1}
                  </Button>
                ))}
              </div>
              <StepInstructions step={step} />
              {editable ? (
                <div className="qa-stack">
                  <FormField label="Resultado do passo">
                    {(props) => (
                      <Select
                        {...props}
                        value={stepDraft.result}
                        onChange={(event) =>
                          runner.queueStep({
                            id: step.id,
                            result: event.target.value as Result,
                            actual: stepDraft.actual,
                            notes: stepDraft.notes,
                          })
                        }
                      >
                        <ResultOptions />
                      </Select>
                    )}
                  </FormField>
                  <FormField
                    label="Resultado obtido"
                    required={stepDraft.result === 'FAILED'}
                    description={
                      stepDraft.result === 'FAILED'
                        ? 'Descreva o que ocorreu para registrar a reprovação.'
                        : undefined
                    }
                  >
                    {(props) => (
                      <Textarea
                        {...props}
                        rows={3}
                        maxLength={12000}
                        value={stepDraft.actual}
                        onChange={(event) =>
                          runner.queueStep({
                            id: step.id,
                            result: stepDraft.result,
                            actual: event.target.value,
                            notes: stepDraft.notes,
                          })
                        }
                      />
                    )}
                  </FormField>
                  <FormField label="Observações do passo">
                    {(props) => (
                      <Textarea
                        {...props}
                        rows={2}
                        maxLength={8000}
                        value={stepDraft.notes}
                        onChange={(event) =>
                          runner.queueStep({
                            id: step.id,
                            result: stepDraft.result,
                            actual: stepDraft.actual,
                            notes: event.target.value,
                          })
                        }
                      />
                    )}
                  </FormField>
                </div>
              ) : (
                <dl className="qa-runner-fields">
                  <div>
                    <dt>Resultado obtido</dt>
                    <dd>{step.actual || '—'}</dd>
                  </div>
                  <div>
                    <dt>Observações</dt>
                    <dd>{step.notes || '—'}</dd>
                  </div>
                </dl>
              )}
              <div className="qa-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIndex(index - 1)}
                  disabled={index === 0}
                >
                  <ArrowLeft size={16} aria-hidden="true" /> Passo anterior
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIndex(index + 1)}
                  disabled={index >= attempt.steps.length - 1}
                >
                  Próximo passo <ArrowRight size={16} aria-hidden="true" />
                </Button>
              </div>
            </>
          ) : (
            <p>Esta tentativa não possui passos registrados.</p>
          )}
        </section>
      </div>

      <div className="qa-runner-context qa-stack">
        {editable ? (
          <FormField label="Observações da execução">
            {(props) => (
              <Textarea
                {...props}
                rows={2}
                maxLength={8000}
                value={draft.notes ?? attempt.notes}
                onChange={(event) => runner.queueNotes(event.target.value)}
              />
            )}
          </FormField>
        ) : (
          <dl className="qa-runner-fields">
            <div>
              <dt>Observações da execução</dt>
              <dd>{attempt.notes || '—'}</dd>
            </div>
          </dl>
        )}
        <div className="qa-actions">
          <span>
            Resultado calculado: <Outcome result={attempt.calculatedResult} />
          </span>
          {attempt.finalResult && (
            <span>
              Resultado final: <Outcome result={attempt.finalResult} />
            </span>
          )}
        </div>
      </div>

      {attempt.history.length > 0 && (
        <details className="qa-runner-context">
          <summary>Histórico desta tentativa</summary>
          <ul className="qa-runner-events">
            {attempt.history.map((event, position) => (
              <li key={event.occurredAt + position}>
                <strong>
                  {historyLabels[event.action] ?? 'Alteração da execução'}
                </strong>
                <span>{showDate(event.occurredAt)}</span>
                {historyTimeChange(event.metadata) && (
                  <p>{historyTimeChange(event.metadata)}</p>
                )}
                {historyReason(event.metadata) && (
                  <p>{historyReason(event.metadata)}</p>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}

      <footer className="qa-runner-footer">
        <div className="qa-actions" aria-label="Ações da execução">
          {editable && attempt.state === 'RUNNING' && (
            <Button
              variant="secondary"
              onClick={() => void runner.perform({ action: 'pause' })}
              disabled={busy || (hasPending && !incompleteFailure)}
            >
              Pausar
            </Button>
          )}
          {editable && attempt.state === 'PAUSED' && (
            <Button
              variant="secondary"
              onClick={() => void runner.perform({ action: 'resume' })}
              disabled={navigationLocked}
            >
              Retomar
            </Button>
          )}
          {canControl && (
            <>
              <Button
                variant="secondary"
                onClick={() => setAction('transfer')}
                disabled={navigationLocked}
              >
                Transferir
              </Button>
              <Button
                variant="danger"
                onClick={() => setAction('cancel')}
                disabled={navigationLocked}
              >
                Cancelar execução
              </Button>
            </>
          )}
          {editable && (
            <>
              <Button
                variant="ghost"
                onClick={() => setAction('settings')}
                disabled={navigationLocked}
              >
                Inatividade
              </Button>
              <Button
                onClick={() => setAction('finish')}
                disabled={navigationLocked}
              >
                Finalizar execução
              </Button>
            </>
          )}
          {writable &&
            identityId === attempt.assigneeId &&
            attempt.state === 'FINISHED' && (
              <Button
                variant="secondary"
                onClick={() => setAction('correct')}
                disabled={busy}
              >
                Corrigir registro
              </Button>
            )}
          {writable &&
            identityId === attempt.assigneeId &&
            (attempt.state === 'PAUSED' || attempt.state === 'FINISHED') && (
              <Button
                variant="ghost"
                onClick={() => setAction('adjust-time')}
                disabled={navigationLocked}
              >
                Ajustar tempo
              </Button>
            )}
        </div>
        {pendingLabel && <p role="status">{pendingLabel}</p>}
        {hasPending && runner.draftStored && (
          <p>O rascunho fica disponível nesta aba ao voltar para a fila.</p>
        )}
        {incompleteFailure && (
          <p>Preencha o resultado obtido dos passos reprovados para salvar.</p>
        )}
        {!action && message && (
          <Alert tone="error" live="polite">
            {message}
          </Alert>
        )}
        {status === 'failed' && (
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() =>
              conflict ? setAction('conflict') : void runner.retry()
            }
          >
            {conflict ? 'Revisar conflito' : 'Tentar salvar novamente'}
          </Button>
        )}
      </footer>
      {action && (
        <ExecutionAction
          action={action}
          attempt={attempt}
          onClose={() => setAction(undefined)}
          onConfirm={confirm}
          message={message}
          busy={busy}
        />
      )}
    </section>
  );
}
