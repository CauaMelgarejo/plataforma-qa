'use client';

import { StatusIndicator } from '@/components/feedback/states';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  ChartNoAxesColumn,
  ChevronDown,
  ChevronRight,
  ListChecks,
  Play,
} from 'lucide-react';
import { EmptyState } from '@/components/feedback/states';
import { FormField } from '@/components/forms/fields';
import { Dialog } from '@/components/ui/overlays';
import { Button, Link, Select } from '@/components/ui/primitives';
import { DataTable } from '@/components/data/table';
import { Shell, showDate } from '@/features/identity/common';
import type { Identity } from '@/features/identity/types';
import {
  ActionForm,
  Field,
  Listing,
  Resource,
  text,
} from '@/features/projects/resources';
import {
  baseFor,
  centerContext,
  centerUrl,
  planLabels,
  type CenterQuery,
  type CenterTab,
  type HistoryItem,
  type Plan,
  type PlanDetails,
  type PlanState,
  type PlansPage,
} from './center-model';
import { SuiteControls, SuiteTree } from './center-suites';
import { CenterCases, CenterPage } from './center-cases';
import { executionEndpoint, type ExecutionWorkspace } from './execution-model';
import { ExecutionPanel } from './execution-workspace';

type ProjectOption = { id: string; name: string; state: 'ACTIVE' | 'ARCHIVED' };

function planCount(count: number) {
  return count === 1 ? '1 plano' : count + ' planos';
}

const modeTabs = [
  { id: 'definir', label: 'Definir', Icon: ListChecks },
  { id: 'executar', label: 'Executar', Icon: Play },
  { id: 'resultados', label: 'Resultados', Icon: ChartNoAxesColumn },
] as const;

