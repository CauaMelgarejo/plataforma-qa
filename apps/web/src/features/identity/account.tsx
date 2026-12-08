'use client';

import { StatusIndicator } from '@/components/feedback/states';
import { useState } from 'react';
import { DataTable } from '@/components/data/table';
import { ConfirmationDialog } from '@/components/ui/overlays';
import { Button, Link } from '@/components/ui/primitives';
import { Alert } from '@/components/feedback/states';
import { identityApi } from './api';
import {
  AuthCard,
  Feedback,
  Form,
  PageContent,
  SecretField,
  Shell,
  TextField,
  showDate,
  textField,
  useAction,
  usePage,
} from './common';
import type { Identity, Session } from './types';

export function ChangePassword({ identity }: { identity: Identity }) {
  return (
    <Shell title="Alterar senha" identity={identity}>
      <AuthCard>
        <Form
          submit="Salvar senha"
          onSave={async (data, form) => {
            await identityApi.changePassword(
              textField(data, 'currentPassword'),
              textField(data, 'password'),
            );
            form.reset();
            return 'Senha atualizada. As demais sessões foram encerradas.';
          }}
        >
          <TextField
            name="currentPassword"
            label="Senha atual"
            type="password"
            autoComplete="current-password"
          />
          <SecretField name="password" label="Nova senha" />
        </Form>
      </AuthCard>
    </Shell>
  );
}

export function Sessions({ identity }: { identity: Identity }) {
  const page = usePage(identityApi.sessions);
  const action = useAction();
  const [selected, choose] = useState<Session>();

  function end(session: Session) {
    choose(undefined);
    void action.run(async () => {
      await identityApi.endSession(session.id);
      if (session.current) location.assign('/login');
      else page.refresh();
      return 'Sessão encerrada.';
    });
  }

  return (
    <Shell
      title="Minhas sessões"
      identity={identity}
      description="Confira onde sua conta está conectada e encerre sessões que não usa mais."
    >
      <Feedback feedback={action.feedback} />
      <PageContent page={page}>
        {(rows) => (
          <DataTable
            caption="Sessões ativas"
            rows={rows}
            rowKey={(row) => row.id}
            columns={[
              {
                id: 'session',
                header: 'Sessão',
                cell: (row) =>
                  row.current ? (
                    <StatusIndicator tone="success">Atual</StatusIndicator>
                  ) : (
                    'Outra sessão'
                  ),
              },
              {
                id: 'access',
                header: 'Última atividade',
                cell: (row) => showDate(row.lastActivityAt),
              },
              {
                id: 'expiry',
                header: 'Expiração por inatividade',
                cell: (row) => showDate(row.idleExpiresAt),
              },
              {
                id: 'action',
                header: 'Ação',
                cell: (row) => (
                  <Button
                    variant="secondary"
                    disabled={action.busy}
                    onClick={() => choose(row)}
                  >
                    Encerrar {row.current ? 'sessão atual' : 'sessão'}
                  </Button>
                ),
              },
            ]}
          />
        )}
      </PageContent>
      <ConfirmationDialog
        open={Boolean(selected)}
        title="Encerrar sessão?"
        message={
          selected?.current
            ? 'Você voltará à tela de login.'
            : 'Será preciso entrar novamente nesse dispositivo.'
        }
        confirmLabel="Encerrar sessão"
        tone="danger"
        onCancel={() => choose(undefined)}
        onConfirm={() => {
          if (selected) end(selected);
        }}
      />
    </Shell>
  );
}

export function IdentityMessage({ expired }: { expired?: boolean }) {
  return (
    <Shell title={expired ? 'Sessão expirada' : 'Acesso negado'}>
      <AuthCard>
        <Alert tone="warning" live="polite">
          {expired
            ? 'Sua sessão já não está disponível. Entre novamente para continuar.'
            : 'Sua conta não tem autorização para acessar esta área.'}
        </Alert>
        <Link href={expired ? '/login' : '/conta/sessoes'}>
          {expired ? 'Entrar novamente' : 'Ir para minhas sessões'}
        </Link>
      </AuthCard>
    </Shell>
  );
}
