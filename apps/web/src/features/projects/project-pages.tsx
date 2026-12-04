'use client';

import { useRouter } from 'next/navigation';
import { EmptyState } from '@/components/feedback/states';
import { Badge, Button, Card, Link } from '@/components/ui/primitives';
import { Shell } from '@/features/identity/common';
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
import { ProjectRequirements } from './project-requirements';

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
    <Shell title="Projetos" identity={identity}>
      <div className="qa-actions">
        {identity.roleCodes.some(
          (role) => role === 'ADM' || role === 'LQA',
        ) && <Link href="/projetos/novo">Novo projeto</Link>}
      </div>
      <form className="qa-form" action="/projetos">
        <Field name="s" label="Buscar por nome ou código" value={search} />
        <Field name="state" label="Situação" options={states} value={state} />
        <div className="qa-actions">
          <Button type="submit" variant="secondary">
            Filtrar
          </Button>
        </div>
      </form>
      <Listing<Project> path="/projects" filters={{ s: search, state }}>
        {(projects) =>
          projects.length === 0 ? (
            <EmptyState title="Nenhum projeto encontrado" />
          ) : (
            <ul className="qa-project-list">
              {projects.map((project) => (
                <li key={project.id}>
                  <Card>
                    <div className="qa-actions">
                      <Link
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
                      <Badge>{stateLabel(project.state)}</Badge>
                    </div>
                    <p>{project.code}</p>
                  </Card>
                </li>
              ))}
            </ul>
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
        <Field name="code" label="Código do projeto" required />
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
        <ProjectFields />
        <Choices
          path="/projects/options/principals"
          name="primaryOwnerId"
          label="Responsável principal"
        />
        <label>
          <input type="checkbox" name="confirmOwnerLink" /> Confirmo o vínculo
          inicial se selecionar outra pessoa como responsável.
        </label>
      </ActionForm>
    </Shell>
  );
}

function ProjectOverview({
  project,
  refresh,
}: {
  project: Project;
  refresh: () => void;
}) {
  const { api } = paths(project.id);
  const archived = project.state === 'ARCHIVED';
  const revision = { expectedRevision: project.revision };
  return (
    <>
      <Card>
        <h2>
          {project.code} · {stateLabel(project.state)}
        </h2>
        {project.description && <p>{project.description}</p>}
        <p>Limite da árvore: {project.maxModuleDepth} níveis</p>
      </Card>
      {!archived && allowed(project, 'prj.update') && (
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
      )}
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
      {allowed(project, archived ? 'prj.reactivate' : 'prj.archive') && (
        <ActionForm
          method="POST"
          path={api + (archived ? '/reactivate' : '/archive')}
          label={archived ? 'Reativar projeto' : 'Arquivar projeto'}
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
              <input type="checkbox" name="associate" /> Confirmo a associação
              dos destinatários que ainda não têm vínculo vigente.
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
    </>
  );
}

export function ProjectPage({
  identity,
  id,
  parts,
  back,
  caseSearch,
}: {
  identity: Identity;
  id: string;
  parts: string[];
  back: string;
  caseSearch: CaseSearch;
}) {
  const { api, page } = paths(id);
  const section = parts[0] ?? '';
  const links = [
    { segment: '', name: 'Visão geral', code: 'prj.read' },
    { segment: 'modulos', name: 'Módulos', code: 'prj.read' },
    { segment: 'membros', name: 'Membros', code: 'prj.members.manage' },
    { segment: 'equipes', name: 'Equipes', code: 'prj.teams.manage' },
    {
      segment: 'requisitos',
      name: 'Requisitos',
      code: 'prj.requirements.read',
    },
    { segment: 'cenarios', name: 'Cenários', code: 'case.read' },
    {
      segment: 'rastreabilidade',
      name: 'Rastreabilidade',
      code: 'prj.traceability.read',
    },
  ];
  return (
    <Resource<Project> path={api}>
      {(project, refresh) => (
        <Shell title={project.name} identity={identity}>
          <Link href={'/projetos' + (back ? '?' + back : '')}>
            Voltar a projetos
          </Link>
          <nav className="qa-auth-nav" aria-label="Navegação do projeto">
            {links
              .filter(({ code }) => allowed(project, code))
              .map(({ segment, name }) => (
                <Link
                  key={name}
                  href={
                    page +
                    (segment ? '/' + segment : '') +
                    (back ? '?voltar=' + encodeURIComponent(back) : '')
                  }
                  current={section === segment}
                >
                  {name}
                </Link>
              ))}
          </nav>
          {section === '' && (
            <ProjectOverview project={project} refresh={refresh} />
          )}
          {section === 'modulos' && (
            <ProjectTree project={project} refreshProject={refresh} />
          )}
          {section === 'membros' && (
            <ProjectMembers project={project} refreshProject={refresh} />
          )}
          {section === 'equipes' && (
            <ProjectTeams project={project} refreshProject={refresh} />
          )}
          {(section === 'requisitos' || section === 'rastreabilidade') && (
            <ProjectRequirements project={project} parts={parts} />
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
