'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/data/table';
import { EmptyState } from '@/components/feedback/states';
import { Button, Checkbox, Link } from '@/components/ui/primitives';
import { Dialog } from '@/components/ui/overlays';
import { StatusIndicator } from '@/components/feedback/states';
import {
  casePriorities,
  caseStateLabel,
  caseStates,
  type Settings,
  type TestCase,
} from '@/features/cases/case-model';
import { CaseEditor } from '@/features/cases/case-editor';
import { CaseRequirements } from '@/features/cases/case-links';
import { CaseHistory, CaseOverview } from '@/features/cases/project-cases';
import type { Page } from '@/features/identity/types';
import type { ProjectModule } from '@/features/projects/project-tree';
import {
  ActionForm,
  Field,
  Resource,
  pagePath,
  text,
} from '@/features/projects/resources';
import {
  centerContext,
  centerUrl,
  type CenterQuery,
  type LibraryCase,
} from './center-model';

function RemoveSuiteCases({
  caseIds,
  label = 'Retirar da suíte',
  path,
  revision,
  after,
}: {
  caseIds: string[];
  label?: string;
  path: string;
  revision: string;
  after: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        {label}
      </Button>
      {open && (
        <Dialog open title="Retirar da suíte" onOpenChange={setOpen}>
          <ActionForm
            method="PUT"
            path={path}
            label="Confirmar retirada"
            build={(data) => ({
              expectedRevision: revision,
              caseIds,
              linked: false,
              reason: text(data, 'reason') || undefined,
            })}
            after={() => {
              setOpen(false);
              after();
            }}
          >
            <p>
              A retirada preserva os cenários, os vínculos com requisitos e o
              histórico de execução.
            </p>
            <Field
              name="reason"
              label="Justificativa (obrigatória se algum cenário já foi executado)"
              multiline
              maxLength={1000}
            />
          </ActionForm>
        </Dialog>
      )}
    </>
  );
}

