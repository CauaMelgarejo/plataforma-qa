'use client';

import { StatusIndicator } from '@/components/feedback/states';
import { useCallback, useState } from 'react';
import { DataTable } from '@/components/data/table';
import { Dialog } from '@/components/ui/overlays';
import { Button, Select, Card, Textarea } from '@/components/ui/primitives';
import { FormField } from '@/components/forms/fields';
import { identityApi } from './api';
import { FilterChoice, IdField, ReasonDialog } from './admin-common';
import {
  AuthCard,
  Feedback,
  Form,
  PageContent,
  Shell,
  TextField,
  can,
  textField,
  useAction,
  usePage,
} from './common';
import type { Identity, Team } from './types';

type TeamAction = 'edit' | 'archive' | 'members';
const actions: Record<TeamAction, { label: string; capability: string }> = {
  edit: { label: 'Editar equipe', capability: 'admin.teams.update' },
  archive: { label: 'Arquivar equipe', capability: 'admin.teams.archive' },
  members: {
    label: 'Gerenciar membros',
    capability: 'admin.teams.members.update',
  },
};

function TeamFields({ team }: { team?: Team }) {
  return (
    <>
      <TextField
        name="name"
        label="Nome da equipe"
        maxLength={120}
        defaultValue={team?.name}
      />
      <FormField label="Descrição">
        {(props) => (
          <Textarea
            {...props}
            name="description"
            defaultValue={team?.description ?? ''}
            maxLength={500}
          />
        )}
      </FormField>
    </>
  );
}

function MemberPicker({
  teamId,
  refresh,
}: {
  teamId: string;
  refresh: () => void;
}) {
  const users = usePage(identityApi.users);
  const action = useAction();
  return (
    <div className="qa-stack">
      <Feedback feedback={action.feedback} />
      <PageContent page={users}>
        {(rows) => (
          <DataTable
            caption="Usuários para associar"
            rows={rows}
            rowKey={(row) => row.id}
            columns={[
              { id: 'name', header: 'Nome', cell: (row) => row.displayName },
              { id: 'email', header: 'E-mail', cell: (row) => row.email },
              {
                id: 'action',
                header: 'Ação',
                cell: (row) => (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={action.busy || row.status !== 'ACTIVE'}
                    aria-label={`Associar ${row.displayName}`}
                    onClick={() =>
                      void action.run(async () => {
                        await identityApi.addMember(teamId, row.id);
                        refresh();
                        return 'Membro associado.';
                      })
                    }
                  >
                    Associar
                  </Button>
                ),
              },
            ]}
          />
        )}
      </PageContent>
    </div>
  );
}

function Members({
  teamId,
  identity,
  onClose,
}: {
  teamId: string;
  identity: Identity;
  onClose: () => void;
}) {
  const allowRead = can(identity, 'admin.teams.read');
  const load = useCallback(
    (cursor: string | null) =>
      allowRead
        ? identityApi.members(teamId, cursor)
        : Promise.resolve({ items: [], nextCursor: null }),
    [teamId, allowRead],
  );
  const page = usePage(load);
  const action = useAction();
  const selectByName = allowRead && can(identity, 'admin.users.read');

  return (
    <Dialog
      open
      title="Membros da equipe"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <div className="qa-stack">
        {allowRead && (
          <PageContent page={page}>
            {(rows) => (
              <DataTable
                caption="Membros atuais"
                rows={rows}
                rowKey={(row) => row.userId}
                columns={[
                  {
                    id: 'name',
                    header: 'Nome',
                    cell: (row) => row.displayName,
                  },
                  {
                    id: 'action',
                    header: 'Ações',
                    cell: (row) => (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={action.busy}
                        onClick={() =>
                          void action.run(async () => {
                            await identityApi.removeMember(teamId, row.userId);
                            page.refresh();
                            return 'Membro removido.';
                          })
                        }
                      >
                        Remover
                      </Button>
                    ),
                  },
                ]}
              />
            )}
          </PageContent>
        )}
        <Feedback feedback={action.feedback} />
        {selectByName ? (
          <MemberPicker teamId={teamId} refresh={page.refresh} />
        ) : (
          <Form
            submit="Aplicar vínculo"
            onSave={async (data, form) => {
              const id = textField(data, 'id');
              const adding =
                textField(data, 'operation') === 'add' || allowRead;
              await (adding
                ? identityApi.addMember(teamId, id)
                : identityApi.removeMember(teamId, id));
              form.reset();
              if (allowRead) page.refresh();
              return adding ? 'Membro associado.' : 'Membro removido.';
            }}
          >
            <IdField label="Referência do usuário" />
            {!allowRead && (
              <FormField label="Operação" required>
                {(props) => (
                  <Select {...props} name="operation">
                    <option value="add">Associar</option>
                    <option value="remove">Remover</option>
                  </Select>
                )}
              </FormField>
            )}
          </Form>
        )}
      </div>
    </Dialog>
  );
}

