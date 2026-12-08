'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, LoadingState } from '@/components/feedback/states';
import { Link } from '@/components/ui/primitives';
import { identityApi } from './api';
import {
  AuthCard,
  Form,
  SecretField,
  Shell,
  TextField,
  textField,
} from './common';

export function Login() {
  return (
    <Shell
      title="Entrar"
      description="Use a conta da Plataforma QA para acessar seus projetos."
    >
      <AuthCard>
        <Form
          submit="Entrar"
          protectedRoute={false}
          onSave={async (data) => {
            await identityApi.login(
              textField(data, 'email'),
              textField(data, 'password'),
            );
            location.assign('/conta/sessoes');
          }}
        >
          <TextField
            name="email"
            label="E-mail"
            type="email"
            autoComplete="username"
            maxLength={254}
          />
          <TextField
            name="password"
            label="Senha"
            type="password"
            autoComplete="current-password"
          />
        </Form>
        <Link href="/recuperar-senha">Esqueci minha senha</Link>
      </AuthCard>
    </Shell>
  );
}

export function RequestRecovery() {
  return (
    <Shell title="Recuperar senha">
      <AuthCard>
        <Form
          submit="Solicitar recuperação"
          protectedRoute={false}
          onSave={async (data, form) => {
            const receipt = await identityApi.requestReset(
              textField(data, 'email'),
            );
            form.reset();
            return receipt.message;
          }}
        >
          <TextField
            name="email"
            label="E-mail"
            type="email"
            autoComplete="email"
            maxLength={254}
          />
        </Form>
        <Link href="/login">Voltar para entrar</Link>
      </AuthCard>
    </Shell>
  );
}

export function TokenForm({ kind }: { kind: 'invitation' | 'reset' }) {
  const secret = useRef<string | null>(null);
  const validationRequest = useRef<Promise<void> | null>(null);
  const [state, setState] = useState<
    'loading' | 'ready' | 'invalid' | 'complete'
  >('loading');
  const invitation = kind === 'invitation';
  const heading = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!validationRequest.current) {
      secret.current = new URLSearchParams(location.hash.slice(1)).get('token');
      if (location.hash)
        history.replaceState(
          history.state,
          '',
          location.pathname + location.search,
        );
      const validation = invitation
        ? identityApi.validateInvitation
        : identityApi.validateReset;
      validationRequest.current = secret.current
        ? validation(secret.current)
        : Promise.reject();
    }

    let active = true;
    void validationRequest.current
      .then(() => {
        if (active) setState('ready');
      })
      .catch(() => {
        if (active) setState('invalid');
      });
    return () => {
      active = false;
    };
  }, [invitation]);

  useEffect(() => {
    if (state === 'complete' || state === 'invalid') heading.current?.focus();
  }, [state]);

  async function submit(data: FormData, form: HTMLFormElement) {
    const token = secret.current;
    if (!token) return;
    if (invitation) {
      await identityApi.acceptInvitation(
        token,
        textField(data, 'displayName'),
        textField(data, 'password'),
      );
    } else {
      await identityApi.resetPassword(token, textField(data, 'password'));
    }
    secret.current = null;
    form.reset();
    setState('complete');
  }

  return (
    <Shell title={invitation ? 'Aceitar convite' : 'Redefinir senha'}>
      <AuthCard>
        {state === 'loading' && <LoadingState label="Validando link" />}
        {state === 'ready' && (
          <Form
            onSave={submit}
            submit={invitation ? 'Aceitar convite' : 'Redefinir senha'}
            protectedRoute={false}
          >
            {invitation && (
              <TextField
                name="displayName"
                label="Nome"
                autoComplete="name"
                maxLength={120}
              />
            )}
            <SecretField name="password" label="Nova senha" />
          </Form>
        )}
        {state === 'invalid' && (
          <>
            <section ref={heading} tabIndex={-1}>
              <Alert tone="error" live="assertive" title="Link indisponível">
                {invitation
                  ? 'Solicite um novo convite ao administrador.'
                  : 'Solicite um novo link de recuperação.'}
              </Alert>
            </section>
            <Link href={invitation ? '/login' : '/recuperar-senha'}>
              {invitation ? 'Voltar para entrar' : 'Recuperar senha'}
            </Link>
          </>
        )}
        {state === 'complete' && (
          <>
            <section ref={heading} tabIndex={-1}>
              <Alert tone="success" live="polite">
                {invitation
                  ? 'Conta criada. Entre com seu e-mail e sua senha.'
                  : 'Senha redefinida. As sessões anteriores foram encerradas.'}
              </Alert>
            </section>
            <Link href="/login">Continuar para entrar</Link>
          </>
        )}
      </AuthCard>
    </Shell>
  );
}
