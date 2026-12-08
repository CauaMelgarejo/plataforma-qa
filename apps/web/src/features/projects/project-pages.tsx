'use client';

import { useRouter } from 'next/navigation';
import { DataTable } from '@/components/data/table';
import { EmptyState, StatusIndicator } from '@/components/feedback/states';
import { Button, Card, Checkbox, Link } from '@/components/ui/primitives';
import { Shell } from '@/features/identity/common';
import {
  projectSections,
  projectSettingsPermissions,
} from '@/features/identity/app-shell';
import {
  rememberListPosition,
  RestoreListPosition,
} from '@/features/identity/list-position';
import type { Identity } from '@/features/identity/types';
import { ProjectCases } from '@/features/cases/project-cases';
import type { CaseSearch } from '@/features/cases/case-model';
import {
  ActionForm,
  Choices,
  Field,
  Listing,
  Resource,
  text,
  type Row,
} from './resources';
import { ProjectMembers, ProjectTeams } from './project-access';
import { ProjectTree } from './project-tree';
import {
  ProjectRequirements,
  type RequirementSearch,
} from './project-requirements';

export type Project = Row & {
  name: string;
  code: string;
  description?: string | null;
  state: 'ACTIVE' | 'ARCHIVED';
  primaryOwnerId: string;
  color?: string | null;
  icon?: string | null;
  maxModuleDepth: number;
  revision: string | number;
  treeRevision: string | number;
  capabilities: string[];
};

const icons = [
  { id: 'folder', label: 'Pasta' },
  { id: 'briefcase', label: 'Pasta executiva' },
  { id: 'flask', label: 'Laboratório' },
  { id: 'layers', label: 'Camadas' },
  { id: 'shield', label: 'Escudo' },
  { id: 'code', label: 'Código' },
];
const states = [
  { id: 'ACTIVE', label: 'Ativos' },
  { id: 'ARCHIVED', label: 'Arquivados' },
];

export function paths(id: string) {
  const project = encodeURIComponent(id);
  return { api: '/projects/' + project, page: '/projetos/' + project };
}

export function allowed(project: Project, capability: string) {
  return project.capabilities?.includes(capability) === true;
}

export function stateLabel(state: string) {
  return state === 'ARCHIVED' ? 'Arquivado' : 'Ativo';
}

export function ProjectList({
  identity,
  search,
  state,
}: {
  identity: Identity;
  search: string;
  state: string;
}) {
  return (
    <Shell
      title="Projetos"
      description="Abra um projeto para consultar seus módulos, requisitos e cenários."
      identity={identity}
      action={
        identity.role === 'QA' && (
          <Link appearance="primary" href="/projetos/novo">
            Novo projeto
          </Link>
        )
      }
    >
      <form
        className="qa-form qa-filter-bar"
        action="/projetos"
        aria-label="Filtros de projetos"
      >
        <Field
          name="s"
          label="Buscar por nome ou código"
          type="search"
          value={search}
        />
        <Field name="state" label="Situação" options={states} value={state} />
        <div className="qa-actions">
          <Button type="submit" variant="secondary">
            Filtrar
          </Button>
        </div>
      </form>
      <Listing<Project>
        path="/projects"
        filters={{ s: search, state }}
        rememberPage
      >
        {(projects) =>
          projects.length === 0 ? (
            <EmptyState title="Nenhum projeto encontrado" />
          ) : (
            <>
              <RestoreListPosition />
              <DataTable
                caption="Projetos"
                className="qa-projects-table"
                rows={projects}
                rowKey={(project) => project.id}
                columns={[
                  {
                    id: 'name',
                    header: 'Projeto',
                    isRowHeader: true,
                    cell: (project) => (
                      <Link
                        onClick={rememberListPosition}
                        href={
                          paths(project.id).page +
                          '?voltar=' +
                          encodeURIComponent(
                            new URLSearchParams({
                              s: search,
                              state,
                            }).toString(),
                          )
                        }
                      >
                        {project.name}
                      </Link>
                    ),
                  },
                  {
                    id: 'code',
                    header: 'Código',
                    cell: (project) => <code>{project.code}</code>,
                  },
                  {
                    id: 'state',
                    header: 'Situação',
                    cell: (project) => (
                      <StatusIndicator
                        tone={
                          project.state === 'ACTIVE' ? 'success' : 'neutral'
                        }
                      >
                        {stateLabel(project.state)}
                      </StatusIndicator>
                    ),
                  },
                ]}
              />
            </>
          )
        }
      </Listing>
    </Shell>
  );
}

