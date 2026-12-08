'use client';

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
import { Header } from '@/components/navigation/navigation';
import { Button, Card, Input, Select } from '@/components/ui/primitives';
import { identityApi, IdentityRequestError } from './api';
import { ThemeSelector, useIdentityTheme } from './theme-provider';
import { AppShellNavigation, type ShellProject } from './app-shell';
import type { Identity, Page, Reason } from './types';

export function can(identity: Identity, ...codes: string[]) {
  return codes.some((code) => identity.capabilities.includes(code));
}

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
  description,
  action,
  project,
  projectContext = 'header',
  identity,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  project?: ShellProject;
  projectContext?: 'header' | 'page';
  identity?: Identity;
  children: ReactNode;
}) {
  const { theme } = useIdentityTheme();
  const heading = useRef<HTMLHeadingElement>(null);
  const main = useRef<HTMLElement>(null);
  const logout = useAction();
  const sessionActivity = useRef(0);

  useEffect(() => {
    const sectionHeading =
      main.current?.querySelector<HTMLElement>('h1[tabindex="-1"]');
    (heading.current ?? sectionHeading ?? main.current)?.focus({
      preventScroll: true,
    });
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

  const content = (
    <main
      className={
        project
          ? 'qa-auth-main qa-project-main'
          : identity
            ? 'qa-auth-main'
            : 'qa-public-main'
      }
      id="conteudo-identidade"
      ref={main}
      tabIndex={-1}
    >
      {!project && (
        <div className="qa-page-header">
          <div>
            <h1 ref={heading} tabIndex={-1}>
              {title}
            </h1>
            {description && <p>{description}</p>}
          </div>
          {action}
        </div>
      )}
      <Feedback feedback={logout.feedback} />
      {children}
    </main>
  );

  return (
    <div className="ds-root qa-identity" data-ds-theme={theme}>
      <a className="qa-skip" href="#conteudo-identidade">
        Ir para o conteúdo
      </a>
      {identity ? (
        <AppShellNavigation
          title={title}
          identity={identity}
          project={project}
          projectContext={projectContext}
          busy={logout.busy}
          onLogout={() =>
            void logout.run(async () => {
              await identityApi.logout();
              location.assign('/login');
            })
          }
        >
          {content}
        </AppShellNavigation>
      ) : (
        <>
          <Header
            navigation={<strong className="qa-product">Plataforma QA</strong>}
            breadcrumb={null}
            actions={<ThemeSelector />}
          />
          {content}
        </>
      )}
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

export function usePage<T>(
  load: (cursor: string | null) => Promise<Page<T>>,
  remember?: string,
) {
  const [navigation, setNavigation] = useState<{
    owner: typeof load;
    cursors: (string | null)[];
  }>(() => {
    try {
      const saved: unknown =
        remember && typeof window !== 'undefined'
          ? JSON.parse(sessionStorage.getItem(remember) ?? 'null')
          : null;
      if (
        Array.isArray(saved) &&
        saved[0] === null &&
        saved
          .slice(1)
          .every(
            (entry) =>
              typeof entry === 'string' && /^[A-Za-z0-9_-]{1,256}$/.test(entry),
          )
      ) {
        return { owner: load, cursors: saved };
      }
    } catch {
      // Storage is optional.
    }
    return { owner: load, cursors: [null] };
  });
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
        if (status === 422 && remember && cursor) {
          try {
            sessionStorage.removeItem(remember);
          } catch {
            /* Storage is optional. */
          }
          setNavigation({ owner: load, cursors: [null] });
          return;
        }
        setResult({ owner: load, cursor, revision, error: status });
      });
    return () => {
      active = false;
    };
  }, [cursor, load, remember, revision]);

  const current =
    result?.owner === load &&
    result.cursor === cursor &&
    result.revision === revision
      ? result
      : null;
  const nextCursor = current?.data?.nextCursor;
  function go(next: (string | null)[]) {
    if (remember) {
      try {
        sessionStorage.setItem(remember, JSON.stringify(next));
      } catch {
        /* Storage is optional. */
      }
    }
    setNavigation({ owner: load, cursors: next });
  }

  return {
    data: current?.data?.items,
    response: current?.data,
    error: current?.error,
    loading: current === null,
    refresh,
    pageNumber: cursors.length,
    next: nextCursor ? () => go([...cursors, nextCursor]) : undefined,
    previous: cursors.length > 1 ? () => go(cursors.slice(0, -1)) : undefined,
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
