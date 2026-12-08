'use client';

import type { LucideIcon, LucideProps } from 'lucide-react';
import type { ComponentPropsWithRef, ReactNode } from 'react';

export type Tone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  busy?: boolean;
};

export function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  busy = false,
  disabled,
  onClick,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const inactive =
    busy ||
    props['aria-disabled'] === true ||
    props['aria-disabled'] === 'true';

  return (
    <button
      {...props}
      aria-busy={busy || props['aria-busy']}
      aria-disabled={inactive || undefined}
      className={`ds-btn ${className}`}
      data-variant={variant}
      data-size={size}
      disabled={disabled}
      onClick={(event) => {
        if (inactive) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        onClick?.(event);
      }}
      type={type}
    >
      {busy && <span aria-hidden="true" className="ds-spinner-mark" />}
      {children}
    </button>
  );
}

type FieldOptions = { invalid?: boolean };

export function Input({
  invalid,
  className = '',
  ...props
}: ComponentPropsWithRef<'input'> & FieldOptions) {
  return (
    <input
      {...props}
      aria-invalid={invalid ?? props['aria-invalid']}
      className={`ds-input ${className}`}
    />
  );
}

export function Textarea({
  invalid,
  className = '',
  ...props
}: ComponentPropsWithRef<'textarea'> & FieldOptions) {
  return (
    <textarea
      {...props}
      aria-invalid={invalid ?? props['aria-invalid']}
      className={`ds-input ds-textarea ${className}`}
    />
  );
}

export function Select({
  invalid,
  className = '',
  ...props
}: ComponentPropsWithRef<'select'> & FieldOptions) {
  return (
    <select
      {...props}
      aria-invalid={invalid ?? props['aria-invalid']}
      className={`ds-input ds-select ${className}`}
    />
  );
}

type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type'> & {
  indeterminate?: boolean;
};

export function Checkbox({
  indeterminate = false,
  className = '',
  ref,
  ...props
}: CheckboxProps) {
  return (
    <input
      {...props}
      className={`ds-choice ${className}`}
      ref={(input) => {
        if (input) input.indeterminate = indeterminate;
        if (typeof ref === 'function') return ref(input);
        if (ref) ref.current = input;
      }}
      type="checkbox"
    />
  );
}

export function Radio({
  className = '',
  ...props
}: Omit<ComponentPropsWithRef<'input'>, 'type'>) {
  return <input {...props} className={`ds-choice ${className}`} type="radio" />;
}

type BadgeProps = ComponentPropsWithRef<'span'> & {
  tone?: Tone;
  icon?: LucideIcon;
};

export function Badge({
  tone = 'neutral',
  icon,
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span {...props} className={`ds-badge ${className}`} data-tone={tone}>
      {icon && <Icon icon={icon} size={16} />}
      {children}
    </span>
  );
}

type SeparatorProps = ComponentPropsWithRef<'div'> & {
  orientation?: 'horizontal' | 'vertical';
  decorative?: boolean;
};

export function Separator({
  orientation = 'horizontal',
  decorative = true,
  className = '',
  ...props
}: SeparatorProps) {
  return (
    <div
      {...props}
      aria-hidden={decorative || undefined}
      aria-orientation={decorative ? undefined : orientation}
      className={`ds-separator ${className}`}
      data-orientation={orientation}
      role={decorative ? undefined : 'separator'}
    />
  );
}

type IconProps = Omit<LucideProps, 'aria-label' | 'aria-hidden'> & {
  icon: LucideIcon;
  label?: string;
};

export function Icon({
  icon: Glyph,
  label,
  size = 20,
  className = '',
  ...props
}: IconProps) {
  return (
    <Glyph
      {...props}
      aria-hidden={!label || undefined}
      aria-label={label}
      className={`ds-icon ${className}`}
      focusable="false"
      role={label ? 'img' : undefined}
      size={size}
    />
  );
}

export function Link({
  current,
  appearance,
  className = '',
  ...props
}: ComponentPropsWithRef<'a'> & {
  current?: boolean;
  appearance?: 'primary' | 'secondary';
}) {
  return (
    <a
      {...props}
      aria-current={current ? 'page' : props['aria-current']}
      className={`${appearance ? 'ds-btn' : 'ds-link'} ${className}`}
      data-variant={appearance}
    />
  );
}

type CardProps = ComponentPropsWithRef<'div'> & {
  heading?: ReactNode;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  footer?: ReactNode;
  elevated?: boolean;
};

export function Card({
  heading,
  headingLevel = 2,
  footer,
  elevated = false,
  className = '',
  children,
  ...props
}: CardProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <div
      {...props}
      className={`ds-card ${className}`}
      data-elevated={elevated || undefined}
    >
      {heading && <Heading className="ds-card-heading">{heading}</Heading>}
      {children}
      {footer && <div className="ds-card-footer">{footer}</div>}
    </div>
  );
}
