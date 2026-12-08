'use client';

import { Play } from 'lucide-react';
import { useRef, useState } from 'react';
import { DataTable, Pagination } from '@/components/data/table';
import { Alert, StatusIndicator } from '@/components/feedback/states';
import { FormField } from '@/components/forms/fields';
import { Dialog } from '@/components/ui/overlays';
import { Button, Checkbox, Input, Select } from '@/components/ui/primitives';
import { mutate } from '@/features/identity/api';
import { failureMessage, showDate, statusOf } from '@/features/identity/common';
import type { Identity } from '@/features/identity/types';
import { Listing, Resource } from '@/features/projects/resources';
import type { CenterQuery, PlanState } from './center-model';
import {
  durationText,
  executionEndpoint,
  executionResults,
  executionStates,
  priorityText,
  resultValues,
  type Attempt,
  type AttemptSummary,
  type ExecutionWorkspace,
  type Metrics,
  type QueueItem,
  type Result,
} from './execution-model';
import { ExecutionRunner } from './execution-runner';

type WorkspaceProps = {
  projectId: string;
  identity: Identity;
  editable: boolean;
  planState?: PlanState;
  suiteName?: string;
  query: CenterQuery;
  change: (query: CenterQuery) => void;
};

const rowId = (row: QueueItem) => row.itemId ?? row.caseId;
const pageSize = 12;
const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

function Outcome({ result }: { result: Result }) {
  const { label, tone } = executionResults[result];
  return <StatusIndicator tone={tone}>{label}</StatusIndicator>;
}

