'use client';

import { usePathname } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Alert,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/feedback/states';
import { FormField } from '@/components/forms/fields';
import { Breadcrumb, Header } from '@/components/navigation/navigation';
import { Button, Card, Input, Link, Select } from '@/components/ui/primitives';
import { identityApi, IdentityRequestError } from './api';
import { ThemeSelector, useIdentityTheme } from './theme-provider';
import { access, type Identity, type Page, type Reason } from './types';

export function can(identity: Identity, ...codes: string[]) {
  return codes.some((code) => identity.capabilities.includes(code));
}

const adminLinks = [
  {
    href: '/administracao/usuarios',
    text: 'Usuários',
    permissions: access.users,
  },
  {
    href: '/administracao/equipes',
    text: 'Equipes',
    permissions: access.teams,
  },
  {
    href: '/administracao/convites',
    text: 'Convites',
    permissions: access.invitations,
  },
  {
    href: '/administracao/perfis-permissoes',
    text: 'Perfis e permissões',
    permissions: access.permissions,
  },
];

export function statusOf(error: unknown) {
  return error instanceof IdentityRequestError ? error.status : 0;
}

export function failureMessage(status: number) {
  switch (status) {
    case 401:
      return 'Confira suas credenciais ou entre novamente.';
    case 403:
      return 'Sua conta não tem autorização para esta ação.';
    case 404:
      return 'O registro solicitado está indisponível.';
    case 409:
      return 'Os dados ou o estado impediram a ação. Atualize a página e confira antes de tentar novamente.';
    case 413:
      return 'O conteúdo excede o limite de envio. Reduza os textos e tente novamente.';
    case 422:
      return 'Confira os dados informados e tente novamente.';
    case 429:
      return 'Muitas tentativas. Aguarde antes de tentar novamente.';
    default:
      return 'O serviço está indisponível. Tente novamente mais tarde.';
  }
}

export function useAction(protectedRoute = true) {
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    error: boolean;
  }>();

  async function run(action: () => Promise<string | void>) {
    if (locked.current) return false;
    locked.current = true;
    setBusy(true);
    setFeedback(undefined);
    try {
      const message = await action();
      if (message) setFeedback({ message, error: false });
      return true;
    } catch (error) {
      const status = statusOf(error);
      if (protectedRoute && status === 401)
        location.replace('/sessao-expirada');
      setFeedback({ message: failureMessage(status), error: true });
      return false;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return { busy, feedback, run };
}

export function Feedback({
  feedback,
}: {
  feedback?: { message: string; error: boolean };
}) {
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (feedback?.error) notice.current?.focus();
  }, [feedback]);
  return feedback ? (
    <div ref={notice} tabIndex={-1}>
      <Alert
        tone={feedback.error ? 'error' : 'success'}
        live={feedback.error ? 'assertive' : 'polite'}
      >
        {feedback.message}
      </Alert>
    </div>
  ) : null;
}

export function Shell({
  title,
  identity,
  children,
}: {
  title: string;
  identity?: Identity;
  children: ReactNode;
}) {
  const { theme } = useIdentityTheme();
  const heading = useRef<HTMLHeadingElement>(null);
  const current = usePathname();
  const logout = useAction();
  const sessionActivity = useRef(0);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [title]);

  useEffect(() => {
    if (!identity) return;

    const rememberActivity = () => {
      const now = Date.now();
      if (
        document.visibilityState !== 'visible' ||
        now < sessionActivity.current + 60_000
      )
        return;
      sessionActivity.current = now;
      // Report interaction from the foreground only; passive route visits never renew a session.
      void identityApi.activity().catch((error: unknown) => {
        if (statusOf(error) === 401) location.replace('/sessao-expirada');
      });
    };
    window.addEventListener('pointerdown', rememberActivity);
    window.addEventListener('keydown', rememberActivity);

    return () => {
      window.removeEventListener('pointerdown', rememberActivity);
      window.removeEventListener('keydown', rememberActivity);
    };
  }, [identity]);

  return (
    <div className="ds-root qa-identity" data-ds-theme={theme}>
      <a className="qa-skip" href="#conteudo-identidade">
        Ir para o conteúdo
      </a>
      <Header
        navigation={<strong className="qa-product">Plataforma QA</strong>}
        breadcrumb={
          identity && (
            <Breadcrumb
              items={[
                { id: 'identity', label: 'Identidade e acesso' },
                { id: current, label: title },
              ]}
            />
          )
        }
        actions={
          <div className="qa-actions">
            <ThemeSelector />
            {identity && (
              <Button
                variant="secondary"
                busy={logout.busy}
                onClick={() =>
                  void logout.run(async () => {
                    await identityApi.logout();
                    location.assign('/login');
                  })
                }
              >
                Sair
              </Button>
            )}
          </div>
        }
      />
      {identity && (
        <nav className="qa-auth-nav" aria-label="Conta e administração">
          <Link href="/projetos" current={current.startsWith('/projetos')}>
            Projetos
          </Link>
          <Link href="/conta/sessoes" current={current === '/conta/sessoes'}>
            Minhas sessões
          </Link>
          <Link href="/conta/senha" current={current === '/conta/senha'}>
            Alterar senha
          </Link>
          {adminLinks
            .filter(({ permissions }) => can(identity, ...permissions))
            .map(({ href, text }) => (
              <Link href={href} key={href} current={current === href}>
                {text}
              </Link>
            ))}
        </nav>
      )}
      <main
        className={identity ? 'qa-auth-main' : 'qa-public-main'}
        id="conteudo-identidade"
        tabIndex={-1}
      >
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        <Feedback feedback={logout.feedback} />
        {children}
      </main>
    </div>
  );
}

