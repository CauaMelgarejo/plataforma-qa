'use client';

import { X } from 'lucide-react';
import {
  type ReactNode,
  type RefObject,
  useId,
  useLayoutEffect,
  useRef,
} from 'react';
import { Button } from './primitives';

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  initialFocus?: RefObject<HTMLElement | null>;
  wide?: boolean;
};

type DrawerSide = 'right' | 'left' | 'bottom';

function ModalFrame({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  initialFocus,
  wide,
  side,
  role,
}: DialogProps & { side?: DrawerSide; role?: 'alertdialog' }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const hasDescription = description !== undefined && description !== null;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    const opener = document.activeElement;
    dialog.showModal();

    const requestedFocus = initialFocus?.current;
    const focusTarget =
      requestedFocus && dialog.contains(requestedFocus)
        ? requestedFocus
        : closeRef.current;
    focusTarget?.focus({ preventScroll: true });

    return () => {
      if (dialog.open) dialog.close();
      if (
        opener instanceof HTMLElement &&
        opener !== document.body &&
        opener.isConnected &&
        !dialog.contains(opener) &&
        document.activeElement !== opener
      ) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open, initialFocus]);

  return (
    <dialog
      ref={dialogRef}
      className="ds-dialog"
      data-wide={wide || undefined}
      data-side={side}
      role={role}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={hasDescription ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
      onClose={(event) => {
        if (open && !event.currentTarget.open) onOpenChange(false);
      }}
    >
      <header className="ds-dialog-header">
        <div className="ds-dialog-heading">
          <h2 id={titleId}>{title}</h2>
          {hasDescription && <div id={descriptionId}>{description}</div>}
        </div>
        <Button
          ref={closeRef}
          variant="secondary"
          size="sm"
          type="button"
          aria-label="Fechar"
          onClick={() => onOpenChange(false)}
        >
          <X size={18} aria-hidden="true" />
        </Button>
      </header>
      {children != null && <div className="ds-dialog-body">{children}</div>}
      {footer != null && <footer className="ds-dialog-footer">{footer}</footer>}
    </dialog>
  );
}

export function Dialog(props: DialogProps) {
  return <ModalFrame {...props} />;
}

export function Drawer({
  side = 'right',
  ...props
}: DialogProps & { side?: DrawerSide }) {
  return <ModalFrame {...props} side={side} />;
}

type ConfirmationDialogProps = {
  open: boolean;
  title: string;
  message: ReactNode;
  children?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  busy?: boolean;
};

export function ConfirmationDialog({
  open,
  title,
  message,
  children,
  onConfirm,
  onCancel,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'default',
  busy = false,
}: ConfirmationDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmed = useRef(false);

  useLayoutEffect(() => {
    if (!open) confirmed.current = false;
  }, [open]);

  return (
    <ModalFrame
      open={open}
      title={title}
      description={message}
      role="alertdialog"
      initialFocus={cancelRef}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      footer={
        <>
          <Button
            ref={cancelRef}
            variant="secondary"
            type="button"
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            type="button"
            busy={busy}
            onClick={() => {
              if (busy || confirmed.current) return;
              confirmed.current = true;
              onConfirm();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </ModalFrame>
  );
}
