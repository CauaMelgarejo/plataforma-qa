'use client';

import { DataTable } from '@/components/data/table';
import { StatusIndicator } from '@/components/feedback/states';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@/components/feedback/states';
import { Badge, Button, Card, Link } from '@/components/ui/primitives';
import { RequirementCaseLinks } from '@/features/cases/case-links';
import {
  formatCoverage,
  type CoverageSummary,
  type CoverageValue,
} from '@/features/cases/case-model';
import { showDate } from '@/features/identity/common';
import {
  rememberListPosition,
  RestoreListPosition,
} from '@/features/identity/list-position';
import { allowed, paths, stateLabel, type Project } from './project-pages';
import type { ProjectModule } from './project-tree';
import {
  ActionForm,
  Field,
  Listing,
  ProjectRecord,
  Resource,
  text,
} from './resources';

type Requirement = {
  id: string;
  code: string;
  title: string;
  description: string;
  moduleId?: string | null;
  moduleName?: string | null;
  priority: string;
  state: 'ACTIVE' | 'ARCHIVED';
  revision: string | number;
};
type Item = {
  id: string;
  title?: string | null;
  description: string;
  state: 'ACTIVE' | 'ARCHIVED';
};
type History = {
  id: string;
  actorId: string;
  actorName?: string;
  occurredAt: string;
  kind: string;
  previousValues?: Record<string, unknown>;
};
type TraceRow = Omit<Requirement, 'id'> & {
  requirementId: string;
  coverage: CoverageValue;
};
const priorities = [
  { id: 'LOW', label: 'Baixa' },
  { id: 'MEDIUM', label: 'Média' },
  { id: 'HIGH', label: 'Alta' },
  { id: 'CRITICAL', label: 'Crítica' },
];
const status = [
  { id: 'ACTIVE', label: 'Ativos' },
  { id: 'ARCHIVED', label: 'Arquivados' },
];

function priorityLabel(value: string) {
  return priorities.find((item) => item.id === value)?.label ?? value;
}

export function ModuleField({
  api,
  current,
}: {
  api: string;
  current?: string | null;
}) {
  const [parents, setParents] = useState<ProjectModule[]>([]);
  const [chosen, setChosen] = useState(current ?? '');
  const [selectedName, setSelectedName] = useState(
    current ? 'Módulo atual' : 'Diretamente no projeto',
  );
  const parent = parents.at(-1);
  return (
    <fieldset>
      <legend>Módulo associado (opcional)</legend>
      <input type="hidden" name="moduleId" value={chosen} />
      <p aria-live="polite">Selecionado: {selectedName}.</p>
      <div className="qa-actions">
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setChosen('');
            setSelectedName('Diretamente no projeto');
          }}
        >
          Sem módulo
        </Button>
        {parent && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setParents(parents.slice(0, -1))}
          >
            Voltar ao nível anterior
          </Button>
        )}
      </div>
      <Listing<ProjectModule>
        path={api + '/modules'}
        filters={{ state: 'ACTIVE', parentId: parent?.id }}
      >
        {(rows) => (
          <ul className="qa-project-list">
            {rows.map((node) => (
              <li key={node.id} className="qa-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setChosen(node.id);
                    setSelectedName(node.name);
                  }}
                >
                  Associar {node.name}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setParents([...parents, node])}
                >
                  Submódulos de {node.name}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Listing>
    </fieldset>
  );
}

function Fields({
  api,
  requirement,
}: {
  api: string;
  requirement?: Requirement;
}) {
  return (
    <>
      <Field name="title" label="Título" required value={requirement?.title} />
      <Field
        name="description"
        label="Descrição"
        multiline
        required
        value={requirement?.description}
      />
      <Field
        name="priority"
        label="Prioridade"
        required
        value={requirement?.priority ?? 'MEDIUM'}
        options={priorities}
      />
      <ModuleField api={api} current={requirement?.moduleId} />
    </>
  );
}

function requireFields(form: FormData) {
  return {
    title: text(form, 'title'),
    description: text(form, 'description'),
    priority: text(form, 'priority'),
    moduleId: text(form, 'moduleId') || null,
  };
}

function ItemFields({ item }: { item?: Item }) {
  return (
    <>
      <Field name="title" label="Título do item" value={item?.title ?? ''} />
      <Field
        name="description"
        label="Descrição do item"
        multiline
        required
        value={item?.description}
      />
    </>
  );
}

