'use client';

import { useCallback, useEffect, useState } from 'react';
import { DataTable } from '@/components/data/table';
import { Alert, ErrorState, LoadingState } from '@/components/feedback/states';
import { FormField, Label } from '@/components/forms/fields';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Select,
} from '@/components/ui/primitives';
import { identityApi } from './api';
import { IdField } from './admin-common';
import {
  Feedback,
  Form,
  PageContent,
  Shell,
  can,
  failureMessage,
  statusOf,
  textField,
  useAction,
  usePage,
} from './common';
import {
  roleLabels,
  type Effect,
  type Identity,
  type Permission,
  type Reason,
  type Role,
  type RoleCode,
  type UserPermission,
} from './types';

function useResource<T>(load: () => Promise<T>) {
  const [value, setValue] = useState<{
    owner: typeof load;
    data?: T;
    error?: number;
    revision: number;
  }>();
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    void load()
      .then((data) => {
        if (active) setValue({ owner: load, data, revision });
      })
      .catch((error: unknown) => {
        const status = statusOf(error);
        if (active && status === 401) location.replace('/sessao-expirada');
        if (active) setValue({ owner: load, error: status, revision });
      });
    return () => {
      active = false;
    };
  }, [load, revision]);

  return {
    current:
      value?.owner === load && value.revision === revision ? value : undefined,
    refresh: () => setRevision((current) => current + 1),
  };
}

function ResponseState<T>({
  value,
  refresh,
  children,
}: {
  value?: { data?: T; error?: number };
  refresh: () => void;
  children: (data: T) => React.ReactNode;
}) {
  if (!value) return <LoadingState />;
  if (value.error !== undefined)
    return (
      <ErrorState
        title="Falha na consulta"
        description={failureMessage(value.error)}
        onRetry={refresh}
      />
    );
  return value.data === undefined ? null : children(value.data);
}

function RoleCatalog() {
  const result = useResource(identityApi.roles);
  return (
    <Card heading="Perfis disponíveis" className="qa-stack">
      <ResponseState value={result.current} refresh={result.refresh}>
        {({ items }) => (
          <DataTable
            caption="Catálogo de perfis"
            rows={items}
            rowKey={(row: Role) => row.code}
            columns={[
              { id: 'code', header: 'Código', cell: (item) => item.code },
              {
                id: 'name',
                header: 'Perfil',
                isRowHeader: true,
                cell: (item) => item.label,
              },
              {
                id: 'permissions',
                header: 'Concessões de perfil',
                cell: (item) => item.permissionCodes.length,
              },
            ]}
          />
        )}
      </ResponseState>
    </Card>
  );
}

function PermissionCatalog() {
  const result = useResource(identityApi.permissions);
  return (
    <Card heading="Permissões disponíveis" className="qa-stack">
      <ResponseState value={result.current} refresh={result.refresh}>
        {({ items }) => (
          <DataTable
            caption="Catálogo de permissões"
            rows={items}
            rowKey={(row: Permission) => row.code}
            columns={[
              {
                id: 'code',
                header: 'Permissão',
                isRowHeader: true,
                cell: (item) => item.code,
              },
              {
                id: 'operation',
                header: 'Operação',
                cell: (item) => item.operation,
              },
              {
                id: 'individual',
                header: 'Concessão individual',
                cell: (item) =>
                  item.individuallyGrantable ? 'Permitida' : 'Indisponível',
              },
            ]}
          />
        )}
      </ResponseState>
    </Card>
  );
}

const roleCodes: RoleCode[] = ['ADM', 'LQA', 'QA', 'DEV', 'LD', 'VIS'];

function AssignRoles({
  id,
  roles,
  refresh,
  editable,
}: {
  id: string;
  roles: RoleCode[];
  refresh: () => void;
  editable: boolean;
}) {
  const action = useAction();
  const [draft, setDraft] = useState<RoleCode[]>(roles);

  if (!editable) {
    return (
      <p>
        {roles.length
          ? roles.map((code) => roleLabels[code]).join(', ')
          : 'Nenhum perfil atribuído.'}
      </p>
    );
  }

  return (
    <div className="qa-stack">
      <fieldset className="qa-checklist">
        <legend>Perfis atribuídos ao usuário</legend>
        {roleCodes.map((code) => (
          <Label key={code} className="qa-inline-field">
            <Checkbox
              checked={draft.includes(code)}
              onChange={(event) => {
                const checked = event.target.checked;
                setDraft((value) =>
                  checked
                    ? [...value, code]
                    : value.filter((entry) => entry !== code),
                );
              }}
            />
            {roleLabels[code]}
          </Label>
        ))}
      </fieldset>
      <Button
        busy={action.busy}
        onClick={() =>
          void action
            .run(async () => {
              await identityApi.setRoles(id, draft, roles, 'ROLE_CHANGE');
              return 'Perfis atualizados.';
            })
            .then((succeeded) => {
              if (succeeded) refresh();
            })
        }
      >
        Salvar perfis
      </Button>
      <Feedback feedback={action.feedback} />
    </div>
  );
}

function RoleAssignments({
  identity,
  userId,
}: {
  identity: Identity;
  userId: string;
}) {
  const load = useCallback(() => identityApi.userRoles(userId), [userId]);
  const result = useResource(load);
  return (
    <Card heading="Perfis do usuário" className="qa-stack">
      <ResponseState value={result.current} refresh={result.refresh}>
        {({ roleCodes }) => (
          <AssignRoles
            key={userId + ':' + roleCodes.join(',')}
            id={userId}
            roles={roleCodes}
            refresh={result.refresh}
            editable={can(identity, 'admin.user-roles.update')}
          />
        )}
      </ResponseState>
    </Card>
  );
}