function ContextCase({
  query,
  projectId,
  canCreateCase,
  canEdit,
  suitePath,
  revision,
  contextLabel,
  after,
}: {
  query: CenterQuery & { cenario: string };
  projectId: string;
  canCreateCase: boolean;
  canEdit: boolean;
  suitePath?: string;
  revision?: string;
  contextLabel?: string;
  after: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  const create = query.cenario === 'novo';
  const cancel = centerUrl({ ...query, cenario: undefined });
  const close = () => router.replace(cancel, { scroll: false });
  const projectApi = '/projects/' + projectId;
  const projectPage = '/projetos/' + projectId;
  const api = projectApi + '/cases';
  const path = api + '/' + query.cenario;
  return (
    <Dialog
      open
      wide
      title={
        create
          ? 'Novo cenário'
          : editing
            ? 'Editar cenário'
            : 'Cenário de teste'
      }
      description={contextLabel}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      {create ? (
        canCreateCase ? (
          <CaseEditor
            api={api}
            contextual={
              suitePath && revision ? { path: suitePath, revision } : undefined
            }
            cancel={cancel}
            after={() => {
              close();
              after();
            }}
          />
        ) : (
          <EmptyState title="Cadastro de cenários indisponível" />
        )
      ) : (
        <Resource<TestCase> path={path}>
          {(scenario, refresh) => {
            const writable = canEdit && scenario.state !== 'ARCHIVED';
            return (
              <div className="qa-stack">
                {editing && writable ? (
                  <CaseEditor
                    api={api}
                    scenario={scenario}
                    contextualEdit
                    cancel={cancel}
                    after={() => {
                      setEditing(false);
                      refresh();
                      after();
                    }}
                  />
                ) : (
                  <>
                    <CaseOverview
                      scenario={scenario}
                      page={projectPage}
                      contextual
                    />
                    <div className="qa-actions">
                      {writable && (
                        <Button onClick={() => setEditing(true)}>
                          Editar cenário
                        </Button>
                      )}
                      {writable && scenario.state === 'DRAFT' && (
                        <ActionForm
                          method="POST"
                          path={path + '/approve'}
                          label="Aprovar cenário"
                          confirm="Aprovar este cenário com os passos informados?"
                          build={() => ({
                            expectedRevision: scenario.revision,
                          })}
                          after={() => {
                            refresh();
                            after();
                          }}
                        />
                      )}
                      <Link
                        href={
                          projectPage +
                          '/cenarios/' +
                          scenario.id +
                          '?' +
                          new URLSearchParams({ retornoCentral: cancel })
                        }
                      >
                        Abrir detalhes no projeto
                      </Link>
                    </div>
                  </>
                )}
                <CaseRequirements
                  api={projectApi}
                  page={projectPage}
                  scenario={scenario}
                  editable={writable && !editing}
                  refresh={() => {
                    refresh();
                    after();
                  }}
                />
                <CaseHistory path={path} revision={scenario.revision} />
              </div>
            );
          }}
        </Resource>
      )}
    </Dialog>
  );
}

export function CenterPage<T>({
  endpoint,
  query,
  revision,
  filters,
  children,
}: {
  endpoint: string;
  query: CenterQuery;
  revision?: string;
  filters?: Record<string, string | undefined>;
  children: (items: T[], refresh: () => void) => ReactNode;
}) {
  const cursors = query.cursor ?? [];
  const params = new URLSearchParams();
  const cursor = cursors.at(-1);
  if (cursor) params.set('cursor', cursor);
  for (const [name, value] of Object.entries(filters ?? {}))
    if (value) params.set(name, value);
  return (
    <Resource<Page<T>>
      key={revision}
      path={params.size ? endpoint + '?' + params : endpoint}
    >
      {({ items, nextCursor }, refresh) => (
        <>
          {children(items, refresh)}
          {(cursors.length > 0 || nextCursor) && (
            <nav className="qa-actions qa-center-pager" aria-label="Paginação">
              {cursors.length > 0 && (
                <Link
                  href={centerUrl({ ...query, cursor: cursors.slice(0, -1) })}
                >
                  Anterior
                </Link>
              )}
              {nextCursor && (
                <Link
                  href={centerUrl({
                    ...query,
                    cursor: [...cursors, nextCursor],
                  })}
                >
                  Próxima
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </Resource>
  );
}

function ModuleField({
  projectId,
  moduleId,
}: {
  projectId: string;
  moduleId?: string;
}) {
  const [selected, setSelected] = useState(moduleId ?? '');
  const [ancestors, setAncestors] = useState<ProjectModule[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const path = '/projects/' + projectId + '/modules';
  const parent = ancestors.at(-1);
  return (
    <details className="qa-center-module">
      <summary>
        Módulo
        {selected && (
          <Resource<ProjectModule>
            path={path + '/' + selected}
            placeholder={() => null}
          >
            {(module) => <span>{module.name}</span>}
          </Resource>
        )}
      </summary>
      <input type="hidden" name="moduleId" value={selected} />
      <div className="qa-actions">
        <Button size="sm" variant="secondary" onClick={() => setSelected('')}>
          Todos os módulos
        </Button>
        {parent && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setAncestors((current) => current.slice(0, -1));
              setCursor(null);
            }}
          >
            Nível anterior
          </Button>
        )}
      </div>
      {parent && <p>{ancestors.map(({ name }) => name).join(' / ')}</p>}
      <Resource<Page<ProjectModule>>
        path={pagePath(path, cursor, { parentId: parent?.id })}
      >
        {({ items, nextCursor }) => (
          <>
            {items.map((module) => (
              <div key={module.id} className="qa-actions">
                <Button
                  size="sm"
                  variant="ghost"
                  aria-pressed={selected === module.id}
                  onClick={() => setSelected(module.id)}
                >
                  {module.name}
                </Button>
                {module.hasChildren && (
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={'Submódulos de ' + module.name}
                    onClick={() => {
                      setAncestors((current) => [...current, module]);
                      setCursor(null);
                    }}
                  >
                    Submódulos
                  </Button>
                )}
              </div>
            ))}
            {cursor && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setCursor(null)}
              >
                Primeira página de módulos
              </Button>
            )}
            {nextCursor && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setCursor(nextCursor)}
              >
                Mais módulos
              </Button>
            )}
          </>
        )}
      </Resource>
    </details>
  );
}

function CaseFilters({
  query,
  projectId,
  library,
}: {
  query: CenterQuery;
  projectId: string;
  library: boolean;
}) {
  const router = useRouter();
  return (
    <form
      className="qa-center-filters"
      data-library={library}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        router.push(
          centerUrl({
            ...centerContext(query),
            view: query.view,
            s: text(data, 's'),
            moduleId: text(data, 'moduleId'),
            classification: text(data, 'classification'),
            priority: text(data, 'priority'),
            complexity: text(data, 'complexity'),
            state: text(data, 'state'),
          }),
        );
      }}
    >
      <Field
        name="s"
        value={query.s}
        label="Buscar por código ou título"
        maxLength={120}
      />
      {library && (
        <>
          <ModuleField projectId={projectId} moduleId={query.moduleId} />
          <Resource<Settings>
            path={'/projects/' + projectId + '/cases/settings'}
          >
            {({ classifications, complexities }) => (
              <div className="qa-center-catalog-filters">
                <Field
                  name="classification"
                  label="Classificação"
                  value={query.classification}
                  options={[
                    { id: '', label: 'Todas' },
                    ...classifications.map(({ code, label }) => ({
                      id: code,
                      label,
                    })),
                  ]}
                  omitPlaceholder
                />
                <Field
                  name="complexity"
                  label="Complexidade"
                  value={query.complexity}
                  options={[
                    { id: '', label: 'Todas' },
                    ...complexities.map(({ value }) => ({
                      id: String(value),
                      label: String(value),
                    })),
                  ]}
                  omitPlaceholder
                />
              </div>
            )}
          </Resource>
        </>
      )}
      <Field
        name="priority"
        label="Prioridade"
        value={query.priority}
        options={[{ id: '', label: 'Todas' }, ...casePriorities]}
        omitPlaceholder
      />
      <Field
        name="state"
        label="Estado"
        value={query.state}
        options={[{ id: '', label: 'Todos' }, ...caseStates]}
        omitPlaceholder
      />
      <div className="qa-actions">
        <Button type="submit" variant="secondary">
          Filtrar
        </Button>
        {(query.s ||
          query.moduleId ||
          query.classification ||
          query.priority ||
          query.complexity ||
          query.state) && (
          <Link href={centerUrl({ ...centerContext(query), view: query.view })}>
            Limpar filtros
          </Link>
        )}
      </div>
    </form>
  );
}