function ProjectFields({ project }: { project?: Project }) {
  return (
    <>
      <Field name="name" label="Nome" required value={project?.name} />
      {project ? (
        <p>
          Código do projeto <strong>{project.code}</strong>
        </p>
      ) : (
        <Field
          name="code"
          label="Código do projeto"
          description="Usado nos códigos de requisitos e cenários."
          required
        />
      )}
      <Field
        name="description"
        label="Descrição"
        multiline
        value={project?.description ?? ''}
      />
      <Field
        name="color"
        label="Cor hexadecimal"
        description="Opcional. Informe um valor como #0F766E."
        value={project?.color ?? ''}
      />
      <Field
        name="icon"
        label="Ícone"
        options={icons}
        value={project?.icon ?? ''}
      />
    </>
  );
}

export function NewProject({ identity }: { identity: Identity }) {
  const router = useRouter();
  return (
    <Shell title="Novo projeto" identity={identity}>
      <Link href="/projetos">Voltar a projetos</Link>
      <ActionForm
        method="POST"
        path="/projects"
        label="Criar projeto"
        editor
        build={(form) => ({
          name: text(form, 'name'),
          code: text(form, 'code'),
          description: text(form, 'description') || undefined,
          color: text(form, 'color') || undefined,
          icon: text(form, 'icon') || undefined,
          primaryOwnerId: text(form, 'primaryOwnerId'),
          confirmOwnerLink: form.get('confirmOwnerLink') === 'on',
        })}
        after={(response) => {
          const id = (response as Project).id;
          if (id) router.push(paths(id).page);
        }}
      >
        <fieldset className="qa-form-section">
          <legend>Identificação</legend>
          <ProjectFields />
        </fieldset>
        <fieldset className="qa-form-section">
          <legend>Responsabilidade</legend>
          <Choices
            path="/projects/options/principals"
            name="primaryOwnerId"
            label="Responsável principal"
          />
          <label className="qa-choice-label">
            <Checkbox name="confirmOwnerLink" />
            <span>
              Confirmo o vínculo inicial se selecionar outra pessoa como
              responsável.
            </span>
          </label>
        </fieldset>
      </ActionForm>
    </Shell>
  );
}

function ProjectOverview({
  project,
  back,
}: {
  project: Project;
  back: string;
}) {
  const { page, api } = paths(project.id);
  const suffix = back ? '?voltar=' + encodeURIComponent(back) : '';
  return (
    <>
      <header className="qa-section-header">
        <div>
          <h1 tabIndex={-1}>Visão geral</h1>
          <p>Consulte os dados do projeto e escolha por onde continuar.</p>
        </div>
        {allowed(project, 'prj.traceability.read') && (
          <Link appearance="primary" href={page + '/rastreabilidade' + suffix}>
            Ver rastreabilidade
          </Link>
        )}
      </header>
      <div className="qa-project-split">
        <section>
          <h2>Área de trabalho</h2>
          <ul className="qa-project-shortcuts">
            {projectSections
              .filter(
                ({ segment, capability }) =>
                  segment && allowed(project, capability),
              )
              .map(({ segment, label }) => (
                <li key={segment}>
                  <Link href={page + '/' + segment + suffix}>{label}</Link>
                </li>
              ))}
          </ul>
        </section>
        <Card heading="Dados do projeto" elevated>
          <dl className="qa-project-facts">
            <div>
              <dt>Código</dt>
              <dd>
                <code>{project.code}</code>
              </dd>
            </div>
            <div>
              <dt>Situação</dt>
              <dd>
                <StatusIndicator
                  tone={project.state === 'ACTIVE' ? 'success' : 'neutral'}
                >
                  {stateLabel(project.state)}
                </StatusIndicator>
              </dd>
            </div>
            {allowed(project, 'prj.members.manage') && (
              <div>
                <dt>Responsável principal</dt>
                <dd>
                  <Resource<{ items: { userId: string; label: string }[] }>
                    path={api + '/members?limit=25'}
                    placeholder={() => (
                      <Link href={page + '/membros' + suffix}>
                        Consultar membros
                      </Link>
                    )}
                  >
                    {({ items }) => {
                      const owner = items.find(
                        ({ userId }) => userId === project.primaryOwnerId,
                      );
                      return (
                        owner?.label ?? (
                          <Link href={page + '/membros' + suffix}>
                            Consultar membros
                          </Link>
                        )
                      );
                    }}
                  </Resource>
                </dd>
              </div>
            )}
            {project.description && (
              <div>
                <dt>Descrição</dt>
                <dd>{project.description}</dd>
              </div>
            )}
          </dl>
        </Card>
      </div>
    </>
  );
}