function ItemList({
  path,
  label,
  requirement,
  editable,
  refresh,
}: {
  path: string;
  label: string;
  requirement: Requirement;
  editable: boolean;
  refresh: () => void;
}) {
  const [state, setState] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [ordered, setOrdered] = useState<Item>();
  const revision = { expectedRequirementRevision: requirement.revision };
  function reorder(source: Item, anchor: string | null, label: string) {
    return (
      <ActionForm
        method="PUT"
        path={path + '/order'}
        label={label}
        after={() => {
          setOrdered(undefined);
          refresh();
        }}
        build={() => ({ ...revision, itemId: source.id, beforeId: anchor })}
      />
    );
  }
  function input(form: FormData) {
    return {
      ...revision,
      title: text(form, 'title') || null,
      description: text(form, 'description'),
    };
  }
  return (
    <section>
      <h3>{label}</h3>
      <div className="qa-actions">
        <Button
          variant="secondary"
          onClick={() => setState('ACTIVE')}
          aria-pressed={state === 'ACTIVE'}
        >
          Ativos
        </Button>
        <Button
          variant="secondary"
          onClick={() => setState('ARCHIVED')}
          aria-pressed={state === 'ARCHIVED'}
        >
          Arquivados
        </Button>
      </div>
      {editable && state === 'ACTIVE' && (
        <details>
          <summary>Adicionar item</summary>
          <ActionForm
            method="POST"
            path={path}
            label="Adicionar item"
            build={input}
            after={refresh}
          >
            <ItemFields />
          </ActionForm>
        </details>
      )}
      {editable && state === 'ACTIVE' && ordered && (
        <Card>
          <p>
            Selecione na lista a posição de destino do item{' '}
            {ordered.title ?? 'selecionado'}.
          </p>
          {reorder(ordered, null, 'Enviar ao fim da lista')}
          <Button variant="secondary" onClick={() => setOrdered(undefined)}>
            Cancelar ordenação
          </Button>
        </Card>
      )}
      <Listing<Item>
        path={path}
        filters={{ state }}
        revision={requirement.revision}
      >
        {(items) =>
          items.length ? (
            <ol className="qa-project-list">
              {items.map((item) => (
                <li key={item.id}>
                  <Card>
                    {item.title && <strong>{item.title}</strong>}
                    <p>{item.description}</p>
                    {editable && item.state === 'ACTIVE' && (
                      <details>
                        <summary>Editar item</summary>
                        <ActionForm
                          method="PATCH"
                          path={path + '/' + item.id}
                          label="Salvar item"
                          build={input}
                          after={refresh}
                        >
                          <ItemFields item={item} />
                        </ActionForm>
                      </details>
                    )}
                    {editable &&
                      item.state === 'ACTIVE' &&
                      (ordered?.id === item.id ? null : ordered ? (
                        reorder(ordered, item.id, 'Posicionar antes deste item')
                      ) : (
                        <Button
                          variant="secondary"
                          onClick={() => setOrdered(item)}
                        >
                          Ordenar item
                        </Button>
                      ))}
                    {editable && (
                      <ActionForm
                        method="POST"
                        path={
                          path +
                          '/' +
                          item.id +
                          (item.state === 'ACTIVE' ? '/archive' : '/reactivate')
                        }
                        label={
                          item.state === 'ACTIVE'
                            ? 'Arquivar item'
                            : 'Reativar item'
                        }
                        confirm="Confirmar esta alteração no item?"
                        build={() => revision}
                        after={refresh}
                      />
                    )}
                  </Card>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="Nenhum item nesta situação" />
          )
        }
      </Listing>
    </section>
  );
}

function RequirementDetail({
  project,
  id,
  returnTo,
}: {
  project: Project;
  id: string;
  returnTo: string;
}) {
  const { api, page } = paths(project.id);
  const path = api + '/requirements/' + encodeURIComponent(id);
  return (
    <>
      <Link className="qa-case-target" href={returnTo}>
        Voltar à lista
      </Link>
      <Resource<Requirement> path={path}>
        {(requirement, refresh) => {
          const archived = requirement.state === 'ARCHIVED';
          const editable = project.state === 'ACTIVE' && !archived;
          return (
            <>
              <Card>
                <h1 tabIndex={-1}>{requirement.title}</h1>
                <div className="qa-actions">
                  <span>{requirement.code}</span>
                  <Badge>{priorityLabel(requirement.priority)}</Badge>
                  <StatusIndicator>
                    {stateLabel(requirement.state)}
                  </StatusIndicator>
                </div>
                <p>{requirement.description}</p>
              </Card>
              {editable && allowed(project, 'prj.requirements.update') && (
                <details>
                  <summary>Editar requisito</summary>
                  <ActionForm
                    method="PATCH"
                    path={path}
                    label="Salvar requisito"
                    after={refresh}
                    build={(form) => ({
                      ...requireFields(form),
                      expectedRevision: requirement.revision,
                    })}
                  >
                    <Fields api={api} requirement={requirement} />
                  </ActionForm>
                </details>
              )}
              {project.state === 'ACTIVE' &&
                allowed(
                  project,
                  'prj.requirements.' + (archived ? 'reactivate' : 'archive'),
                ) && (
                  <ActionForm
                    method="POST"
                    path={path + (archived ? '/reactivate' : '/archive')}
                    label={
                      archived ? 'Reativar requisito' : 'Arquivar requisito'
                    }
                    confirm="Confirmar a alteração de situação do requisito?"
                    after={refresh}
                    build={() => ({ expectedRevision: requirement.revision })}
                  />
                )}
              <ItemList
                path={path + '/business-rules'}
                label="Regras de negócio"
                requirement={requirement}
                editable={
                  editable && allowed(project, 'prj.requirements.items.update')
                }
                refresh={refresh}
              />
              <ItemList
                path={path + '/acceptance-criteria'}
                label="Critérios de aceite"
                requirement={requirement}
                editable={
                  editable && allowed(project, 'prj.requirements.items.update')
                }
                refresh={refresh}
              />
              {allowed(project, 'prj.requirements.history.read') && (
                <details>
                  <summary>Histórico do requisito</summary>
                  <Listing<History>
                    path={path + '/history'}
                    revision={requirement.revision}
                  >
                    {(rows) =>
                      rows.length ? (
                        <ul>
                          {rows.map((event) => (
                            <li key={event.id}>
                              <p>
                                {showDate(event.occurredAt)} ·{' '}
                                {event.actorName ?? event.actorId} ·{' '}
                                {event.kind}
                              </p>
                              {event.previousValues && (
                                <details>
                                  <summary>Valores anteriores</summary>
                                  <pre>
                                    {JSON.stringify(
                                      event.previousValues,
                                      null,
                                      2,
                                    )}
                                  </pre>
                                </details>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <EmptyState title="Não há alterações no histórico" />
                      )
                    }
                  </Listing>
                </details>
              )}
              {allowed(project, 'case.read') && (
                <RequirementCaseLinks path={path} page={page} />
              )}
            </>
          );
        }}
      </Resource>
    </>
  );
}

export type RequirementSearch = {
  s: string;
  state: 'ACTIVE' | 'ARCHIVED';
  priority: string;
  matrix: boolean;
};

export function ProjectRequirements({
  project,
  parts,
  search,
  back,
}: {
  project: Project;
  parts: string[];
  search: RequirementSearch;
  back: string;
}) {
  const router = useRouter();
  const { api, page } = paths(project.id);
  const rules = api + '/requirements';
  const trace = parts[0] === 'rastreabilidade';
  const { state, priority, s } = search;
  const filter = { state, priority, s };
  const query = new URLSearchParams({ state });
  if (s) query.set('s', s);
  if (priority) query.set('priority', priority);
  if (back) query.set('voltar', back);
  const returnTo =
    page +
    (search.matrix ? '/rastreabilidade' : '/requisitos') +
    '?' +
    query.toString();
  const requirementList = page + '/requisitos';
  const listSection = trace ? '/rastreabilidade' : '/requisitos';
  const linkTo = (id: string) =>
    requirementList +
    '/' +
    id +
    '?' +
    query.toString() +
    (trace ? '&origem=matriz' : '');
  if (
    !trace &&
    parts[1] === 'novo' &&
    allowed(project, 'prj.requirements.create') &&
    project.state === 'ACTIVE'
  ) {
    return (
      <>
        <h1 tabIndex={-1}>Novo requisito</h1>
        <Link className="qa-case-target" href={returnTo}>
          Voltar a requisitos
        </Link>
        <ActionForm
          method="POST"
          path={rules}
          label="Criar requisito"
          editor
          build={requireFields}
          after={(value) => router.push(linkTo((value as Requirement).id))}
        >
          <Fields api={api} />
        </ActionForm>
      </>
    );
  }
  if (!trace && parts[1])
    return (
      <RequirementDetail project={project} id={parts[1]} returnTo={returnTo} />
    );
  return (
    <>
      <div className="qa-section-header">
        <div>
          <h1 tabIndex={-1}>
            {trace ? 'Matriz de rastreabilidade' : 'Requisitos'}
          </h1>
          {trace ? (
            <p>
              A cobertura conta requisitos ativos com pelo menos um cenário
              aprovado. A cobertura validada depende de resultados de execução.
            </p>
          ) : (
            <p>Consulte os requisitos do projeto e os cenários associados.</p>
          )}
        </div>
        {!trace &&
          project.state === 'ACTIVE' &&
          allowed(project, 'prj.requirements.create') && (
            <Link
              appearance="primary"
              href={linkTo('novo')}
              onClick={rememberListPosition}
            >
              Novo requisito
            </Link>
          )}
      </div>
      <form
        className="qa-form qa-filter-bar"
        aria-label="Filtros de requisitos"
        action={page + listSection}
        key={query.toString()}
      >
        {back && <input type="hidden" name="voltar" value={back} />}
        <Field name="s" label="Pesquisar requisito" type="search" value={s} />
        <Field name="state" label="Situação" options={status} value={state} />
        <Field
          name="priority"
          label="Prioridade"
          options={priorities}
          value={priority}
        />
        <div className="qa-actions">
          <Button type="submit" variant="secondary">
            Filtrar
          </Button>
        </div>
      </form>
      {trace ? (
        <Listing<TraceRow>
          path={rules + '/matrix'}
          filters={filter}
          rememberPage
        >
          {(rows, _refresh, data) => {
            const summary = data as CoverageSummary | undefined;
            return (
              <>
                <RestoreListPosition />
                {summary && (
                  <dl className="qa-matrix-summary">
                    <div>
                      <dt>Requisitos ativos nos filtros aplicados</dt>
                      <dd>{summary.activeRequirementCount}</dd>
                    </div>
                    <div>
                      <dt>Requisitos ativos com cenário aprovado</dt>
                      <dd>{summary.coveredRequirementCount ?? 'N/D'}</dd>
                    </div>
                    <div>
                      <dt>Cobertura de requisitos</dt>
                      <dd>{formatCoverage(summary.requirementCoverage)}</dd>
                    </div>
                    <div>
                      <dt>Cobertura validada</dt>
                      <dd>{formatCoverage(summary.validatedCoverage)}</dd>
                    </div>
                  </dl>
                )}
                {rows.length ? (
                  <DataTable
                    caption="Requisitos do projeto"
                    rows={rows}
                    rowKey={(row) => row.requirementId}
                    columns={[
                      {
                        id: 'record',
                        header: 'Código e título',
                        isRowHeader: true,
                        cell: (row) => (
                          <ProjectRecord
                            href={linkTo(row.requirementId)}
                            title={row.title}
                            code={row.code}
                          />
                        ),
                      },
                      {
                        id: 'module',
                        header: 'Módulo',
                        cell: (row) => row.moduleName ?? 'Sem módulo',
                      },
                      {
                        id: 'priority',
                        header: 'Prioridade',
                        cell: (row) => priorityLabel(row.priority),
                      },
                      {
                        id: 'state',
                        header: 'Situação',
                        cell: (row) => (
                          <StatusIndicator>
                            {stateLabel(row.state)}
                          </StatusIndicator>
                        ),
                      },
                      {
                        id: 'coverage',
                        header: 'Cobertura',
                        cell: (row) => formatCoverage(row.coverage),
                      },
                    ]}
                  />
                ) : (
                  <EmptyState title="Nenhum requisito na matriz" />
                )}
              </>
            );
          }}
        </Listing>
      ) : (
        <Listing<Requirement> path={rules} filters={filter} rememberPage>
          {(rows) =>
            rows.length ? (
              <>
                <RestoreListPosition />
                <DataTable
                  caption="Requisitos"
                  rows={rows}
                  rowKey={(row) => row.id}
                  columns={[
                    {
                      id: 'record',
                      header: 'Código e título',
                      isRowHeader: true,
                      cell: (row) => (
                        <ProjectRecord
                          href={linkTo(row.id)}
                          title={row.title}
                          code={row.code}
                        />
                      ),
                    },
                    {
                      id: 'module',
                      header: 'Módulo',
                      cell: (row) =>
                        row.moduleId ? 'Vinculado' : 'Sem módulo',
                    },
                    {
                      id: 'priority',
                      header: 'Prioridade',
                      cell: (row) => priorityLabel(row.priority),
                    },
                    {
                      id: 'state',
                      header: 'Situação',
                      cell: (row) => (
                        <StatusIndicator
                          tone={row.state === 'ACTIVE' ? 'success' : 'neutral'}
                        >
                          {stateLabel(row.state)}
                        </StatusIndicator>
                      ),
                    },
                  ]}
                />
              </>
            ) : (
              <EmptyState title="Nenhum requisito encontrado" />
            )
          }
        </Listing>
      )}
    </>
  );
}