export function CenterCases({
  query,
  projectId,
  endpoint,
  revision,
  suitePath,
  canCreateCase,
  canChangeLinks,
  canEdit = canCreateCase,
  contextLabel,
  suiteName,
  refreshPlan,
}: {
  query: CenterQuery;
  projectId: string;
  endpoint: string;
  revision?: string;
  suitePath?: string;
  canCreateCase: boolean;
  canChangeLinks: boolean;
  canEdit?: boolean;
  contextLabel?: string;
  suiteName?: string;
  refreshPlan?: () => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [version, setVersion] = useState(0);
  const library = query.view === 'biblioteca';
  const { s, moduleId, classification, priority, complexity, state } = query;
  const refreshCases = () => {
    setVersion((current) => current + 1);
    refreshPlan?.();
  };
  return (
    <>
      <div className="qa-center-section-heading">
        <div>
          <h2>
            {library
              ? 'Biblioteca de cenários'
              : (suiteName ?? 'Cenários do plano')}
          </h2>
          {!library && (
            <p className="qa-center-count">
              {suiteName
                ? 'Cenários associados diretamente a esta suíte.'
                : 'Selecione uma suíte para criar ou associar cenários.'}
            </p>
          )}
        </div>
        <div className="qa-actions">
          {library ? (
            <>
              {canCreateCase && (
                <Link
                  appearance="primary"
                  href={centerUrl({ ...query, cenario: 'novo' })}
                >
                  Novo cenário
                </Link>
              )}
              {query.suite && (
                <Link href={centerUrl(centerContext(query))}>
                  Voltar à suíte
                </Link>
              )}
            </>
          ) : (
            canChangeLinks && (
              <>
                <Link
                  appearance="secondary"
                  href={centerUrl({
                    ...centerContext(query),
                    view: 'biblioteca',
                  })}
                >
                  Adicionar cenários existentes
                </Link>
                <Link
                  appearance="primary"
                  href={centerUrl({ ...query, cenario: 'novo' })}
                >
                  Novo cenário
                </Link>
              </>
            )
          )}
        </div>
      </div>
      <CaseFilters
        key={JSON.stringify({
          s,
          moduleId,
          classification,
          priority,
          complexity,
          state,
        })}
        query={query}
        projectId={projectId}
        library={library}
      />
      {library &&
        canChangeLinks &&
        suitePath &&
        revision &&
        selected.size > 0 && (
          <ActionForm
            method="PUT"
            path={suitePath}
            label={'Adicionar selecionados (' + selected.size + ')'}
            after={() => {
              setSelected(new Set());
              refreshCases();
            }}
            build={() => ({
              expectedRevision: revision,
              caseIds: [...selected],
              linked: true,
            })}
          />
        )}
      {!library &&
        canChangeLinks &&
        suitePath &&
        revision &&
        selected.size > 0 && (
          <RemoveSuiteCases
            label={'Retirar selecionados (' + selected.size + ')'}
            caseIds={[...selected]}
            path={suitePath}
            revision={revision}
            after={() => {
              setSelected(new Set());
              refreshCases();
            }}
          />
        )}
      <CenterPage<LibraryCase>
        endpoint={endpoint}
        query={query}
        revision={(revision ?? '') + '-' + version}
        filters={
          library
            ? { s, moduleId, classification, priority, complexity, state }
            : { s, priority, state }
        }
      >
        {(items, refresh) =>
          !items.length ? (
            <EmptyState title="Nenhum cenário encontrado" />
          ) : (
            <DataTable
              caption={
                library
                  ? 'Cenários da biblioteca'
                  : suiteName
                    ? 'Cenários da suíte'
                    : 'Cenários planejados'
              }
              rows={items}
              rowKey={(scenario) => scenario.id}
              columns={[
                ...(canChangeLinks
                  ? [
                      {
                        id: 'select',
                        header: 'Selecionar',
                        cell: (scenario: LibraryCase) => (
                          <Checkbox
                            aria-label={'Selecionar ' + scenario.code}
                            checked={selected.has(scenario.id)}
                            disabled={library && scenario.state === 'ARCHIVED'}
                            onChange={(event) => {
                              const checked = event.target.checked;
                              setSelected((current) => {
                                const next = new Set(current);
                                if (checked) next.add(scenario.id);
                                else next.delete(scenario.id);
                                return next;
                              });
                            }}
                          />
                        ),
                      },
                    ]
                  : []),
                {
                  id: 'case',
                  header: 'Cenário',
                  isRowHeader: true,
                  cell: (scenario) => (
                    <Link href={centerUrl({ ...query, cenario: scenario.id })}>
                      {scenario.code} · {scenario.title}
                    </Link>
                  ),
                },
                {
                  id: 'priority',
                  header: 'Prioridade',
                  cell: (scenario) =>
                    casePriorities.find(({ id }) => id === scenario.priority)
                      ?.label ?? scenario.priority,
                },
                {
                  id: 'state',
                  header: 'Estado',
                  cell: (scenario) => (
                    <StatusIndicator
                      tone={
                        scenario.state === 'APPROVED' ? 'success' : 'neutral'
                      }
                    >
                      {caseStateLabel(scenario.state)}
                    </StatusIndicator>
                  ),
                },
                {
                  id: 'requirements',
                  header: 'Requisitos',
                  cell: (scenario) => scenario.requirementCount,
                },
                ...(!library && canChangeLinks && suitePath && revision
                  ? [
                      {
                        id: 'actions',
                        header: 'Ações',
                        cell: (scenario: LibraryCase) => (
                          <RemoveSuiteCases
                            caseIds={[scenario.id]}
                            path={suitePath}
                            revision={revision}
                            after={() => {
                              refresh();
                              refreshCases();
                            }}
                          />
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          )
        }
      </CenterPage>
      {query.cenario && (
        <ContextCase
          key={query.cenario}
          query={{ ...query, cenario: query.cenario }}
          projectId={projectId}
          suitePath={suitePath}
          revision={revision}
          canCreateCase={canCreateCase}
          canEdit={canEdit}
          contextLabel={contextLabel}
          after={refreshCases}
        />
      )}
    </>
  );
}
