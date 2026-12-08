'use client';

import { DataTable } from '@/components/data/table';
import { StatusIndicator } from '@/components/feedback/states';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@/components/feedback/states';
import { Badge, Button, Card, Link } from '@/components/ui/primitives';
import { showDate } from '@/features/identity/common';
import {
  allowed,
  paths,
  type Project,
} from '@/features/projects/project-pages';
import {
  ActionForm,
  Field,
  Listing,
  Resource,
  pagePath,
  ProjectRecord,
} from '@/features/projects/resources';
import { CaseEditor } from './case-editor';
import { RestoreListPosition } from '@/features/identity/list-position';
import { CaseRequirements } from './case-links';
import {
  caseFormats,
  caseKeywords,
  casePriorities,
  caseQuery,
  caseStates,
  caseStateLabel,
  type CaseListPage,
  type CaseSearch,
  type TestCase,
} from './case-model';
import { CaseSettings } from './case-settings';

type History = {
  id: string;
  event: string;
  changes: Record<string, unknown>;
  occurredAt: string;
  actorId: string;
  revision: number | string;
};

const eventLabels: Record<string, string> = {
  created: 'Cenário criado',
  updated: 'Cenário editado',
  'format.changed': 'Formato do cenário alterado',
  approved: 'Cenário aprovado',
  archived: 'Cenário arquivado',
  reactivated: 'Cenário reativado',
  'requirement.linked': 'Requisito vinculado',
  'requirement.unlinked': 'Requisito desvinculado',
};

