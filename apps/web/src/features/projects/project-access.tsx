'use client';

import { EmptyState } from '@/components/feedback/states';
import { DataTable } from '@/components/data/table';
import { Badge, Link } from '@/components/ui/primitives';
import { allowed, paths, type Project } from './project-pages';
import { ActionForm, Choices, Listing, text } from './resources';

type Membership = {
  id: string;
  label: string;
  userId: string;
  isManager?: boolean;
  endedAt?: string | null;
};

function ProjectAccessNavigation({
  project,
  back,
  section,
}: {
  project: Project;
  back: string;
  section: 'membros' | 'equipes';
}) {
  const { page } = paths(project.id);
  const suffix = back ? '?voltar=' + encodeURIComponent(back) : '';
  return (
    <nav aria-label="Tipo de vínculo" className="qa-project-access-tabs">
      {allowed(project, 'prj.members.manage') && (
        <Link href={page + '/membros' + suffix} current={section === 'membros'}>
          Membros
        </Link>
      )}
      {allowed(project, 'prj.teams.manage') && (
        <Link href={page + '/equipes' + suffix} current={section === 'equipes'}>
          Equipes
        </Link>
      )}
    </nav>
  );
}

export function ProjectMembers({
  project,
  refreshProject,
  back,
}: {
  project: Project;
  refreshProject: () => void;
  back: string;
}) {
  const { api } = paths(project.id);
  const active = project.state === 'ACTIVE';
  const revision = { expectedProjectRevision: project.revision };
  return (
    <>
      <header className="qa-section-header">
        <div>
          <h1 tabIndex={-1}>Acesso ao projeto</h1>
          <p>Confira quem tem vínculo com o projeto e quem responde por ele.</p>
        </div>
      </header>
      <ProjectAccessNavigation
        project={project}
        back={back}
        section="membros"
      />
      {active && allowed(project, 'prj.members.manage') && (
        <details className="qa-project-disclosure">
          <summary>Vincular usuário</summary>
          <ActionForm
            method="POST"
            path={api + '/members'}
            label="Vincular usuário"
            build={(form) => ({ ...revision, userId: text(form, 'userId') })}
            after={refreshProject}
          >
            <Choices
              path={api + '/options/members'}
              name="userId"
              label="Usuário elegível"
            />
          </ActionForm>
        </details>
      )}
      <Listing<Membership> path={api + '/members'} revision={project.revision}>
        {(members) =>
          members.length ? (
            <DataTable
              caption="Membros do projeto"
              rows={members}
              rowKey={(member) => member.id}
              columns={[
                {
                  id: 'person',
                  header: 'Pessoa',
                  isRowHeader: true,
                  cell: (member) => member.label,
                },
                {
                  id: 'access',
                  header: 'Vínculo',
                  cell: (member) => (
                    <div className="qa-actions">
                      {member.endedAt ? (
                        <Badge>Encerrado</Badge>
                      ) : member.userId === project.primaryOwnerId ? (
                        <Badge>Responsável principal</Badge>
                      ) : (
                        <Badge>Membro</Badge>
                      )}
                      {member.isManager && <Badge>Gestor</Badge>}
                    </div>
                  ),
                },
                {
                  id: 'actions',
                  header: 'Ações',
                  cell: (member) => (
                    <div className="qa-actions">
                      {active &&
                        !member.endedAt &&
                        allowed(project, 'prj.members.managers.update') && (
                          <ActionForm
                            method="PUT"
                            path={api + '/members/' + member.id + '/manager'}
                            label={
                              member.isManager
                                ? 'Retirar indicação de gestor'
                                : 'Indicar gestor'
                            }
                            build={() => ({
                              ...revision,
                              isManager: !member.isManager,
                            })}
                            after={refreshProject}
                          />
                        )}
                      {active &&
                        !member.endedAt &&
                        member.userId !== project.primaryOwnerId &&
                        allowed(project, 'prj.members.manage') && (
                          <ActionForm
                            method="POST"
                            path={api + '/members/' + member.id + '/end'}
                            label="Encerrar vínculo"
                            confirm="Encerrar este vínculo com o projeto?"
                            build={() => revision}
                            after={refreshProject}
                          />
                        )}
                    </div>
                  ),
                },
              ]}
            />
          ) : (
            <EmptyState title="Nenhum membro encontrado" />
          )
        }
      </Listing>
    </>
  );
}

export function ProjectTeams({
  project,
  refreshProject,
  back,
}: {
  project: Project;
  refreshProject: () => void;
  back: string;
}) {
  const { api } = paths(project.id);
  const editable =
    project.state === 'ACTIVE' && allowed(project, 'prj.teams.manage');
  const revision = { expectedProjectRevision: project.revision };
  return (
    <>
      <header className="qa-section-header">
        <div>
          <h1 tabIndex={-1}>Acesso ao projeto</h1>
          <p>Organize as equipes vinculadas a este projeto.</p>
        </div>
      </header>
      <ProjectAccessNavigation
        project={project}
        back={back}
        section="equipes"
      />
      <p className="qa-support">
        O vínculo de equipe é organizacional. O acesso dos integrantes depende
        de vínculo individual.
      </p>
      {editable && (
        <details className="qa-project-disclosure">
          <summary>Vincular equipe</summary>
          <ActionForm
            method="POST"
            path={api + '/teams'}
            label="Vincular equipe"
            build={(form) => ({ ...revision, teamId: text(form, 'teamId') })}
            after={refreshProject}
          >
            <Choices
              path={api + '/options/teams'}
              name="teamId"
              label="Equipe elegível"
            />
          </ActionForm>
        </details>
      )}
      <Listing<{ id: string; label: string; unlinkedAt?: string | null }>
        path={api + '/teams'}
        revision={project.revision}
      >
        {(teams) =>
          teams.length ? (
            <DataTable
              caption="Equipes vinculadas"
              rows={teams}
              rowKey={(team) => team.id}
              columns={[
                {
                  id: 'team',
                  header: 'Equipe',
                  isRowHeader: true,
                  cell: (team) => team.label,
                },
                {
                  id: 'status',
                  header: 'Situação',
                  cell: (team) =>
                    team.unlinkedAt ? 'Vínculo encerrado' : 'Vinculada',
                },
                {
                  id: 'actions',
                  header: 'Ações',
                  cell: (team) =>
                    editable && !team.unlinkedAt ? (
                      <ActionForm
                        method="POST"
                        path={api + '/teams/' + team.id + '/end'}
                        label="Desvincular equipe"
                        confirm="Desvincular esta equipe?"
                        build={() => revision}
                        after={refreshProject}
                      />
                    ) : null,
                },
              ]}
            />
          ) : (
            <EmptyState title="Nenhuma equipe vinculada" />
          )
        }
      </Listing>
    </>
  );
}
