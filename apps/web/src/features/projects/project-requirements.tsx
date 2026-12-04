'use client';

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
import { allowed, paths, stateLabel, type Project } from './project-pages';
import type { ProjectModule } from './project-tree';
import { ActionForm, Field, Listing, Resource, text } from './resources';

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

function RequirementDetail({ project, id }: { project: Project; id: string }) {
  const { api, page } = paths(project.id);
  const path = api + '/requirements/' + encodeURIComponent(id);
  return (
    <>
      <Link href={page + '/requisitos'}>Voltar a requisitos</Link>
      <Resource<Requirement> path={path}>
        {(requirement, refresh) => {
          const archived = requirement.state === 'ARCHIVED';
          const editable = project.state === 'ACTIVE' && !archived;
          return (
            <>
              <Card>
                <h2>{requirement.title}</h2>
                <div className="qa-actions">
                  <span>{requirement.code}</span>
                  <Badge>{priorityLabel(requirement.priority)}</Badge>
                  <Badge>{stateLabel(requirement.state)}</Badge>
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

export function ProjectRequirements({
  project,
  parts,
}: {
  project: Project;
  parts: string[];
}) {
  const router = useRouter();
  const { api, page } = paths(project.id);
  const [state, setState] = useState('ACTIVE');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const rules = api + '/requirements';
  const trace = parts[0] === 'rastreabilidade';
  const filter = { state, priority, s: term };
  if (
    !trace &&
    parts[1] === 'novo' &&
    allowed(project, 'prj.requirements.create') &&
    project.state === 'ACTIVE'
  ) {
    return (
      <>
        <h2>Novo requisito</h2>
        <Link href={page + '/requisitos'}>Voltar a requisitos</Link>
        <ActionForm
          method="POST"
          path={rules}
          label="Criar requisito"
          build={requireFields}
          after={(value) =>
            router.push(page + '/requisitos/' + (value as Requirement).id)
          }
        >
          <Fields api={api} />
        </ActionForm>
      </>
    );
  }
  if (!trace && parts[1])
    return <RequirementDetail project={project} id={parts[1]} />;
  return (
    <>
      <h2>{trace ? 'Matriz de rastreabilidade' : 'Requisitos'}</h2>
      {trace ? (
        <p>Os requisitos arquivados ficam fora da base ativa.</p>
      ) : (
        project.state === 'ACTIVE' &&
        allowed(project, 'prj.requirements.create') && (
          <Link href={page + '/requisitos/novo'}>Novo requisito</Link>
        )
      )}
      <form
        className="qa-form"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setState(text(data, 'state') || 'ACTIVE');
          setPriority(text(data, 'priority'));
          setTerm(text(data, 's'));
          setSearch(text(data, 's'));
        }}
      >
        <Field name="s" label="Pesquisar requisito" value={search} />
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
        <Listing<TraceRow> path={rules + '/matrix'} filters={filter}>
          {(rows, _refresh, data) => {
            const summary = data as CoverageSummary | undefined;
            return (
              <>
                {summary && (
                  <dl>
                    <dt>Requisitos ativos nos filtros aplicados</dt>
                    <dd>{summary.activeRequirementCount}</dd>
                    <dt>Requisitos ativos com cenário aprovado</dt>
                    <dd>{summary.coveredRequirementCount ?? 'N/D'}</dd>
                    <dt>Cobertura de requisitos</dt>
                    <dd>{formatCoverage(summary.requirementCoverage)}</dd>
                    <dt>Cobertura validada</dt>
                    <dd>{formatCoverage(summary.validatedCoverage)}</dd>
                  </dl>
                )}
                {rows.length ? (
                  <div className="qa-table-wrap">
                    <table className="qa-project-matrix">
                      <caption>Requisitos do projeto</caption>
                      <thead>
                        <tr>
                          <th scope="col">Identificador</th>
                          <th scope="col">Título</th>
                          <th scope="col">Módulo</th>
                          <th scope="col">Prioridade</th>
                          <th scope="col">Situação</th>
                          <th scope="col">Cobertura</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row.requirementId}>
                            <td>{row.code}</td>
                            <td>
                              <Link
                                href={page + '/requisitos/' + row.requirementId}
                              >
                                {row.title}
                              </Link>
                            </td>
                            <td>{row.moduleName ?? 'Sem módulo'}</td>
                            <td>{priorityLabel(row.priority)}</td>
                            <td>{stateLabel(row.state)}</td>
                            <td>{formatCoverage(row.coverage)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState title="Nenhum requisito na matriz" />
                )}
              </>
            );
          }}
        </Listing>
      ) : (
        <Listing<Requirement> path={rules} filters={filter}>
          {(rows) =>
            rows.length ? (
              <ul className="qa-project-list">
                {rows.map((row) => (
                  <li key={row.id}>
                    <Card>
                      <div className="qa-actions">
                        <Link href={page + '/requisitos/' + row.id}>
                          {row.title}
                        </Link>
                        <span>{row.code}</span>
                        <Badge>{priorityLabel(row.priority)}</Badge>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Nenhum requisito encontrado" />
            )
          }
        </Listing>
      )}
    </>
  );
}