export function CaseHistory({
  path,
  revision,
}: {
  path: string;
  revision: string;
}) {
  return (
    <details>
      <summary>Histórico do cenário</summary>
      <Listing<History> path={path + '/history'} revision={revision}>
        {(rows) =>
          rows.length ? (
            <ol className="qa-list-rows qa-history">
              {rows.map((event) => (
                <li key={event.id} className="qa-record-row">
                  <p>
                    <strong>{eventLabels[event.event] ?? event.event}</strong>
                  </p>
                  <p>
                    {showDate(event.occurredAt)} · Revisão {event.revision}
                  </p>
                  <p>Autor: {event.actorId}</p>
                  <details>
                    <summary>Consultar campos registrados</summary>
                    <pre>{JSON.stringify(event.changes, null, 2)}</pre>
                  </details>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="Nenhuma alteração no histórico" />
          )
        }
      </Listing>
    </details>
  );
}

export function CaseOverview({
  scenario,
  page,
  contextual = false,
}: {
  scenario: TestCase;
  page: string;
  contextual?: boolean;
}) {
  return (
    <>
      <Card className="qa-case-content">
        {contextual ? (
          <h3>{scenario.title}</h3>
        ) : (
          <h1 tabIndex={-1}>{scenario.title}</h1>
        )}
        <div className="qa-actions">
          <span>{scenario.code}</span>
          <StatusIndicator>{caseStateLabel(scenario.state)}</StatusIndicator>
          <Badge>
            {caseFormats.find(({ id }) => id === scenario.format)?.label}
          </Badge>
        </div>
        <p className="qa-case-text">{scenario.description}</p>
        <dl className="qa-case-metadata">
          <dt>Classificação</dt>
          <dd>{scenario.classificationLabel}</dd>
          <dt>Prioridade</dt>
          <dd>
            {casePriorities.find(({ id }) => id === scenario.priority)?.label ??
              scenario.priority}
          </dd>
          <dt>Complexidade</dt>
          <dd>{scenario.complexity}</dd>
          <dt>Módulo</dt>
          <dd>
            {scenario.moduleId ? (
              <Link href={page + '/modulos'}>Na árvore de módulos</Link>
            ) : (
              'Sem módulo'
            )}
          </dd>
          <dt>Responsável</dt>
          <dd>{scenario.responsibleId ?? 'Sem responsável'}</dd>
          <dt>Autor</dt>
          <dd>{scenario.createdById}</dd>
          <dt>Criado em</dt>
          <dd>{showDate(scenario.createdAt)}</dd>
          <dt>Atualizado em</dt>
          <dd>{showDate(scenario.updatedAt)}</dd>
          {scenario.preconditions && (
            <>
              <dt>Pré-condições</dt>
              <dd className="qa-case-text">{scenario.preconditions}</dd>
            </>
          )}
          {scenario.testData && (
            <>
              <dt>Massa de teste textual</dt>
              <dd className="qa-case-text">{scenario.testData}</dd>
            </>
          )}
        </dl>
      </Card>
      <section aria-label="Passos de teste">
        <h3>Passos de teste</h3>
        {scenario.steps.length ? (
          <ol className="qa-project-list">
            {scenario.steps.map((step, index) => (
              <li key={step.id}>
                <Card
                  heading={'Passo ' + (index + 1)}
                  headingLevel={4}
                  className="qa-case-content"
                >
                  {scenario.format === 'TRADITIONAL' ? (
                    <>
                      <p className="qa-case-text">
                        <strong>Ação:</strong> {step.action || 'Pendente'}
                      </p>
                      <p className="qa-case-text">
                        <strong>Resultado esperado:</strong>{' '}
                        {step.expected || 'Pendente'}
                      </p>
                    </>
                  ) : (
                    <p className="qa-case-text">
                      <strong>
                        {caseKeywords.find(({ id }) => id === step.keyword)
                          ?.label ?? 'Palavra-chave pendente'}
                      </strong>{' '}
                      {step.text || 'Texto pendente'}
                    </p>
                  )}
                </Card>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState title="Nenhum passo registrado" />
        )}
      </section>
    </>
  );
}

function CaseDetail({
  project,
  id,
  edit,
  search,
  back,
}: {
  project: Project;
  id: string;
  edit: boolean;
  search: CaseSearch;
  back: string;
}) {
  const router = useRouter();
  const { api, page } = paths(project.id);
  const path = api + '/cases/' + encodeURIComponent(id);
  const listPage = page + '/cenarios';
  const query = caseQuery(search, back);
  const detailPage = listPage + '/' + encodeURIComponent(id);
  const returnToList = search.centerBack ?? listPage + query;

  return (
    <>
      <Link
        className="qa-case-target"
        href={edit ? detailPage + query : returnToList}
      >
        {edit
          ? 'Voltar ao cenário'
          : search.centerBack
            ? 'Voltar à Central de Testes'
            : 'Voltar aos cenários'}
      </Link>
      <Resource<TestCase> path={path}>
        {(scenario, refresh) => {
          const writable =
            project.state === 'ACTIVE' && allowed(project, 'case.edit');
          const editable = writable && scenario.state !== 'ARCHIVED';
          if (edit)
            return editable ? (
              <>
                <h1 tabIndex={-1}>Editar cenário</h1>
                <CaseEditor
                  api={api + '/cases'}
                  scenario={scenario}
                  cancel={detailPage + query}
                  after={() => router.replace(detailPage + query)}
                />
              </>
            ) : (
              <EmptyState title="Este cenário está disponível para consulta" />
            );

          return (
            <>
              <CaseOverview scenario={scenario} page={page} />
              <div className="qa-actions qa-case-actions">
                {editable && (
                  <Link
                    className="qa-case-target"
                    href={detailPage + '/editar' + query}
                  >
                    Editar cenário
                  </Link>
                )}
                {writable && (
                  <>
                    {scenario.state === 'DRAFT' && (
                      <ActionForm
                        method="POST"
                        path={path + '/approve'}
                        label="Aprovar cenário"
                        confirm="Aprovar este cenário com os passos informados?"
                        build={() => ({ expectedRevision: scenario.revision })}
                        after={refresh}
                      />
                    )}
                    <ActionForm
                      method="POST"
                      secondary
                      path={
                        path +
                        (scenario.state === 'ARCHIVED'
                          ? '/reactivate'
                          : '/archive')
                      }
                      label={
                        scenario.state === 'ARCHIVED'
                          ? 'Reativar como Rascunho'
                          : 'Arquivar cenário'
                      }
                      confirm={
                        scenario.state === 'ARCHIVED'
                          ? 'Reativar este cenário como Rascunho?'
                          : 'Arquivar este cenário? Ele continuará disponível para consulta.'
                      }
                      build={() => ({ expectedRevision: scenario.revision })}
                      after={refresh}
                    />
                  </>
                )}
              </div>
              <CaseRequirements
                api={api}
                page={page}
                scenario={scenario}
                editable={editable}
                refresh={refresh}
              />
              <CaseHistory path={path} revision={scenario.revision} />
            </>
          );
        }}
      </Resource>
    </>
  );
}

export function ProjectCases({
  project,
  parts,
  search,
  back,
}: {
  project: Project;
  parts: string[];
  search: CaseSearch;
  back: string;
}) {
  const router = useRouter();
  const { api, page } = paths(project.id);
  const path = api + '/cases';
  const listPage = page + '/cenarios';
  const query = caseQuery(search, back);
  const writable = project.state === 'ACTIVE' && allowed(project, 'case.edit');
  const configurable =
    project.state === 'ACTIVE' && allowed(project, 'case.settings.manage');

  if (!allowed(project, 'case.read'))
    return <EmptyState title="Cenários indisponíveis" />;
  if (parts[1] === 'novo')
    return writable ? (
      <>
        <h1 tabIndex={-1}>Novo cenário</h1>
        <Link
          className="qa-case-target"
          href={search.centerBack ?? listPage + query}
        >
          {search.centerBack
            ? 'Voltar à Central de Testes'
            : 'Voltar aos cenários'}
        </Link>
        <CaseEditor
          api={path}
          cancel={search.centerBack ?? listPage + query}
          after={(value) => {
            const id = (value as TestCase).id;
            if (id) router.replace(listPage + '/' + id + query);
          }}
        />
      </>
    ) : (
      <EmptyState title="Cadastro de cenários indisponível" />
    );

  if (parts[1] === 'configuracoes')
    return configurable ? (
      <>
        <h1 tabIndex={-1}>Configurações de cenários</h1>
        <Link className="qa-case-target" href={listPage + query}>
          Voltar aos cenários
        </Link>
        <CaseSettings api={path} />
      </>
    ) : (
      <EmptyState title="Configurações de cenários indisponíveis" />
    );

  if (parts[1])
    return (
      <CaseDetail
        project={project}
        id={parts[1]}
        edit={parts[2] === 'editar'}
        search={search}
        back={back}
      />
    );

  return (
    <>
      <div className="qa-section-header">
        <div>
          <h1 tabIndex={-1}>Cenários de teste</h1>
          <p>
            Organize os testes do projeto e vincule os cenários aos requisitos
            que eles cobrem.
          </p>
        </div>
        <div className="qa-actions">
          {writable && (
            <Link appearance="primary" href={listPage + '/novo' + query}>
              Novo cenário
            </Link>
          )}
          {configurable && (
            <Link href={listPage + '/configuracoes' + query}>
              Configurações de cenários
            </Link>
          )}
        </div>
      </div>
      <form
        className="qa-form qa-filter-bar"
        aria-label="Filtros de cenários"
        action={listPage}
        key={search.s + ':' + search.state}
      >
        {back && <input type="hidden" name="voltar" value={back} />}
        <Field
          name="s"
          label="Buscar por título ou código"
          type="search"
          value={search.s}
          maxLength={120}
        />
        <Field
          name="state"
          label="Situação do cenário"
          value={search.state}
          options={[{ id: '', label: 'Todas as situações' }, ...caseStates]}
          omitPlaceholder
        />
        <Button type="submit" variant="secondary">
          Filtrar cenários
        </Button>
      </form>
      <Resource<CaseListPage>
        path={pagePath(path, search.cursors.at(-1) ?? null, {
          s: search.s,
          state: search.state,
        })}
      >
        {({ items, nextCursor }) => (
          <>
            <RestoreListPosition />
            {items.length ? (
              <DataTable
                caption="Cenários de teste"
                rows={items}
                rowKey={(scenario) => scenario.id}
                columns={[
                  {
                    id: 'record',
                    header: 'Código e título',
                    isRowHeader: true,
                    cell: (scenario) => (
                      <ProjectRecord
                        href={listPage + '/' + scenario.id + query}
                        title={scenario.title}
                        code={scenario.code}
                      />
                    ),
                  },
                  {
                    id: 'classification',
                    header: 'Classificação',
                    cell: (scenario) => scenario.classificationLabel,
                  },
                  {
                    id: 'format',
                    header: 'Formato',
                    cell: (scenario) =>
                      caseFormats.find(({ id }) => id === scenario.format)
                        ?.label,
                  },
                  {
                    id: 'state',
                    header: 'Situação',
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
                ]}
              />
            ) : (
              <EmptyState title="Nenhum cenário encontrado" />
            )}
            {(search.cursors.length > 0 || nextCursor) && (
              <nav
                className="qa-actions qa-pagination"
                aria-label="Paginação de cenários"
              >
                {search.cursors.length > 1 && (
                  <Link
                    href={
                      listPage + caseQuery({ ...search, cursors: [] }, back)
                    }
                  >
                    Primeira página
                  </Link>
                )}
                {search.cursors.length > 0 && (
                  <Link
                    href={
                      listPage +
                      caseQuery(
                        { ...search, cursors: search.cursors.slice(0, -1) },
                        back,
                      )
                    }
                  >
                    Anterior
                  </Link>
                )}
                {nextCursor && (
                  <Link
                    href={
                      listPage +
                      caseQuery(
                        { ...search, cursors: [...search.cursors, nextCursor] },
                        back,
                      )
                    }
                  >
                    Próxima
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </Resource>
    </>
  );
}
