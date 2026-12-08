'use client';

import { StatusIndicator } from '@/components/feedback/states';
import { useCallback, useState } from 'react';
import { DataTable } from '@/components/data/table';
import { ConfirmationDialog } from '@/components/ui/overlays';
import { Button, Card, Select } from '@/components/ui/primitives';
import { FormField } from '@/components/forms/fields';
import { identityApi } from './api';
import { FilterChoice } from './admin-common';
import {
  Feedback,
  Form,
  PageContent,
  Shell,
  TextField,
  can,
  showDate,
  textField,
  useAction,
  usePage,
} from './common';
import { roleLabels, type Identity, type Invitation } from './types';

type InviteAction = 'resend' | 'revoke';
const labels: Record<InviteAction, string> = {
  resend: 'Reenviar convite',
  revoke: 'Revogar convite',
};
const states: Record<Invitation['state'], string> = {
  PENDING: 'Pendente',
  EXPIRED: 'Expirado',
  CONSUMED: 'Aceito',
  REVOKED: 'Revogado',
  SUPERSEDED: 'Substituído',
};
const deliveries: Record<Invitation['deliveryStatus'], string> = {
  PREPARING: 'Em processamento',
  SENT: 'Envio registrado',
  FAILED: 'Falha de envio',
  UNKNOWN: 'Envio indeterminado',
};
function IssueInvitation({ refresh }: { refresh: () => void }) {
  return (
    <Card heading="Emitir convite" className="qa-stack">
      <Form
        submit="Enviar solicitação"
        onSave={async (data, form) => {
          const role = textField(data, 'profile') === 'QA' ? 'QA' : undefined;
          await identityApi.issueInvitation(textField(data, 'email'), role);
          form.reset();
          refresh();
          return 'Convite registrado para processamento.';
        }}
      >
        <TextField
          name="email"
          label="E-mail do destinatário"
          type="email"
          autoComplete="off"
          maxLength={254}
        />
        <FormField label="Perfil inicial" required>
          {(props) => (
            <Select {...props} name="profile" defaultValue="VIS">
              <option value="VIS">Visualizador</option>
              <option value="QA">QA</option>
            </Select>
          )}
        </FormField>
      </Form>
    </Card>
  );
}

function ResultDialog({
  selected,
  onClose,
  refresh,
}: {
  selected: { type: InviteAction; id: string };
  onClose: () => void;
  refresh?: () => void;
}) {
  const action = useAction();
  const resending = selected.type === 'resend';

  return (
    <ConfirmationDialog
      open
      title={labels[selected.type]}
      message={
        resending
          ? 'A nova emissão substitui o convite anterior.'
          : 'O convite deixará de permitir o cadastro.'
      }
      onCancel={() => {
        if (!action.busy) onClose();
      }}
      onConfirm={() => {
        void action.run(async () => {
          if (resending) await identityApi.resendInvitation(selected.id);
          else await identityApi.revokeInvitation(selected.id);
          refresh?.();
          return resending ? 'Reenvio registrado.' : 'Convite revogado.';
        });
      }}
      busy={action.busy}
      confirmLabel="Confirmar ação"
      tone={resending ? 'default' : 'danger'}
    >
      <Feedback feedback={action.feedback} />
    </ConfirmationDialog>
  );
}

function InviteList({ identity }: { identity: Identity }) {
  const [state, setState] = useState('');
  const load = useCallback(
    (cursor: string | null) => identityApi.invitations(cursor, state),
    [state],
  );
  const page = usePage(load);
  const [selected, choose] = useState<{ type: InviteAction; id: string }>();

  return (
    <>
      {can(identity, 'admin.invitations.issue') && (
        <IssueInvitation refresh={page.refresh} />
      )}
      <FilterChoice
        label="Situação do convite"
        value={state}
        onChange={setState}
        options={{ '': 'Todos', ...states }}
      />
      <PageContent page={page}>
        {(rows) => (
          <DataTable
            caption="Convites"
            rows={rows}
            rowKey={(row) => row.id}
            columns={[
              {
                id: 'email',
                header: 'Destinatário',
                isRowHeader: true,
                cell: (row) => row.email,
              },
              {
                id: 'profile',
                header: 'Perfil inicial',
                cell: (row) => roleLabels[row.role],
              },
              {
                id: 'status',
                header: 'Situação',
                cell: (row) => (
                  <StatusIndicator
                    tone={row.state === 'PENDING' ? 'info' : 'neutral'}
                  >
                    {states[row.state]}
                  </StatusIndicator>
                ),
              },
              {
                id: 'delivery',
                header: 'Envio',
                cell: (row) => deliveries[row.deliveryStatus],
              },
              {
                id: 'expires',
                header: 'Validade',
                cell: (row) => showDate(row.expiresAt),
              },
              {
                id: 'action',
                header: 'Ações',
                cell: (row) =>
                  row.state === 'PENDING' && (
                    <div className="qa-actions qa-table-actions">
                      {can(identity, 'admin.invitations.resend') && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => choose({ id: row.id, type: 'resend' })}
                        >
                          Reenviar
                        </Button>
                      )}
                      {can(identity, 'admin.invitations.revoke') && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => choose({ id: row.id, type: 'revoke' })}
                        >
                          Revogar
                        </Button>
                      )}
                    </div>
                  ),
              },
            ]}
          />
        )}
      </PageContent>
      {selected && (
        <ResultDialog
          key={selected.id + selected.type}
          selected={selected}
          onClose={() => choose(undefined)}
          refresh={page.refresh}
        />
      )}
    </>
  );
}

export function Invitations({ identity }: { identity: Identity }) {
  return (
    <Shell
      title="Administração de convites"
      identity={identity}
      description="Consulte o estado dos convites e acompanhe o acesso de novos usuários."
    >
      <InviteList identity={identity} />
    </Shell>
  );
}
