'use client';

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/feedback/states';
import { FormField } from '@/components/forms/fields';
import { ConfirmationDialog } from '@/components/ui/overlays';
import {
  Button,
  Input,
  Link,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { get, mutate } from '@/features/identity/api';
import {
  Feedback,
  failureMessage,
  statusOf,
  useAction,
  usePage,
} from '@/features/identity/common';
import type { Page } from '@/features/identity/types';
import { rememberListPosition } from '@/features/identity/list-position';

export function ProjectRecord({
  href,
  title,
  code,
}: {
  href: string;
  title: string;
  code: string;
}) {
  return (
    <div className="qa-project-record">
      <Link href={href} onClick={rememberListPosition}>
        {title}
      </Link>
      <code>{code}</code>
    </div>
  );
}

export type Value = Record<string, unknown>;
export type Verb = 'POST' | 'PATCH' | 'PUT';
export type Option = { id: string; label: string };
export type Row = {
  id: string;
  label?: string;
  name?: string;
  title?: string;
  code?: string;
};
export type PageFilter = Record<string, string | undefined>;

export function pagePath(
  path: string,
  cursor: string | null,
  filters?: PageFilter,
) {
  const query = new URLSearchParams({ limit: '25' });
  if (cursor) query.set('cursor', cursor);
  Object.entries(filters ?? {}).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  return path + '?' + query;
}

export function Resource<T>({
  path,
  children,
  placeholder = (state) => state,
}: {
  path: string;
  children: (data: T, refresh: () => void) => ReactNode;
  placeholder?: (state: ReactNode) => ReactNode;
}) {
  const [generation, setGeneration] = useState(0);
  const refresh = () => setGeneration((value) => value + 1);
  const [result, setResult] = useState<{
    path: string;
    generation: number;
    data?: T;
    error?: number;
  }>();
  useEffect(() => {
    let mounted = true;
    void get<T>(path).then(
      (data) => {
        if (mounted) setResult({ data, path, generation });
      },
      (error: unknown) => {
        if (!mounted) return;
        const status = statusOf(error);
        if (status === 401) location.replace('/sessao-expirada');
        setResult({ path, generation, error: status });
      },
    );
    return () => {
      mounted = false;
    };
  }, [path, generation]);

  if (result?.path !== path) return placeholder(<LoadingState />);
  if (result.error !== undefined) {
    return placeholder(
      <ErrorState
        title="Falha na consulta"
        description={failureMessage(result.error)}
        onRetry={refresh}
      />,
    );
  }
  return result.data === undefined ? (
    <EmptyState />
  ) : (
    <div aria-busy={result.generation !== generation}>
      {children(result.data, refresh)}
    </div>
  );
}

export function Listing<T>({
  path,
  filters,
  revision,
  rememberPage,
  children,
}: {
  path: string;
  filters?: PageFilter;
  revision?: string | number;
  rememberPage?: boolean;
  children: (rows: T[], refresh: () => void, response?: Page<T>) => ReactNode;
}) {
  const start = pagePath(path, null, filters);
  const loader = useCallback(
    (cursor: string | null) => {
      const query = new URLSearchParams(start.split('?')[1]);
      if (cursor) query.set('cursor', cursor);
      return get<Page<T>>(path + '?' + query);
    },
    [path, start],
  );
  const load = useCallback(
    (cursor: string | null) => {
      // A new parent revision invalidates the list, even when filters are unchanged.
      void revision;
      return loader(cursor);
    },
    [loader, revision],
  );
  const list = usePage<T>(
    load,
    rememberPage ? 'qa:list-page:' + start : undefined,
  );
  if (list.loading) return <LoadingState />;
  if (list.error !== undefined)
    return (
      <ErrorState
        title="Falha na consulta"
        description={failureMessage(list.error)}
        onRetry={list.refresh}
      />
    );
  return (
    <>
      {children(list.data ?? [], list.refresh, list.response)}
      {(list.next || list.previous) && (
        <nav aria-label="Paginação" className="qa-actions qa-pagination">
          <Button
            variant="secondary"
            disabled={!list.previous}
            onClick={list.previous}
          >
            Anterior
          </Button>
          <span>Página {list.pageNumber}</span>
          <Button variant="secondary" disabled={!list.next} onClick={list.next}>
            Próxima
          </Button>
        </nav>
      )}
    </>
  );
}

export function Field({
  name,
  label,
  description,
  required,
  value,
  options,
  multiline,
  type,
  min,
  max,
  maxLength,
  pattern,
  omitPlaceholder,
}: {
  name: string;
  label: string;
  description?: string;
  required?: boolean;
  value?: string | number;
  options?: Option[];
  multiline?: boolean;
  type?: string;
  min?: number;
  max?: number;
  maxLength?: number;
  pattern?: string;
  omitPlaceholder?: boolean;
}) {
  return (
    <FormField label={label} required={required} description={description}>
      {(props) =>
        options ? (
          <Select {...props} name={name} defaultValue={value ?? ''}>
            {!omitPlaceholder && <option value="">Selecione</option>}
            {options.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        ) : multiline ? (
          <Textarea
            {...props}
            name={name}
            defaultValue={value}
            maxLength={maxLength}
          />
        ) : (
          <Input
            {...props}
            name={name}
            type={type}
            defaultValue={value}
            min={min}
            max={max}
            maxLength={maxLength}
            pattern={pattern}
          />
        )
      }
    </FormField>
  );
}

export function text(data: FormData, name: string) {
  return String(data.get(name) ?? '').trim();
}

export function ActionForm({
  method,
  path,
  label,
  build,
  after,
  children,
  confirm,
  cancel,
  secondary = false,
  danger = false,
  editor = false,
}: {
  method: Verb;
  path: string | ((form: FormData) => string);
  label: string;
  build: (form: FormData) => Value;
  after?: (response: unknown) => void;
  children?: ReactNode;
  confirm?: string;
  cancel?: string;
  secondary?: boolean;
  danger?: boolean;
  editor?: boolean;
}) {
  const action = useAction();
  const [pending, setPending] = useState<FormData>();
  async function save(data: FormData) {
    let response: unknown;
    const ok = await action.run(async () => {
      response = await mutate(
        method,
        typeof path === 'function' ? path(data) : path,
        build(data),
      );
      return 'Alteração registrada.';
    });
    if (ok) after?.(response);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (confirm) setPending(data);
    else void save(data);
  }
  return (
    <form
      className={editor ? 'qa-form qa-editor' : 'qa-form'}
      onSubmit={submit}
    >
      {children}
      <Feedback feedback={action.feedback} />
      <div className={cancel ? 'qa-actions qa-editor-actions' : 'qa-actions'}>
        <Button
          type="submit"
          variant={danger ? 'danger' : secondary ? 'secondary' : 'primary'}
          busy={action.busy}
        >
          {label}
        </Button>
        {cancel && <Link href={cancel}>Cancelar</Link>}
      </div>
      {confirm && (
        <ConfirmationDialog
          open={pending !== undefined}
          title={label}
          message={confirm}
          onCancel={() => setPending(undefined)}
          onConfirm={() => {
            if (!pending) return;
            setPending(undefined);
            void save(pending);
          }}
        />
      )}
    </form>
  );
}

export function Choices({
  path,
  name,
  label,
  required = true,
  value,
}: {
  path: string;
  name: string;
  label: string;
  required?: boolean;
  value?: string;
}) {
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [selected, setSelected] = useState(value ?? '');
  const [known, setKnown] = useState<Option | undefined>(
    value ? { id: value, label: 'Seleção atual' } : undefined,
  );
  return (
    <>
      <FormField label={'Buscar opções para ' + label.toLocaleLowerCase()}>
        {(props) => (
          <Input
            {...props}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        )}
      </FormField>
      <Button type="button" variant="secondary" onClick={() => setTerm(search)}>
        Buscar opções
      </Button>
      <Resource<Page<Option>> path={pagePath(path, null, { s: term })}>
        {({ items }) => (
          <FormField label={label} required={required}>
            {(props) => (
              <Select
                {...props}
                name={name}
                value={selected}
                onChange={(event) => {
                  setSelected(event.target.value);
                  setKnown(
                    items.find((item) => item.id === event.target.value),
                  );
                }}
              >
                <option value="">Selecione</option>
                {known && !items.some((item) => item.id === known.id) && (
                  <option value={known.id}>{known.label}</option>
                )}
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        )}
      </Resource>
    </>
  );
}
