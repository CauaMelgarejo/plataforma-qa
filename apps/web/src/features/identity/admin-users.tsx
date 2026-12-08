'use client';

import { StatusIndicator } from '@/components/feedback/states';
import { useCallback, useState } from 'react';
import { DataTable } from '@/components/data/table';
import { Dialog } from '@/components/ui/overlays';
import { FormField } from '@/components/forms/fields';
import { Button, Select } from '@/components/ui/primitives';
import { identityApi } from './api';
import { FilterChoice, ReasonDialog } from './admin-common';
import {
  Form,
  PageContent,
  Shell,
  TextField,
  can,
  textField,
  usePage,
} from './common';
import {
  roleLabels,
  type Identity,
  type Reason,
  type UserSummary,
} from './types';

type UserAction = 'profile' | 'edit' | 'deactivate' | 'reactivate' | 'revoke';

const userActionPermissions: Record<UserAction, string> = {
  profile: 'admin.users.profile.update',
  edit: 'admin.users.update',
  deactivate: 'admin.users.deactivate',
  reactivate: 'admin.users.reactivate',
  revoke: 'admin.sessions.revoke',
};
const actionLabels: Record<UserAction, string> = {
  profile: 'Alterar perfil',
  edit: 'Editar nome',
  deactivate: 'Desativar usuário',
  reactivate: 'Reativar usuário',
  revoke: 'Encerrar sessões',
};

const reasons: Record<
  Exclude<UserAction, 'edit' | 'profile'>,
  readonly [Reason, ...Reason[]]
> = {
  deactivate: ['ACCESS_REVIEW', 'SECURITY_RESPONSE'],
  reactivate: ['ACCESS_RESTORED'],
  revoke: ['SECURITY_RESPONSE', 'ACCESS_REVIEW'],
};

function operationFor(
  id: string,
  type: Exclude<UserAction, 'edit' | 'profile'>,
) {
  const actions = {
    deactivate: {
      apply: identityApi.deactivateUser,
      description:
        'As sessões serão encerradas e a última conta QA ativa será preservada.',
      success: 'Usuário desativado.',
    },
    reactivate: {
      apply: identityApi.reactivateUser,
      description: 'As sessões anteriores continuarão encerradas.',
      success: 'Usuário reativado.',
    },
    revoke: {
      apply: identityApi.revokeUserSessions,
      description: 'Todas as sessões vigentes desse usuário serão encerradas.',
      success: 'Sessões encerradas.',
    },
  };
  const operation = actions[type];
  return {
    title: actionLabels[type],
    description: operation.description,
    reasons: reasons[type],
    apply: async (reason: Reason) => operation.apply(id, reason),
    success: operation.success,
  };
}

function UserDialog({
  row,
  currentUserId,
  type,
  onClose,
  onSuccess,
}: {
  row: UserSummary;
  currentUserId: string;
  type: UserAction;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { id, displayName, role } = row;
  if (type !== 'edit' && type !== 'profile') {
    return (
      <ReasonDialog
        operation={operationFor(id, type)}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    );
  }
  return (
    <Dialog
      open
      title={actionLabels[type]}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {type === 'profile' ? (
        <Form
          submit="Salvar perfil"
          onSave={async (data) => {
            const selected = textField(data, 'profile') === 'QA' ? 'QA' : 'VIS';
            await identityApi.setProfile(id, selected, role);
            if (id === currentUserId && role === 'QA' && selected === 'VIS') {
              location.replace('/projetos');
              return;
            }
            onSuccess();
            return 'Perfil atualizado.';
          }}
        >
          <FormField label="Perfil" required>
            {(props) => (
              <Select {...props} name="profile" defaultValue={role}>
                <option value="VIS">Visualizador</option>
                <option value="QA">QA</option>
              </Select>
            )}
          </FormField>
        </Form>
      ) : (
        <Form
          submit="Salvar nome"
          onSave={async (data) => {
            await identityApi.updateUser(
              id,
              textField(data, 'displayName').trim(),
            );
            onSuccess();
            return 'Nome atualizado.';
          }}
        >
          <TextField
            name="displayName"
            label="Nome"
            defaultValue={displayName}
            maxLength={120}
          />
        </Form>
      )}
    </Dialog>
  );
}

function UserList({ identity }: { identity: Identity }) {
  const [status, setStatus] = useState('');
  const [selected, choose] = useState<{
    row: UserSummary;
    action: UserAction;
  }>();
  const load = useCallback(
    (cursor: string | null) => identityApi.users(cursor, status),
    [status],
  );
  const page = usePage(load);

  return (
    <>
      <FilterChoice
        label="Situação"
        value={status}
        onChange={setStatus}
        options={{ '': 'Todos', ACTIVE: 'Ativos', INACTIVE: 'Desativados' }}
      />
      <PageContent page={page}>
        {(rows) => (
          <DataTable
            caption="Usuários"
            className="qa-users-table"
            rows={rows}
            rowKey={(row) => row.id}
            columns={[
              {
                id: 'name',
                header: 'Nome',
                isRowHeader: true,
                cell: (row) => row.displayName,
              },
              { id: 'email', header: 'E-mail', cell: (row) => row.email },
              {
                id: 'profile',
                header: 'Perfil',
                cell: (row) => roleLabels[row.role],
              },
              {
                id: 'teams',
                header: 'Equipes',
                cell: (row) =>
                  row.teams.map(({ name }) => name).join(', ') || '—',
              },
              {
                id: 'projects',
                header: 'Projetos',
                cell: (row) =>
                  row.projects.map(({ name }) => name).join(', ') || '—',
              },
              {
                id: 'status',
                header: 'Situação',
                cell: (row) => (
                  <StatusIndicator
                    tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}
                  >
                    {row.status === 'ACTIVE' ? 'Ativo' : 'Desativado'}
                  </StatusIndicator>
                ),
              },
              {
                id: 'action',
                header: 'Ações',
                cell: (row) => {
                  const actions: UserAction[] =
                    row.status === 'ACTIVE'
                      ? ['edit', 'profile', 'deactivate', 'revoke']
                      : ['edit', 'profile', 'reactivate'];
                  return (
                    <div className="qa-actions qa-table-actions">
                      {actions
                        .filter((type) =>
                          can(identity, userActionPermissions[type]),
                        )
                        .map((type) => (
                          <Button
                            key={type}
                            variant="secondary"
                            size="sm"
                            onClick={() => choose({ row, action: type })}
                          >
                            {actionLabels[type]}
                          </Button>
                        ))}
                    </div>
                  );
                },
              },
            ]}
          />
        )}
      </PageContent>
      {selected && (
        <UserDialog
          key={selected.row.id + selected.action}
          row={selected.row}
          currentUserId={identity.id}
          type={selected.action}
          onClose={() => choose(undefined)}
          onSuccess={page.refresh}
        />
      )}
    </>
  );
}

export function Users({ identity }: { identity: Identity }) {
  return (
    <Shell
      title="Administração de usuários"
      identity={identity}
      description="Busque contas para conferir cadastro, situação e ações disponíveis."
    >
      <UserList identity={identity} />
    </Shell>
  );
}
