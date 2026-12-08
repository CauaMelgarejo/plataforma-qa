import { CircleAlert, FolderOpen, Search } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Badge, Button, Icon } from '../ui/primitives';
import type { Tone } from '../ui/primitives';

type EmptyStateProps = {
  title?: string;
  description?: ReactNode;
  action?: ReactNode;
  kind?: 'empty' | 'filtered';
};

export function EmptyState({
  title,
  description,
  action,
  kind = 'empty',
}: EmptyStateProps) {
  const filtered = kind === 'filtered';

  return (
    <div className="ds-state" data-kind={kind}>
      <Icon icon={filtered ? Search : FolderOpen} size={24} />
      <h3>
        {title ??
          (filtered
            ? 'Nenhum resultado encontrado'
            : 'Nenhum registro disponível')}
      </h3>
      {description && <p>{description}</p>}
      {action && <div className="ds-state-actions">{action}</div>}
    </div>
  );
}

type StatusIndicatorProps = {
  tone?: Tone;
  icon?: LucideIcon;
  announce?: boolean;
  children: ReactNode;
};

export function StatusIndicator({
  tone = 'neutral',
  icon,
  announce = false,
  children,
}: StatusIndicatorProps) {
  return (
    <Badge
      data-status=""
      icon={icon}
      role={announce ? 'status' : undefined}
      tone={tone}
    >
      {!icon && <span aria-hidden="true" className="ds-status-dot" />}
      {children}
    </Badge>
  );
}

type AlertProps = {
  title?: string;
  tone?: Tone;
  live?: 'polite' | 'assertive';
  children: ReactNode;
};

export function Alert({ title, tone = 'info', live, children }: AlertProps) {
  const role =
    live === 'assertive' ? 'alert' : live === 'polite' ? 'status' : undefined;

  return (
    <div className="ds-alert" data-tone={tone} role={role}>
      {title && <p className="ds-alert-title">{title}</p>}
      <div>{children}</div>
    </div>
  );
}

export function Skeleton({
  className = '',
  ...props
}: ComponentPropsWithRef<'div'>) {
  return (
    <div {...props} aria-hidden="true" className={`ds-skeleton ${className}`} />
  );
}

export function Spinner({ label = 'Carregando' }: { label?: string }) {
  return (
    <span className="ds-spinner" role="status">
      <span aria-hidden="true" className="ds-spinner-mark" />
      <span>{label}</span>
    </span>
  );
}

type ErrorStateProps = {
  title: string;
  description?: ReactNode;
  onRetry?: () => void;
  busy?: boolean;
  retryLabel?: string;
};

export function ErrorState({
  title,
  description,
  onRetry,
  busy = false,
  retryLabel = 'Tentar novamente',
}: ErrorStateProps) {
  return (
    <div className="ds-state ds-error-state">
      <Icon icon={CircleAlert} size={24} />
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {onRetry && (
        <div className="ds-state-actions">
          <Button busy={busy} onClick={onRetry} variant="secondary">
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

type LoadingStateProps = { label?: string; description?: ReactNode };

export function LoadingState({
  label = 'Carregando',
  description,
}: LoadingStateProps) {
  return (
    <div className="ds-state ds-loading-state" role="status">
      <span aria-hidden="true" className="ds-spinner-mark" />
      <strong>{label}</strong>
      {description && <p>{description}</p>}
    </div>
  );
}