function TeamDialog({
  id,
  current,
  identity,
  type,
  onClose,
  refresh,
}: {
  id: string;
  current?: Team;
  identity: Identity;
  type: TeamAction;
  onClose: () => void;
  refresh?: () => void;
}) {
  if (type === 'archive') {
    return (
      <ReasonDialog
        operation={{
          title: actions.archive.label,
          description: 'Os vínculos arquivados permanecem no histórico.',
          reasons: ['TEAM_REORGANIZATION', 'ACCESS_REVIEW'],
          apply: (reason) => identityApi.archiveTeam(id, reason),
          success: 'Equipe arquivada.',
        }}
        onClose={onClose}
        onSuccess={refresh}
      />
    );
  }
  if (type === 'members')
    return <Members teamId={id} identity={identity} onClose={onClose} />;
  return (
    <Dialog
      open
      title="Editar equipe"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Form
        submit="Salvar equipe"
        onSave={async (data) => {
          await identityApi.updateTeam(
            id,
            textField(data, 'name').trim(),
            textField(data, 'description').trim() || null,
          );
          refresh?.();
          return 'Equipe atualizada.';
        }}
      >
        <TeamFields team={current} />
      </Form>
    </Dialog>
  );
}

function TeamList({ identity }: { identity: Identity }) {
  const [status, setStatus] = useState('ACTIVE');
  const load = useCallback(
    (cursor: string | null) => identityApi.teams(cursor, status),
    [status],
  );
  const page = usePage(load);
  const [choice, choose] = useState<{ team: Team; type: TeamAction }>();

  return (
    <>
      {can(identity, 'admin.teams.create') && (
        <NewTeam refresh={page.refresh} />
      )}
      <FilterChoice
        label="Situação da equipe"
        value={status}
        onChange={setStatus}
        options={{ ACTIVE: 'Ativas', ARCHIVED: 'Arquivadas' }}
      />
      <PageContent page={page}>
        {(rows) => (
          <DataTable
            caption="Equipes"
            rows={rows}
            rowKey={(row) => row.id}
            columns={[
              {
                id: 'name',
                header: 'Equipe',
                isRowHeader: true,
                cell: (row) => row.name,
              },
              {
                id: 'description',
                header: 'Descrição',
                cell: (row) => row.description ?? '—',
              },
              {
                id: 'status',
                header: 'Situação',
                cell: (row) => (
                  <StatusIndicator
                    tone={row.archivedAt ? 'neutral' : 'success'}
                  >
                    {row.archivedAt ? 'Arquivada' : 'Ativa'}
                  </StatusIndicator>
                ),
              },
              {
                id: 'action',
                header: 'Ações',
                cell: (row) => (
                  <div className="qa-actions qa-table-actions">
                    {!row.archivedAt &&
                      (Object.keys(actions) as TeamAction[])
                        .filter((type) =>
                          can(identity, actions[type].capability),
                        )
                        .map((type) => (
                          <Button
                            key={type}
                            size="sm"
                            variant="secondary"
                            onClick={() => choose({ team: row, type })}
                          >
                            {actions[type].label}
                          </Button>
                        ))}
                  </div>
                ),
              },
            ]}
          />
        )}
      </PageContent>
      {choice && (
        <TeamDialog
          key={choice.team.id + choice.type}
          id={choice.team.id}
          current={choice.team}
          type={choice.type}
          identity={identity}
          onClose={() => choose(undefined)}
          refresh={page.refresh}
        />
      )}
    </>
  );
}

function NewTeam({ refresh }: { refresh?: () => void }) {
  return (
    <Card heading="Criar equipe" className="qa-stack">
      <Form
        submit="Criar equipe"
        onSave={async (data, form) => {
          await identityApi.createTeam(
            textField(data, 'name').trim(),
            textField(data, 'description').trim() || undefined,
          );
          form.reset();
          refresh?.();
          return 'Equipe criada.';
        }}
      >
        <TeamFields />
      </Form>
    </Card>
  );
}

function TeamsByReference({ identity }: { identity: Identity }) {
  const [selected, choose] = useState<{ id: string; type: TeamAction }>();
  const types = (Object.keys(actions) as TeamAction[]).filter((type) =>
    can(identity, actions[type].capability),
  );

  return (
    <>
      {can(identity, 'admin.teams.create') && <NewTeam />}
      {Boolean(types.length) && (
        <AuthCard>
          <Form
            submit="Continuar"
            onSave={async (data) => {
              const type = types.find(
                (candidate) => candidate === textField(data, 'operation'),
              );
              if (type) choose({ id: textField(data, 'id'), type });
            }}
          >
            <IdField label="Referência da equipe" />
            <FormField label="Operação" required>
              {(props) => (
                <Select {...props} name="operation">
                  {types.map((type) => (
                    <option key={type} value={type}>
                      {actions[type].label}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
          </Form>
        </AuthCard>
      )}
      {selected && (
        <TeamDialog
          id={selected.id}
          type={selected.type}
          identity={identity}
          onClose={() => choose(undefined)}
        />
      )}
    </>
  );
}

export function Teams({ identity }: { identity: Identity }) {
  return (
    <Shell
      title="Administração de equipes"
      identity={identity}
      description="Organize pessoas em equipes e consulte seus integrantes."
    >
      {can(identity, 'admin.teams.read') ? (
        <TeamList identity={identity} />
      ) : (
        <TeamsByReference identity={identity} />
      )}
    </Shell>
  );
}
