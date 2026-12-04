'use client';

import { useCallback, useState } from 'react';
import { DataTable } from '@/components/data/table';
import { Dialog } from '@/components/ui/overlays';
import { Badge, Button } from '@/components/ui/primitives';
import { identityApi } from './api';
import { FilterChoice, IdField, ReasonDialog } from './admin-common';
import {
  AuthCard,
  Form,
  PageContent,
  Shell,
  TextField,
  can,
  textField,
  usePage,
} from './common';
import type { Identity, Reason, UserSummary } from './types';

type UserAction = 'edit' | 'deactivate' | 'reactivate' | 'revoke';

const userActionPermissions: Record<UserAction, string> = {
  edit: 'admin.users.update',
  deactivate: 'admin.users.deactivate',
  reactivate: 'admin.users.reactivate',
  revoke: 'admin.sessions.revoke',
};
const actionLabels: Record<UserAction, string> = {
  edit: 'Editar nome',
  deactivate: 'Desativar usuário',
  reactivate: 'Reativar usuário',
  revoke: 'Encerrar sessões',
};

const reasons: Record<
  Exclude<UserAction, 'edit'>,
  readonly [Reason, ...Reason[]]
> = {
  deactivate: ['ACCESS_REVIEW', 'SECURITY_RESPONSE'],
  reactivate: ['ACCESS_RESTORED'],
  revoke: ['SECURITY_RESPONSE', 'ACCESS_REVIEW'],
};

function operationFor(id: string, type: Exclude<UserAction, 'edit'>) {
  const actions = {
    deactivate: {
      apply: identityApi.deactivateUser,
      description:
        'As sessões serão encerradas e a última administração efetiva será preservada.',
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
  id,
  name,
  type,
  onClose,
  onSuccess,
}: {
  id: string;
  name?: string;
  type: UserAction;
  onClose: () => void;
  onSuccess: () => void;
}) {
  if (type !== 'edit') {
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
      title="Editar nome"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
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
          defaultValue={name}
          maxLength={120}
        />
      </Form>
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
                id: 'status',
                header: 'Situação',
                cell: (row) => (
                  <Badge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>
                    {row.status === 'ACTIVE' ? 'Ativo' : 'Desativado'}
                  </Badge>
                ),
              },
              {
                id: 'action',
                header: 'Ações',
                cell: (row) => {
                  const actions: UserAction[] =
                    row.status === 'ACTIVE'
                      ? ['edit', 'deactivate', 'revoke']
                      : ['edit', 'reactivate'];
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
          id={selected.row.id}
          name={selected.row.displayName}
          type={selected.action}
          onClose={() => choose(undefined)}
          onSuccess={page.refresh}
        />
      )}
    </>
  );
}

const allActions: UserAction[] = ['edit', 'deactivate', 'reactivate', 'revoke'];

function UserByReference({ identity }: { identity: Identity }) {
  const available = allActions.filter((action) =>
    can(identity, userActionPermissions[action]),
  );
  const [selected, choose] = useState<{ id: string; type: UserAction }>();

  return (
    <AuthCard>
      <Form
        submit="Continuar"
        onSave={async (data) => {
          const type = available.find(
            (candidate) => candidate === textField(data, 'action'),
          );
          if (type) choose({ id: textField(data, 'id'), type });
        }}
      >
        <IdField label="Referência do usuário" />
        <label className="qa-inline-field">
          Ação
          <select name="action" className="ds-input ds-select" required>
            {available.map((type) => (
              <option key={type} value={type}>
                {actionLabels[type]}
              </option>
            ))}
          </select>
        </label>
      </Form>
      {selected && (
        <UserDialog
          id={selected.id}
          type={selected.type}
          onClose={() => choose(undefined)}
          onSuccess={() => {}}
        />
      )}
    </AuthCard>
  );
}

export function Users({ identity }: { identity: Identity }) {
  return (
    <Shell title="Administração de usuários" identity={identity}>
      {can(identity, 'admin.users.read') ? (
        <UserList identity={identity} />
      ) : (
        <UserByReference identity={identity} />
      )}
    </Shell>
  );
}