function ProjectSettings({
  project,
  refresh,
}: {
  project: Project;
  refresh: () => void;
}) {
  const { api } = paths(project.id);
  const archived = project.state === 'ARCHIVED';
  const revision = { expectedRevision: project.revision };
  if (
    !projectSettingsPermissions.some((permission) =>
      allowed(project, permission),
    )
  )
    return <EmptyState title="Configurações indisponíveis" />;
  return (
    <div className="qa-project-settings">
      <header className="qa-section-header">
        <div>
          <h1 tabIndex={-1}>Configurações do projeto</h1>
          <p>Gerencie a identificação, a responsabilidade e o ciclo de vida.</p>
        </div>
      </header>
      {!archived && allowed(project, 'prj.update') && (
        <Card heading="Identificação">
          <details>
            <summary>Editar projeto</summary>
            <ActionForm
              method="PATCH"
              path={api}
              label="Salvar projeto"
              after={refresh}
              build={(form) => ({
                ...revision,
                name: text(form, 'name'),
                description: text(form, 'description') || null,
                color: text(form, 'color') || null,
                icon: text(form, 'icon') || null,
              })}
            >
              <ProjectFields project={project} />
            </ActionForm>
          </details>
        </Card>
      )}
      <Card heading="Estrutura e responsabilidade" className="qa-stack">
        <p className="qa-support">
          Limite da árvore: {project.maxModuleDepth} níveis.
        </p>
        {!archived && allowed(project, 'prj.depth.update') && (
          <details>
            <summary>Configurar profundidade</summary>
            <ActionForm
              method="PUT"
              path={api + '/depth-limit'}
              label="Salvar limite"
              after={refresh}
              build={(form) => ({
                ...revision,
                maxModuleDepth: Number(text(form, 'depth')),
                expectedTreeRevision: project.treeRevision,
              })}
            >
              <Field
                name="depth"
                label="Limite de níveis"
                type="number"
                min={1}
                max={30}
                value={project.maxModuleDepth}
                required
              />
            </ActionForm>
          </details>
        )}
        {allowed(project, 'prj.owner.transfer') && !archived && (
          <Listing<{ id: string; userId: string; label: string }>
            path={api + '/members'}
          >
            {(members) => (
              <details>
                <summary>Transferir responsabilidade</summary>
                <ActionForm
                  method="PUT"
                  path={api + '/principal'}
                  label="Transferir responsabilidade"
                  after={refresh}
                  confirm="Transferir a responsabilidade principal do projeto?"
                  build={(form) => ({
                    ...revision,
                    primaryOwnerId: text(form, 'primaryOwnerId'),
                  })}
                >
                  <Field
                    required
                    name="primaryOwnerId"
                    label="Novo responsável"
                    options={members.map((item) => ({
                      id: item.userId,
                      label: item.label,
                    }))}
                  />
                </ActionForm>
              </details>
            )}
          </Listing>
        )}
      </Card>
      <Card heading="Ciclo de vida" className="qa-stack">
        {allowed(project, archived ? 'prj.reactivate' : 'prj.archive') && (
          <ActionForm
            method="POST"
            path={api + (archived ? '/reactivate' : '/archive')}
            label={archived ? 'Reativar projeto' : 'Arquivar projeto'}
            danger={!archived}
            after={refresh}
            confirm={
              archived
                ? 'Reativar este projeto?'
                : 'Arquivar este projeto e tornar seus dados somente para consulta?'
            }
            build={(form) => ({
              ...revision,
              ...(archived
                ? { primaryOwnerId: text(form, 'successor') || undefined }
                : {}),
            })}
          >
            {archived && allowed(project, 'prj.owner.transfer') && (
              <Listing<{ id: string; userId: string; label: string }>
                path={api + '/members'}
              >
                {(members) => (
                  <Field
                    name="successor"
                    label="Novo responsável, se o atual estiver indisponível"
                    options={members.map((item) => ({
                      id: item.userId,
                      label: item.label,
                    }))}
                  />
                )}
              </Listing>
            )}
          </ActionForm>
        )}
        {archived && allowed(project, 'prj.recover') && (
          <details>
            <summary>Recuperação administrativa</summary>
            <ActionForm
              method="POST"
              path={api + '/recover'}
              label="Registrar recuperação"
              after={refresh}
              confirm="Confirmar a recuperação administrativa? O projeto continuará arquivado."
              build={(form) => ({
                ...revision,
                justification: text(form, 'justification'),
                managerUserId: text(form, 'manager') || undefined,
                primaryOwnerId: text(form, 'owner') || undefined,
                associateMissingRecipients: form.get('associate') === 'on',
              })}
            >
              <Choices
                path={api + '/options/members'}
                name="manager"
                label="Gestor a indicar"
                required={false}
              />
              <Choices
                path={api + '/options/members'}
                name="owner"
                label="Responsável principal"
                required={false}
              />
              <label>
                <Checkbox name="associate" /> Confirmo a associação dos
                destinatários que ainda não têm vínculo vigente.
              </label>
              <Field
                name="justification"
                label="Justificativa da recuperação"
                multiline
                required
              />
            </ActionForm>
          </details>
        )}
      </Card>
    </div>
  );
}

