'use client';

import { useState } from 'react';
import { Button, Select } from '@/components/ui/primitives';
import { Dialog } from '@/components/ui/overlays';
import { FormField } from '@/components/forms/fields';
import { Feedback, ReasonField, TextField, useAction } from './common';
import type { Reason } from './types';

export const uuidPattern =
  '[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}';

export function IdField({ label }: { label: string }) {
  return (
    <TextField
      name="id"
      label={label}
      pattern={uuidPattern}
      maxLength={36}
      autoComplete="off"
    />
  );
}

export function FilterChoice({
  value,
  onChange,
  label,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  options: Record<string, string>;
}) {
  return (
    <div className="qa-search">
      <FormField label={label}>
        {(props) => (
          <Select
            {...props}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          >
            {Object.entries(options).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
        )}
      </FormField>
    </div>
  );
}

type Operation = {
  title: string;
  description: string;
  reasons: readonly [Reason, ...Reason[]];
  apply: (reason: Reason) => Promise<unknown>;
  success: string;
};

export function ReasonDialog({
  operation,
  onClose,
  onSuccess,
}: {
  operation: Operation;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [reason, setReason] = useState<Reason>(operation.reasons[0]);
  const action = useAction();

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !action.busy) onClose();
      }}
      title={operation.title}
      description={operation.description}
    >
      <div className="qa-stack">
        <ReasonField
          value={reason}
          onChange={setReason}
          allowed={operation.reasons}
        />
        <div className="qa-actions">
          <Button variant="secondary" disabled={action.busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            busy={action.busy}
            onClick={() =>
              void action
                .run(async () => {
                  await operation.apply(reason);
                  return operation.success;
                })
                .then((succeeded) => {
                  if (succeeded) onSuccess?.();
                })
            }
          >
            Confirmar
          </Button>
        </div>
        <Feedback feedback={action.feedback} />
      </div>
    </Dialog>
  );
}