function CenterModeTabs({
  query,
  change,
}: {
  query: CenterQuery;
  change: (query: CenterQuery) => void;
}) {
  const current = query.aba ?? 'definir';
  function select(id: CenterTab | 'definir') {
    change({
      ...query,
      aba: id === 'definir' ? undefined : id,
      execucao: undefined,
      cenario: undefined,
    });
  }
  return (
    <div className="ds-tabs" role="tablist" aria-label="Central de Testes">
      {modeTabs.map(({ id, label, Icon }, index) => (
        <button
          type="button"
          key={id}
          id={'qa-center-tab-' + id}
          role="tab"
          tabIndex={current === id ? 0 : -1}
          aria-selected={current === id}
          aria-controls="qa-center-panel"
          onClick={() => select(id)}
          onKeyDown={(event) => {
            const target =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? modeTabs.length - 1
                  : event.key === 'ArrowLeft'
                    ? (index + modeTabs.length - 1) % modeTabs.length
                    : event.key === 'ArrowRight'
                      ? (index + 1) % modeTabs.length
                      : undefined;
            if (target === undefined) return;
            event.preventDefault();
            const destination = modeTabs[target]!.id;
            document.getElementById('qa-center-tab-' + destination)?.focus();
            select(destination);
          }}
        >
          <Icon size={16} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

const planActions: Partial<
  Record<
    PlanState,
    { label: string; target: PlanState; requiresReason?: boolean }
  >
> = {
  DRAFT: { label: 'Iniciar plano', target: 'IN_PROGRESS' },
  IN_PROGRESS: { label: 'Concluir plano', target: 'COMPLETED' },
  COMPLETED: {
    label: 'Reabrir plano',
    target: 'IN_PROGRESS',
    requiresReason: true,
  },
};

function ProjectPicker({
  project,
  openProject,
}: {
  project?: ProjectOption;
  openProject: (id: string) => void;
}) {
  const [state, setState] = useState(project?.state ?? 'ACTIVE');
  return (
    <div className="qa-stack">
      <Listing<ProjectOption> path="/projects" filters={{ state }}>
        {(projects) => (
          <FormField label="Projeto">
            {(props) => (
              <Select
                {...props}
                value={project?.id ?? ''}
                onChange={(event) => openProject(event.target.value)}
              >
                <option value="">Selecione um projeto</option>
                {project &&
                  !projects.some((item) => item.id === project.id) && (
                    <option value={project.id}>{project.name}</option>
                  )}
                {projects.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        )}
      </Listing>
      <Button
        size="sm"
        variant="ghost"
        onClick={() =>
          setState((previous) =>
            previous === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE',
          )
        }
      >
        {state === 'ACTIVE'
          ? 'Listar projetos arquivados'
          : 'Listar projetos ativos'}
      </Button>
    </div>
  );
}

function PlanEditor({
  path,
  plan,
  onClose,
  after,
}: {
  path: string;
  plan?: Plan;
  onClose: () => void;
  after: (response: unknown) => void;
}) {
  return (
    <Dialog
      open
      title={plan ? 'Editar plano' : 'Novo plano'}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <ActionForm
        method={plan ? 'PATCH' : 'POST'}
        path={path}
        label={plan ? 'Salvar plano' : 'Criar plano'}
        after={(response) => {
          after(response);
          onClose();
        }}
        build={(data) => ({
          name: text(data, 'name'),
          description: text(data, 'description'),
          ...(plan ? { expectedRevision: plan.revision } : {}),
        })}
      >
        <Field
          name="name"
          label="Nome do plano"
          required
          value={plan?.name}
          maxLength={120}
        />
        <Field
          name="description"
          label="Descrição"
          multiline
          value={plan?.description ?? ''}
          maxLength={1000}
        />
      </ActionForm>
    </Dialog>
  );
}

function PlanActions({
  plan,
  endpoint,
  projectId,
  refresh,
}: {
  plan: PlanDetails;
  endpoint: string;
  projectId: string;
  refresh: () => void;
}) {
  const [action, setAction] = useState<'edit' | 'state' | 'archive'>();
  const transition = planActions[plan.state];
  const next =
    action === 'archive'
      ? { label: 'Arquivar plano', target: 'ARCHIVED', requiresReason: false }
      : transition;
  return (
    <>
      <div className="qa-actions">
        {(plan.state === 'DRAFT' || plan.state === 'IN_PROGRESS') && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setAction('edit')}
          >
            Editar plano
          </Button>
        )}
        {transition && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setAction('state')}
          >
            {transition.label}
          </Button>
        )}
        {plan.state !== 'ARCHIVED' && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setAction('archive')}
          >
            Arquivar plano
          </Button>
        )}
      </div>
      {action === 'edit' && (
        <PlanEditor
          path={endpoint}
          plan={plan}
          onClose={() => setAction(undefined)}
          after={refresh}
        />
      )}
      {action && action !== 'edit' && next && (
        <Dialog
          open
          title={next.label}
          onOpenChange={(open) => {
            if (!open) setAction(undefined);
          }}
        >
          <ActionForm
            method="POST"
            path={endpoint + '/state'}
            label={'Confirmar ' + next.label.toLocaleLowerCase('pt-BR')}
            after={() => {
              refresh();
              setAction(undefined);
            }}
            build={(data) => ({
              expectedRevision: plan.revision,
              state: next.target,
              reason: text(data, 'reason') || undefined,
            })}
          >
            <p>
              O plano “{plan.name}” passará para{' '}
              {planLabels[next.target as PlanState].toLocaleLowerCase('pt-BR')}.
            </p>
            {next.requiresReason && (
              <Field
                name="reason"
                label="Justificativa"
                multiline
                required
                maxLength={1000}
              />
            )}
            {next.target === 'COMPLETED' && (
              <Resource<ExecutionWorkspace>
                path={
                  executionEndpoint(projectId) + '/workspace?planId=' + plan.id
                }
                placeholder={() => (
                  <Field
                    name="reason"
                    label="Justificativa de encerramento"
                    multiline
                    maxLength={1000}
                  />
                )}
              >
                {({ metrics }) => (
                  <Field
                    name="reason"
                    label="Justificativa de encerramento"
                    multiline
                    required={metrics.pending > 0 || metrics.blocked > 0}
                    maxLength={1000}
                  />
                )}
              </Resource>
            )}
          </ActionForm>
        </Dialog>
      )}
    </>
  );
}

function History({
  endpoint,
  query,
  revision,
}: {
  endpoint: string;
  query: CenterQuery;
  revision: string;
}) {
  return (
    <section className="qa-stack">
      <div className="qa-center-section-heading">
        <h2>Histórico do plano</h2>
        <Link href={centerUrl(centerContext(query))}>
          Voltar ao planejamento
        </Link>
      </div>
      <CenterPage<HistoryItem>
        endpoint={endpoint + '/history'}
        query={query}
        revision={revision}
      >
        {(items) => (
          <DataTable
            caption="Eventos do plano"
            rows={items}
            rowKey={(event) => event.id}
            columns={[
              {
                id: 'date',
                header: 'Data',
                cell: (event) => showDate(event.occurredAt),
              },
              {
                id: 'action',
                header: 'Alteração',
                cell: (event) => actionName(event.action),
              },
              {
                id: 'actor',
                header: 'Responsável',
                cell: (event) => event.actor ?? '—',
              },
              {
                id: 'details',
                header: 'Contexto',
                cell: (event) => historyContext(event.metadata),
              },
            ]}
          />
        )}
      </CenterPage>
    </section>
  );
}

function actionName(action: string) {
  const names: Record<string, string> = {
    'test-plan.created': 'Cadastro do plano',
    'test-plan.updated': 'Edição do plano',
    'test-plan.state.changed': 'Mudança de estado do plano',
    'test-plan.suite.created': 'Cadastro de suíte',
    'test-plan.suite.updated': 'Edição de suíte',
    'test-plan.suite.moved': 'Movimentação de suíte',
    'test-plan.suite.archived': 'Arquivamento de suíte',
    'test-plan.suite.cases.changed': 'Alteração de cenários da suíte',
    'test-plan.suite.case.created': 'Criação de cenário na suíte',
  };
  return names[action] ?? 'Alteração no planejamento';
}

function historyContext(metadata?: Record<string, unknown>) {
  if (!metadata) return '—';
  const stateLabel = (value: unknown) =>
    typeof value === 'string' && Object.hasOwn(planLabels, value)
      ? planLabels[value as PlanState]
      : value;
  const from = stateLabel(metadata.before);
  const to = stateLabel(metadata.after);
  const change =
    typeof from === 'string' && typeof to === 'string'
      ? from + ' → ' + to
      : undefined;
  return (
    [metadata.suiteName, metadata.name, change, metadata.reason]
      .filter(
        (entry): entry is string => typeof entry === 'string' && Boolean(entry),
      )
      .join(' · ') || '—'
  );
}

function PlanWorkspace({
  plan,
  project,
  query,
  editable,
  identity,
  change,
  refresh,
}: {
  plan: PlanDetails;
  project: ProjectOption;
  query: CenterQuery;
  editable: boolean;
  identity: Identity;
  change: (query: CenterQuery) => void;
  refresh: () => void;
}) {
  const [treeOpen, setTreeOpen] = useState(true);
  const selectedSuite = plan.suites.find(({ id }) => id === query.suite);
  const endpoint = baseFor(project.id) + '/' + plan.id;
  const library = query.view === 'biblioteca';
  const suitePath =
    selectedSuite && endpoint + '/suites/' + selectedSuite.id + '/cases';
  const managing =
    editable && (plan.state === 'DRAFT' || plan.state === 'IN_PROGRESS');
  const context = {
    projeto: project.id,
    plano: plan.id,
    suite: selectedSuite?.id,
  };
  const restrictedQuery = { ...query, ...context };
  return (
    <div className="qa-stack">
      <section className="qa-center-plan-heading">
        <div>
          <h2>{plan.name}</h2>
          {plan.description && <p>{plan.description}</p>}
        </div>
        <StatusIndicator
          tone={plan.state === 'IN_PROGRESS' ? 'success' : 'neutral'}
        >
          {planLabels[plan.state]}
        </StatusIndicator>
        <div className="qa-actions">
          <Link href={centerUrl({ ...context, view: 'historico' })}>
            Histórico do plano
          </Link>
          {editable && (
            <PlanActions
              plan={plan}
              endpoint={endpoint}
              projectId={project.id}
              refresh={refresh}
            />
          )}
        </div>
      </section>
      {!query.execucao && (
        <dl className="qa-center-summary">
          <div>
            <dt>Suítes</dt>
            <dd>{plan.suiteCount}</dd>
          </div>
          <div>
            <dt>Cenários distintos planejados</dt>
            <dd>{plan.plannedCount}</dd>
          </div>
          <div>
            <dt>Associações</dt>
            <dd>{plan.associationCount}</dd>
          </div>
        </dl>
      )}
      <CenterModeTabs query={restrictedQuery} change={change} />
      <div
        id="qa-center-panel"
        role="tabpanel"
        aria-labelledby={'qa-center-tab-' + (query.aba ?? 'definir')}
        className="qa-center-workarea"
        data-tree-open={treeOpen}
      >
        <aside className="qa-center-suites" aria-label="Suítes do plano">
          <div className="qa-center-section-heading">
            <h2>Suítes</h2>
            <Button
              size="sm"
              variant="secondary"
              aria-expanded={treeOpen}
              aria-controls="qa-center-suite-panel"
              onClick={() => setTreeOpen(!treeOpen)}
            >
              {treeOpen ? (
                <ChevronDown size={16} aria-hidden="true" />
              ) : (
                <ChevronRight size={16} aria-hidden="true" />
              )}
              {treeOpen ? 'Recolher árvore' : 'Expandir árvore'}
            </Button>
          </div>
          <div id="qa-center-suite-panel" hidden={!treeOpen}>
            <Link
              className="qa-center-all-suites"
              aria-current={!selectedSuite && !query.view ? 'page' : undefined}
              href={centerUrl({
                ...restrictedQuery,
                suite: undefined,
                cenario: undefined,
                execucao: undefined,
                execPagina: undefined,
                view: undefined,
                cursor: undefined,
              })}
            >
              <ListChecks size={16} aria-hidden="true" />
              Todas as suítes
            </Link>
            <SuiteTree suites={plan.suites} query={restrictedQuery} />
            {managing && !query.aba && (
              <SuiteControls
                endpoint={endpoint}
                plan={plan}
                suite={selectedSuite}
                refresh={refresh}
              />
            )}
          </div>
          <Link
            className="qa-center-library-link"
            href={centerUrl({
              ...context,
              view: 'biblioteca',
            })}
          >
            <BookOpen size={16} aria-hidden="true" />
            Biblioteca de cenários
          </Link>
        </aside>
        <div className="qa-center-main qa-center-workspace-panel">
          {query.aba ? (
            <ExecutionPanel
              projectId={project.id}
              identity={identity}
              editable={editable}
              planState={plan.state}
              suiteName={selectedSuite?.name}
              query={restrictedQuery}
              change={change}
            />
          ) : query.view === 'historico' ? (
            <History
              endpoint={endpoint}
              query={restrictedQuery}
              revision={plan.revision}
            />
          ) : (
            <section className="qa-stack">
              <CenterCases
                key={(library ? 'library' : 'suite') + (suitePath ?? '')}
                projectId={project.id}
                query={restrictedQuery}
                endpoint={
                  library
                    ? baseFor(project.id) + '/library'
                    : (suitePath ?? endpoint + '/cases')
                }
                revision={plan.revision}
                suitePath={suitePath}
                suiteName={selectedSuite?.name}
                contextLabel={[project.name, plan.name, selectedSuite?.name]
                  .filter(Boolean)
                  .join(' / ')}
                canCreateCase={
                  selectedSuite
                    ? managing && !selectedSuite.archived
                    : library && editable
                }
                canEdit={editable}
                canChangeLinks={
                  managing && Boolean(selectedSuite && !selectedSuite.archived)
                }
                refreshPlan={refresh}
              />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function ProjectWorkspace({
  project,
  query,
  identity,
  change,
}: {
  project: ProjectOption;
  query: CenterQuery;
  identity: Identity;
  change: (query: CenterQuery) => void;
}) {
  const [create, setCreate] = useState(false);
  const [revision, setRevision] = useState(0);
  const base = baseFor(project.id);
  const editable = identity.role === 'QA' && project.state === 'ACTIVE';
  const context = {
    projeto: project.id,
    plano: query.plano,
    suite: query.suite,
  };
  const refreshPlans = () => setRevision((current) => current + 1);
  return (
    <>
      <div className="qa-center-selectors">
        <ProjectPicker
          project={project}
          openProject={(projeto) => change({ projeto })}
        />
        <Listing<Plan> path={base} revision={revision}>
          {(plans, _refresh, response) => (
            <div className="qa-stack">
              <FormField label="Plano de teste">
                {(props) => (
                  <Select
                    {...props}
                    value={query.plano ?? ''}
                    onChange={(event) =>
                      change({
                        projeto: project.id,
                        plano: event.target.value,
                        aba: query.aba,
                      })
                    }
                  >
                    <option value="">Selecione um plano</option>
                    {query.plano &&
                      !plans.some(({ id }) => id === query.plano) && (
                        <option value={query.plano}>Plano atual</option>
                      )}
                    {plans.map(({ id, name, state }) => (
                      <option key={id} value={id}>
                        {name} · {planLabels[state]}
                      </option>
                    ))}
                  </Select>
                )}
              </FormField>
              <span className="qa-center-count">
                {planCount(
                  (response as PlansPage | undefined)?.totalCount ??
                    plans.length,
                )}
              </span>
            </div>
          )}
        </Listing>
        <div className="qa-actions">
          {editable && (
            <Button onClick={() => setCreate(true)}>Novo plano</Button>
          )}
          {!query.plano && (
            <Link href={centerUrl({ ...context, view: 'biblioteca' })}>
              Biblioteca de cenários
            </Link>
          )}
        </div>
      </div>
      {query.plano ? (
        <Resource<PlanDetails> path={base + '/' + query.plano}>
          {(plan, refresh) => (
            <PlanWorkspace
              key={plan.id}
              plan={plan}
              project={project}
              query={query}
              editable={editable}
              identity={identity}
              change={change}
              refresh={() => {
                refresh();
                refreshPlans();
              }}
            />
          )}
        </Resource>
      ) : (
        <>
          <CenterModeTabs query={query} change={change} />
          <div
            id="qa-center-panel"
            role="tabpanel"
            aria-labelledby={'qa-center-tab-' + (query.aba ?? 'definir')}
          >
            {query.aba ? (
              <ExecutionPanel
                projectId={project.id}
                identity={identity}
                editable={editable}
                query={query}
                change={change}
              />
            ) : query.view === 'biblioteca' ? (
              <CenterCases
                projectId={project.id}
                query={{ ...query, projeto: project.id }}
                endpoint={base + '/library'}
                canCreateCase={editable}
                canChangeLinks={false}
                contextLabel={project.name}
              />
            ) : (
              <EmptyState
                title="Selecione um plano"
                description="Escolha um plano para consultar suas suítes."
              />
            )}
          </div>
        </>
      )}
      {create && (
        <PlanEditor
          path={base}
          onClose={() => setCreate(false)}
          after={(result) => {
            refreshPlans();
            const id = (result as { id?: string } | undefined)?.id;
            if (id) change({ projeto: project.id, plano: id });
          }}
        />
      )}
    </>
  );
}

export function TestCenter({
  identity,
  query,
}: {
  identity: Identity;
  query: CenterQuery;
}) {
  const router = useRouter();
  const change = (next: CenterQuery) => router.push(centerUrl(next));
  return (
    <Shell
      title="Central de Testes"
      description="Organize planos, suítes e cenários do projeto."
      identity={identity}
      projectContext="page"
    >
      <div className="qa-center qa-stack">
        {query.projeto ? (
          <Resource<ProjectOption>
            path={'/projects/' + query.projeto}
            placeholder={(state) => (
              <>
                <ProjectPicker openProject={(projeto) => change({ projeto })} />
                {state}
              </>
            )}
          >
            {(project) => (
              <ProjectWorkspace
                key={project.id}
                project={project}
                query={query}
                identity={identity}
                change={change}
              />
            )}
          </Resource>
        ) : (
          <>
            <div className="qa-center-selectors">
              <ProjectPicker openProject={(projeto) => change({ projeto })} />
            </div>
            <EmptyState
              title="Selecione um projeto"
              description="Escolha um projeto para consultar planos e cenários."
            />
          </>
        )}
      </div>
    </Shell>
  );
}
