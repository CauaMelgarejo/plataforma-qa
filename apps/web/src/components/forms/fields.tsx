import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';

type LabelProps = ComponentPropsWithRef<'label'> & { required?: boolean };

export function Label({
  required = false,
  className = '',
  children,
  ...props
}: LabelProps) {
  return (
    <label {...props} className={`ds-label ${className}`}>
      {children}
      {required && (
        <span aria-hidden="true" className="ds-required">
          {' '}
          (obrigatório)
        </span>
      )}
    </label>
  );
}

type ValidationMessageProps = ComponentPropsWithRef<'p'> & {
  tone?: 'error' | 'help';
  announce?: boolean;
};

export function ValidationMessage({
  tone = 'error',
  announce = tone === 'error',
  className = '',
  ...props
}: ValidationMessageProps) {
  return (
    <p
      {...props}
      aria-live={announce ? 'polite' : undefined}
      className={`ds-validation ${className}`}
      data-validation={tone}
    />
  );
}

type FormControlProps = {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
  required: boolean;
};

type FormFieldProps = {
  id?: string;
  label: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  children: (props: FormControlProps) => ReactNode;
};

export function FormField({
  id,
  label,
  description,
  error,
  required = false,
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const controlId = id ?? `ds-field-${generatedId}`;
  const descriptionId = `${controlId}-help`;
  const errorId = `${controlId}-error`;
  const describedBy = [
    description ? descriptionId : undefined,
    error ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="ds-field">
      <Label htmlFor={controlId} required={required}>
        {label}
      </Label>
      {children({
        id: controlId,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? true : undefined,
        required,
      })}
      {description && (
        <ValidationMessage id={descriptionId} tone="help">
          {description}
        </ValidationMessage>
      )}
      <ValidationMessage id={errorId}>{error}</ValidationMessage>
    </div>
  );
}
