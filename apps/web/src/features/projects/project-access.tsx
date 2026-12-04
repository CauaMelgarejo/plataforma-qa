'use client';

import { EmptyState } from '@/components/feedback/states';
import { Badge, Card } from '@/components/ui/primitives';
import { allowed, paths, type Project } from './project-pages';
import { ActionForm, Choices, Listing, text } from './resources';

type Membership = {
  id: string;
  label: string;
  userId: string;
  isManager?: boolean;
  endedAt?: string | null;
};

export function ProjectMembers({
  project,
  refreshProject,
}: {
  project: Project;
  refreshProject: () => void;
}) {
  const { api } = paths(project.id);
  const active = project.state === 'ACTIVE';
  const revision = { expectedProjectRevision: project.revision };
  return (
    <>
      <h2>Membros</h2>
      {active && allowed(project, 'prj.members.manage') && (
        <details>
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
            <ul className="qa-project-list">
              {members.map((member) => (
                <li key={member.id}>
                  <Card>
                    <div className="qa-actions">
                      <strong>{member.label}</strong>
                      {member.isManager && <Badge>Gestor</Badge>}
                      {member.userId === project.primaryOwnerId && (
                        <Badge>Responsável principal</Badge>
                      )}
                    </div>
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
                  </Card>
                </li>
              ))}
            </ul>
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
}: {
  project: Project;
  refreshProject: () => void;
}) {
  const { api } = paths(project.id);
  const editable =
    project.state === 'ACTIVE' && allowed(project, 'prj.teams.manage');
  const revision = { expectedProjectRevision: project.revision };
  return (
    <>
      <h2>Equipes vinculadas</h2>
      <p>
        O vínculo de equipe é organizacional. O acesso dos integrantes depende
        de vínculo individual.
      </p>
      {editable && (
        <details>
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
            <ul className="qa-project-list">
              {teams.map((team) => (
                <li key={team.id}>
                  <Card>
                    <strong>{team.label}</strong>
                    {editable && !team.unlinkedAt && (
                      <ActionForm
                        method="POST"
                        path={api + '/teams/' + team.id + '/end'}
                        label="Desvincular equipe"
                        confirm="Desvincular esta equipe?"
                        build={() => revision}
                        after={refreshProject}
                      />
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nenhuma equipe vinculada" />
          )
        }
      </Listing>
    </>
  );
}