function Counts({ metrics }: { metrics: Metrics }) {
  const counts = [
    ['Planejados distintos', metrics.planned],
    ['Aprovados', metrics.approved],
    ['Reprovados', metrics.failed],
    ['Bloqueados', metrics.blocked],
    ['Pendentes', metrics.pending],
    ['Em andamento', metrics.inProgress],
  ] as const;
  return (
    <dl className="qa-center-summary qa-execution-metrics">
      {counts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Results({
  metrics,
  validatedCoverage,
  suiteName,
}: {
  metrics: Metrics;
  validatedCoverage: number | null;
  suiteName?: string;
}) {
  const progress =
    metrics.planned === 0
      ? null
      : (100 * (metrics.approved + metrics.failed + metrics.blocked)) /
        metrics.planned;
  const indicators = [
    [suiteName ? 'Progresso da suíte' : 'Progresso do ciclo', progress],
    ['Cobertura conclusiva', metrics.conclusiveCoverage],
    ['Taxa de aprovação', metrics.approvalRate],
    ['Taxa de reprovação', metrics.failureRate],
    ['Taxa de bloqueio', metrics.blockedRate],
    ['Cobertura validada', validatedCoverage],
  ] as const;
  return (
    <section
      className="qa-stack"
      aria-label={suiteName ? 'Indicadores da suíte' : 'Indicadores do ciclo'}
    >
      <h2>{suiteName ? 'Resultados · ' + suiteName : 'Resultados do ciclo'}</h2>
      <p className="qa-center-count">
        O último resultado válido representa a situação de cada cenário.
        {suiteName && ' A cobertura validada considera o ciclo inteiro.'}
      </p>
      <Counts metrics={metrics} />
      <dl className="qa-center-summary qa-execution-metrics">
        {indicators.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value === null ? 'N/D' : percent.format(value) + '%'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function CaseResults({
  items,
  history,
}: {
  items: QueueItem[];
  history: (item: QueueItem) => void;
}) {
  return (
    <DataTable
      caption="Resultados por cenário"
      rows={items}
      rowKey={rowId}
      columns={[
        {
          id: 'case',
          header: 'Cenário',
          isRowHeader: true,
          cell: ({ code, title }) => (
            <>
              {code} · {title}
            </>
          ),
        },
        {
          id: 'result',
          header: 'Último resultado',
          cell: ({ result }) => <Outcome result={result} />,
        },
        {
          id: 'elapsed',
          header: 'Tempo efetivo',
          cell: ({ latestElapsedMs }) =>
            latestElapsedMs === null ? '—' : durationText(latestElapsedMs),
        },
        {
          id: 'history',
          header: 'Tentativas',
          cell: (row) =>
            row.historyCount > 0 ? (
              <Button
                size="sm"
                variant="secondary"
                aria-label={
                  'Histórico de ' + row.title + ' (' + row.historyCount + ')'
                }
                onClick={() => history(row)}
              >
                Histórico ({row.historyCount})
              </Button>
            ) : (
              '—'
            ),
        },
      ]}
    />
  );
}

function AttemptTable({
  endpoint,
  filters,
  open,
}: {
  endpoint: string;
  filters: Record<string, string | undefined>;
  open: (id: string) => void;
}) {
  return (
    <Listing<AttemptSummary> path={endpoint} filters={filters}>
      {(items) => (
        <DataTable
          caption="Histórico de tentativas"
          rows={items}
          rowKey={({ id }) => id}
          columns={[
            {
              id: 'case',
              header: 'Cenário',
              isRowHeader: true,
              cell: ({ id, code, title }) => (
                <Button size="sm" variant="ghost" onClick={() => open(id)}>
                  {code} · {title}
                </Button>
              ),
            },
            {
              id: 'status',
              header: 'Estado da tentativa',
              cell: ({ state }) => executionStates[state],
            },
            {
              id: 'result',
              header: 'Resultado final',
              cell: ({ finalResult }) =>
                finalResult ? <Outcome result={finalResult} /> : '—',
            },
            {
              id: 'assignee',
              header: 'Responsável',
              cell: ({ assignee }) => assignee ?? '—',
            },
            {
              id: 'started',
              header: 'Início',
              cell: ({ startedAt }) => showDate(startedAt),
            },
            {
              id: 'time',
              header: 'Tempo efetivo',
              cell: ({ elapsedMs }) => durationText(elapsedMs),
            },
          ]}
        />
      )}
    </Listing>
  );
}

function Queue({
  rows,
  query,
  change,
  editable,
  start,
  open,
  startGroup,
  busy,
  groupSize,
  history,
  selected,
  select,
}: {
  rows: QueueItem[];
  query: CenterQuery;
  change: (query: CenterQuery) => void;
  editable: boolean;
  start: (row: QueueItem) => void;
  open: (id: string) => void;
  startGroup: (rows: QueueItem[]) => void;
  busy: boolean;
  groupSize: number;
  history: (row: QueueItem) => void;
  selected: string[];
  select: (id: string, checked: boolean) => void;
}) {
  const people = [
    ...new Map(
      rows.flatMap(({ assigneeId, assignee }) =>
        assigneeId && assignee ? [[assigneeId, assignee] as const] : [],
      ),
    ).entries(),
  ];
  const priorities = [...new Set(rows.map(({ priority }) => priority))];
  const search = query.execBusca?.trim().toLocaleLowerCase('pt-BR');
  const matches = rows.filter(
    (row) =>
      (!query.execResultado || row.result === query.execResultado) &&
      (!query.execResponsavel || row.assigneeId === query.execResponsavel) &&
      (!query.execPrioridade || row.priority === query.execPrioridade) &&
      (!search ||
        (row.title + ' ' + row.code)
          .toLocaleLowerCase('pt-BR')
          .includes(search)),
  );
  const eligible = rows.filter(
    (row) =>
      selected.includes(rowId(row)) &&
      (row.state === 'APPROVED' || row.activeId),
  );
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(pages, Number(query.execPagina ?? '1'));
  const shown = matches.slice((page - 1) * pageSize, page * pageSize);

  return (
    <section className="qa-stack" aria-label="Fila de execução">
      <div className="qa-center-section-heading">
        <div>
          <h2>{query.plano ? 'Fila de execução' : 'Execuções avulsas'}</h2>
          <p className="qa-center-count">
            {query.plano
              ? 'Inicie ou retome os cenários planejados para este ciclo.'
              : 'As execuções avulsas ficam fora dos indicadores dos ciclos.'}
          </p>
        </div>
        {editable && (
          <Button
            onClick={() => startGroup(eligible)}
            disabled={!eligible.length || busy}
          >
            <Play size={16} aria-hidden="true" /> Executar seleção
            {eligible.length ? ' (' + eligible.length + ')' : ''}
          </Button>
        )}
      </div>
      {groupSize > 1 && (
        <p role="status" className="qa-center-count">
          Sequência com {groupSize} cenários.
        </p>
      )}
      <div className="qa-center-filters qa-execution-filters">
        <FormField label="Buscar cenário">
          {(props) => (
            <Input
              {...props}
              type="search"
              defaultValue={query.execBusca ?? ''}
              key={query.execBusca ?? ''}
              maxLength={120}
              onBlur={(event) => {
                if (event.target.value !== (query.execBusca ?? ''))
                  change({
                    ...query,
                    execBusca: event.target.value || undefined,
                    execPagina: undefined,
                  });
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            />
          )}
        </FormField>
        <FormField label="Resultado">
          {(props) => (
            <Select
              {...props}
              value={query.execResultado ?? ''}
              onChange={(event) =>
                change({
                  ...query,
                  execResultado: event.target.value || undefined,
                  execPagina: undefined,
                })
              }
            >
              <option value="">Todos os resultados</option>
              {resultValues.map((result) => (
                <option value={result} key={result}>
                  {executionResults[result].label}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField label="Responsável">
          {(props) => (
            <Select
              {...props}
              value={query.execResponsavel ?? ''}
              onChange={(event) =>
                change({
                  ...query,
                  execResponsavel: event.target.value || undefined,
                  execPagina: undefined,
                })
              }
            >
              <option value="">Todos os responsáveis</option>
              {people.map(([id, name]) => (
                <option value={id} key={id}>
                  {name}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField label="Prioridade">
          {(props) => (
            <Select
              {...props}
              value={query.execPrioridade ?? ''}
              onChange={(event) =>
                change({
                  ...query,
                  execPrioridade: event.target.value || undefined,
                  execPagina: undefined,
                })
              }
            >
              <option value="">Todas as prioridades</option>
              {priorities.map((priority) => (
                <option value={priority} key={priority}>
                  {priorityText(priority)}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      </div>
      <DataTable
        caption="Cenários para execução"
        rows={shown}
        rowKey={rowId}
        columns={[
          ...(editable
            ? [
                {
                  id: 'select',
                  header: 'Seleção',
                  cell: (row: QueueItem) => (
                    <Checkbox
                      aria-label={'Selecionar ' + row.code}
                      checked={selected.includes(rowId(row))}
                      disabled={row.state !== 'APPROVED' && !row.activeId}
                      onChange={(event) =>
                        select(rowId(row), event.target.checked)
                      }
                    />
                  ),
                },
              ]
            : []),
          {
            id: 'case',
            header: 'Cenário',
            isRowHeader: true,
            cell: ({ code, title }) => (
              <div className="qa-runner-case-name">
                <span>{code}</span>
                <strong>{title}</strong>
              </div>
            ),
          },
          {
            id: 'priority',
            header: 'Prioridade',
            cell: ({ priority }) => priorityText(priority),
          },
          {
            id: 'assignee',
            header: 'Responsável',
            cell: ({ assignee }) => assignee ?? '—',
          },
          {
            id: 'result',
            header: 'Situação',
            cell: ({ result, activeState, state }) => (
              <div className="qa-runner-case-name">
                <Outcome result={result} />
                {activeState && <span>{executionStates[activeState]}</span>}
                {state !== 'APPROVED' && (
                  <span>
                    {state === 'ARCHIVED'
                      ? 'Cenário arquivado'
                      : 'Cenário em rascunho'}
                  </span>
                )}
              </div>
            ),
          },
          {
            id: 'actions',
            header: 'Ações',
            cell: (row) => (
              <div className="qa-actions qa-execution-row-actions">
                {row.activeId ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => open(row.activeId!)}
                  >
                    {editable && row.activeState === 'PAUSED'
                      ? 'Retomar'
                      : 'Abrir tentativa'}
                  </Button>
                ) : (
                  editable &&
                  row.state === 'APPROVED' && (
                    <Button
                      size="sm"
                      onClick={() => start(row)}
                      disabled={busy}
                    >
                      Iniciar
                    </Button>
                  )
                )}
                {row.historyCount > 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => history(row)}
                  >
                    Tentativas
                  </Button>
                )}
              </div>
            ),
          },
        ]}
      />
      {pages > 1 && (
        <Pagination
          page={page}
          pageCount={pages}
          onChange={(value) =>
            change({
              ...query,
              execPagina: value === 1 ? undefined : String(value),
            })
          }
        />
      )}
    </section>
  );
}

export function ExecutionPanel({
  projectId,
  identity,
  editable,
  planState,
  suiteName,
  query,
  change,
}: WorkspaceProps) {
  const endpoint = executionEndpoint(projectId);
  const [sequence, setSequence] = useState<{
    key: string;
    items: QueueItem[];
  }>();
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [position, setPosition] = useState(0);
  const [busy, setBusy] = useState(false);
  const starting = useRef(false);
  const requests = useRef(new Map<string, string>());
  const visited = useRef(new Map<string, string>());
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState<QueueItem>();
  const execution = query.execucao;
  const selectionKey = [projectId, query.plano, query.suite].join(':');
  const sequenceItems =
    sequence?.key === selectionKey && query.aba !== 'resultados'
      ? sequence.items
      : [];
  const canStart = editable && (!query.plano || planState === 'IN_PROGRESS');
  const view = query.aba ?? 'executar';
  const params = new URLSearchParams();
  if (query.plano) params.set('planId', query.plano);
  if (query.suite) params.set('suiteId', query.suite);
  const workspace = endpoint + '/workspace' + (params.size ? '?' + params : '');
  const open = (id: string) => change({ ...query, execucao: id });

  async function start(row: QueueItem, index = 0) {
    if (starting.current) return;
    starting.current = true;
    setMessage('');
    setBusy(true);
    try {
      if (row.activeId) {
        visited.current.set(rowId(row), row.activeId);
        setPosition(index);
        open(row.activeId);
        return;
      }
      const id = rowId(row);
      const requestId = requests.current.get(id) ?? crypto.randomUUID();
      requests.current.set(id, requestId);
      // The same request ID is kept after an uncertain response.
      const attempt = await mutate<Attempt>('POST', endpoint, {
        requestId,
        caseId: row.caseId,
        itemId: row.itemId ?? undefined,
        suiteId: query.suite ?? row.suiteId ?? undefined,
      });
      requests.current.delete(id);
      visited.current.set(id, attempt.id);
      setPosition(index);
      window.dispatchEvent(new Event('qa:execution-changed'));
      open(attempt.id);
    } catch (error) {
      const status = statusOf(error);
      if (status === 409) {
        setMessage(
          'Não foi possível iniciar. Se você tem um cronômetro ativo, abra-o pelo cabeçalho e pause a execução antes de tentar novamente. Confira também a disponibilidade do cenário.',
        );
      } else setMessage(failureMessage(status));
    } finally {
      starting.current = false;
      setBusy(false);
    }
  }

  async function visit(index: number) {
    const row = sequenceItems[index];
    if (!row || starting.current) return;
    const existing = visited.current.get(rowId(row));
    if (existing) {
      setPosition(index);
      open(existing);
      return;
    }
    await start(row, index);
  }

  if (execution) {
    return (
      <div className="qa-stack">
        {message && (
          <Alert tone="error" live="polite">
            {message}
          </Alert>
        )}
        <Resource<Attempt> path={endpoint + '/' + execution}>
          {(attempt) => (
            <ExecutionRunner
              key={attempt.id}
              initial={attempt}
              endpoint={endpoint}
              projectId={projectId}
              identityId={identity.id}
              writable={editable}
              close={() => change({ ...query, execucao: undefined })}
              previous={
                sequenceItems.length > 0 && position > 0 && !busy
                  ? () => void visit(position - 1)
                  : undefined
              }
              next={
                position + 1 < sequenceItems.length && !busy
                  ? () => void visit(position + 1)
                  : undefined
              }
            />
          )}
        </Resource>
      </div>
    );
  }

  return (
    <div className="qa-stack">
      {message && (
        <Alert tone="error" live="polite">
          {message}
        </Alert>
      )}
      <Resource<ExecutionWorkspace> path={workspace}>
        {({ items, metrics, suiteMetrics }) =>
          view === 'resultados' ? (
            <>
              {query.plano ? (
                <>
                  <Results
                    metrics={suiteMetrics ?? metrics}
                    validatedCoverage={metrics.validatedCoverage}
                    suiteName={suiteName}
                  />
                  <CaseResults items={items} history={setHistory} />
                </>
              ) : (
                <h2>Histórico de execuções do projeto</h2>
              )}
              <AttemptTable
                endpoint={endpoint}
                filters={{ planId: query.plano, suiteId: query.suite }}
                open={open}
              />
            </>
          ) : (
            <>
              {query.plano && <Counts metrics={suiteMetrics ?? metrics} />}
              <Queue
                key={[query.plano, query.suite].join(':')}
                rows={items}
                query={query}
                change={change}
                editable={canStart}
                busy={busy}
                groupSize={sequenceItems.length}
                selected={selections[selectionKey] ?? []}
                select={(id, checked) =>
                  setSelections((before) => {
                    const selected = before[selectionKey] ?? [];
                    return {
                      ...before,
                      [selectionKey]: checked
                        ? [...selected, id]
                        : selected.filter((value) => value !== id),
                    };
                  })
                }
                start={(row) => {
                  visited.current.clear();
                  setSequence(undefined);
                  void start(row);
                }}
                startGroup={(rows) => {
                  const first = rows[0];
                  if (!first) return;
                  visited.current.clear();
                  setSequence({ key: selectionKey, items: rows });
                  void start(first);
                }}
                open={(id) => {
                  setSequence(undefined);
                  open(id);
                }}
                history={setHistory}
              />
            </>
          )
        }
      </Resource>
      {history && (
        <Dialog
          open
          title={'Tentativas de ' + history.code}
          onOpenChange={(value) => {
            if (!value) setHistory(undefined);
          }}
        >
          <AttemptTable
            endpoint={endpoint}
            filters={
              history.itemId
                ? { itemId: history.itemId }
                : { caseId: history.caseId }
            }
            open={(id) => {
              setHistory(undefined);
              setSequence(undefined);
              open(id);
            }}
          />
        </Dialog>
      )}
    </div>
  );
}