export function ProjectPage({
  identity,
  id,
  parts,
  back,
  caseSearch,
  requirementSearch,
}: {
  identity: Identity;
  id: string;
  parts: string[];
  back: string;
  caseSearch: CaseSearch;
  requirementSearch: RequirementSearch;
}) {
  const { api } = paths(id);
  const section = parts[0] ?? '';
  return (
    <Resource<Project>
      path={api}
      placeholder={(state) => (
        <Shell title="Projeto" identity={identity}>
          {state}
        </Shell>
      )}
    >
      {(project, refresh) => (
        <Shell
          title={
            projectSections.find(({ segment }) => segment === section)?.label ??
            (section === 'configuracoes'
              ? 'Configurações do projeto'
              : 'Acesso ao projeto')
          }
          identity={identity}
          project={{
            id: project.id,
            name: project.name,
            capabilities: project.capabilities,
            back,
          }}
        >
          {section === '' && <ProjectOverview project={project} back={back} />}
          {section === 'configuracoes' && (
            <ProjectSettings project={project} refresh={refresh} />
          )}
          {section === 'modulos' && (
            <ProjectTree project={project} refreshProject={refresh} />
          )}
          {section === 'membros' && (
            <ProjectMembers
              project={project}
              refreshProject={refresh}
              back={back}
            />
          )}
          {section === 'equipes' && (
            <ProjectTeams
              project={project}
              refreshProject={refresh}
              back={back}
            />
          )}
          {(section === 'requisitos' || section === 'rastreabilidade') && (
            <ProjectRequirements
              project={project}
              parts={parts}
              search={requirementSearch}
              back={back}
            />
          )}
          {section === 'cenarios' && (
            <ProjectCases
              project={project}
              parts={parts}
              search={caseSearch}
              back={back}
            />
          )}
        </Shell>
      )}
    </Resource>
  );
}