export function AuthCard({ children }: { children: ReactNode }) {
  return <Card className="qa-auth-card">{children}</Card>;
}

export function TextField({
  name,
  label,
  type = 'text',
  autoComplete,
  description,
  required = true,
  maxLength,
  minLength,
  defaultValue,
  pattern,
}: {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password';
  autoComplete?: string;
  description?: string;
  required?: boolean;
  maxLength?: number;
  minLength?: number;
  defaultValue?: string;
  pattern?: string;
}) {
  return (
    <FormField label={label} description={description} required={required}>
      {(props) => (
        <Input
          {...props}
          name={name}
          type={type}
          autoComplete={autoComplete}
          maxLength={maxLength}
          minLength={minLength}
          defaultValue={defaultValue}
          pattern={pattern}
        />
      )}
    </FormField>
  );
}

export function SecretField({ name, label }: { name: string; label: string }) {
  return (
    <TextField
      name={name}
      label={label}
      type="password"
      autoComplete="new-password"
      description="Use de 8 a 128 caracteres, com maiúscula, número e símbolo."
    />
  );
}

export function textField(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
}

export function Form({
  children,
  submit,
  onSave,
  protectedRoute = true,
}: {
  children: ReactNode;
  submit: string;
  onSave: (data: FormData, form: HTMLFormElement) => Promise<string | void>;
  protectedRoute?: boolean;
}) {
  const action = useAction(protectedRoute);

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    void action.run(() => onSave(data, form));
  }

  return (
    <form
      className="qa-form"
      method="post"
      onSubmit={submitForm}
      aria-busy={action.busy}
    >
      {children}
      <Button type="submit" busy={action.busy}>
        {submit}
      </Button>
      <Feedback feedback={action.feedback} />
    </form>
  );
}

const dateTime = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export function showDate(value: string) {
  const time = new Date(value);
  return Number.isNaN(time.getTime()) ? 'Indisponível' : dateTime.format(time);
}

export function usePage<T>(load: (cursor: string | null) => Promise<Page<T>>) {
  const [navigation, setNavigation] = useState<{
    owner: typeof load;
    cursors: (string | null)[];
  }>({ owner: load, cursors: [null] });
  const [revision, setRevision] = useState(0);
  const cursors = navigation.owner === load ? navigation.cursors : [null];
  const cursor = cursors.at(-1) ?? null;
  const [result, setResult] = useState<{
    owner: typeof load;
    cursor: string | null;
    revision: number;
    data?: Page<T>;
    error?: number;
  }>();
  const refresh = useCallback(() => setRevision((current) => current + 1), []);

  useEffect(() => {
    let active = true;
    void load(cursor)
      .then((data) => {
        if (active) setResult({ owner: load, cursor, revision, data });
      })
      .catch((error: unknown) => {
        const status = statusOf(error);
        if (!active) return;
        if (status === 401) location.replace('/sessao-expirada');
        setResult({ owner: load, cursor, revision, error: status });
      });
    return () => {
      active = false;
    };
  }, [cursor, load, revision]);

  const current =
    result?.owner === load &&
    result.cursor === cursor &&
    result.revision === revision
      ? result
      : null;
  const nextCursor = current?.data?.nextCursor;

  return {
    data: current?.data?.items,
    response: current?.data,
    error: current?.error,
    loading: current === null,
    refresh,
    pageNumber: cursors.length,
    next: nextCursor
      ? () => setNavigation({ owner: load, cursors: [...cursors, nextCursor] })
      : undefined,
    previous:
      cursors.length > 1
        ? () => setNavigation({ owner: load, cursors: cursors.slice(0, -1) })
        : undefined,
  };
}

export function PageContent<T>({
  page,
  children,
}: {
  page: ReturnType<typeof usePage<T>>;
  children: (rows: T[]) => ReactNode;
}) {
  if (page.loading) return <LoadingState />;
  if (page.error !== undefined)
    return (
      <ErrorState
        title="Falha na consulta"
        description={failureMessage(page.error)}
        onRetry={page.refresh}
      />
    );
  return (
    <>
      {page.data?.length ? children(page.data) : <EmptyState />}
      {(page.next || page.previous) && (
        <nav aria-label="Paginação" className="qa-actions qa-pagination">
          <Button
            variant="secondary"
            disabled={!page.previous}
            onClick={page.previous}
          >
            Anterior
          </Button>
          <span aria-live="polite">Página {page.pageNumber}</span>
          <Button variant="secondary" disabled={!page.next} onClick={page.next}>
            Próxima
          </Button>
        </nav>
      )}
    </>
  );
}

const reasons: Record<Reason, string> = {
  ACCESS_REVIEW: 'Revisão de acesso',
  ACCESS_RESTORED: 'Acesso restaurado',
  SECURITY_RESPONSE: 'Resposta de segurança',
  ROLE_CHANGE: 'Alteração de perfil',
  TEAM_REORGANIZATION: 'Reorganização da equipe',
};

export function ReasonField({
  value,
  onChange,
  allowed,
}: {
  value: Reason;
  onChange: (reason: Reason) => void;
  allowed: readonly Reason[];
}) {
  return (
    <FormField label="Motivo" required>
      {(props) => (
        <Select
          {...props}
          value={value}
          onChange={(event) => {
            const reason = allowed.find(
              (candidate) => candidate === event.target.value,
            );
            if (reason) onChange(reason);
          }}
        >
          {allowed.map((reason) => (
            <option key={reason} value={reason}>
              {reasons[reason]}
            </option>
          ))}
        </Select>
      )}
    </FormField>
  );
}