function PermissionChoices({
  id,
  entries,
  permissions,
  refresh,
}: {
  id: string;
  entries: UserPermission[];
  permissions: Permission[];
  refresh: () => void;
}) {
  const [code, setCode] = useState(permissions[0]?.code ?? '');
  const target = permissions.find((permission) => permission.code === code);
  const before =
    entries.find((entry) => entry.permissionCode === code)?.effect ?? 'NONE';

  if (!target) return null;
  return (
    <Form
      submit="Salvar permissão"
      onSave={async (data) => {
        const effect = textField(data, 'effect') as Effect;
        const reason = textField(data, 'reason') as Reason;
        await identityApi.setPermission(id, code, effect, before, reason);
        refresh();
        return 'Configuração atualizada.';
      }}
    >
      <FormField label="Permissão" required>
        {(props) => (
          <Select
            {...props}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          >
            {permissions.map((option) => (
              <option key={option.code} value={option.code}>
                {option.code}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField key={code + before} label="Configuração individual" required>
        {(props) => (
          <Select {...props} name="effect" defaultValue={before}>
            <option value="NONE">Sem configuração individual</option>
            {target.individuallyGrantable && (
              <option value="ALLOW">Conceder</option>
            )}
            <option value="DENY">Restringir</option>
          </Select>
        )}
      </FormField>
      <FormField label="Motivo" required>
        {(props) => (
          <Select {...props} name="reason">
            <option value="ACCESS_REVIEW">Revisão de acesso</option>
            <option value="SECURITY_RESPONSE">Resposta de segurança</option>
          </Select>
        )}
      </FormField>
    </Form>
  );
}

function PermissionEditor({
  id,
  entries,
  refresh,
}: {
  id: string;
  entries: UserPermission[];
  refresh: () => void;
}) {
  const catalog = useResource(identityApi.permissions);
  return (
    <ResponseState value={catalog.current} refresh={catalog.refresh}>
      {({ items }) => (
        <PermissionChoices
          id={id}
          entries={entries}
          permissions={items}
          refresh={refresh}
        />
      )}
    </ResponseState>
  );
}

function UserPermissions({
  identity,
  userId,
}: {
  identity: Identity;
  userId: string;
}) {
  const load = useCallback(() => identityApi.userPermissions(userId), [userId]);
  const result = useResource(load);
  const editable =
    can(identity, 'admin.user-permissions.update') &&
    can(identity, 'admin.permissions.read');

  return (
    <Card heading="Concessões e restrições explícitas" className="qa-stack">
      <ResponseState value={result.current} refresh={result.refresh}>
        {({ items }) => (
          <>
            <DataTable
              caption="Configurações individuais atuais"
              rows={items}
              rowKey={(row) => row.permissionCode}
              columns={[
                {
                  id: 'code',
                  header: 'Permissão',
                  cell: (item) => item.permissionCode,
                },
                {
                  id: 'effect',
                  header: 'Efeito',
                  cell: (item) => (
                    <Badge
                      tone={item.effect === 'DENY' ? 'warning' : 'success'}
                    >
                      {item.effect === 'DENY'
                        ? 'Restrição explícita'
                        : 'Concessão individual'}
                    </Badge>
                  ),
                },
              ]}
            />
            {editable && (
              <PermissionEditor
                id={userId}
                entries={items}
                refresh={result.refresh}
              />
            )}
          </>
        )}
      </ResponseState>
    </Card>
  );
}

function SelectUser({ onChoose }: { onChoose: (id: string) => void }) {
  const page = usePage(identityApi.users);
  return (
    <PageContent page={page}>
      {(users) => (
        <DataTable
          caption="Selecionar usuário"
          rows={users}
          rowKey={(row) => row.id}
          columns={[
            {
              id: 'name',
              header: 'Nome',
              isRowHeader: true,
              cell: (item) => item.displayName,
            },
            { id: 'email', header: 'E-mail', cell: (item) => item.email },
            {
              id: 'select',
              header: 'Seleção',
              cell: (item) => (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onChoose(item.id)}
                >
                  Selecionar
                </Button>
              ),
            },
          ]}
        />
      )}
    </PageContent>
  );
}

export function Permissions({ identity }: { identity: Identity }) {
  const [userId, setUserId] = useState('');
  const viewRoles = can(identity, 'admin.user-roles.read');
  const viewPermissions = can(identity, 'admin.user-permissions.read');
  const missingRead =
    (can(identity, 'admin.user-roles.update') && !viewRoles) ||
    (can(identity, 'admin.user-permissions.update') &&
      (!viewPermissions || !can(identity, 'admin.permissions.read')));

  return (
    <Shell title="Administração de perfis e permissões" identity={identity}>
      {can(identity, 'admin.roles.read') && <RoleCatalog />}
      {can(identity, 'admin.permissions.read') && <PermissionCatalog />}
      {missingRead && (
        <Alert tone="info">
          Alterar atribuições nesta tela exige consulta ao estado atual da
          atribuição e ao catálogo correspondente.
        </Alert>
      )}
      {(viewRoles || viewPermissions) && (
        <Card heading="Selecionar usuário" className="qa-stack">
          {can(identity, 'admin.users.read') ? (
            <SelectUser onChoose={setUserId} />
          ) : (
            <Form
              submit="Selecionar"
              onSave={async (data) => {
                setUserId(textField(data, 'id'));
              }}
            >
              <IdField label="Referência do usuário" />
            </Form>
          )}
          {userId && (
            <p role="status" className="qa-record-id">
              Referência selecionada: {userId}.
            </p>
          )}
        </Card>
      )}
      {userId && viewRoles && (
        <RoleAssignments identity={identity} userId={userId} />
      )}
      {userId && viewPermissions && (
        <UserPermissions identity={identity} userId={userId} />
      )}
    </Shell>
  );
}
