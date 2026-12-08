'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { get, mutate } from '@/features/identity/api';
import { failureMessage, statusOf } from '@/features/identity/common';
import type { Attempt, Command, StepDraft } from './execution-model';

type Draft = {
  steps: Record<string, StepDraft>;
  notes?: string;
  revision?: number;
};
type SaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'failed';
const clean: Draft = { steps: {} };

function hasChanges(draft: Draft) {
  return draft.notes !== undefined || Object.keys(draft.steps).length > 0;
}

function restore(key: string): Draft {
  try {
    const value = sessionStorage.getItem(key);
    return value ? (JSON.parse(value) as Draft) : clean;
  } catch {
    return clean;
  }
}

export function useRunner(
  initial: Attempt,
  endpoint: string,
  identityId: string,
  writable: boolean,
) {
  const draftKey = 'qa-runner:' + identityId + ':' + initial.id;
  const [attempt, setAttempt] = useState(initial);
  const [draft, setDraft] = useState<Draft>(clean);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [message, setMessage] = useState('');
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draftStored, setDraftStored] = useState(false);
  const current = useRef(initial);
  const pending = useRef<Draft>(clean);
  const lock = useRef(false);
  const lastInteraction = useRef(0);
  const lastHeartbeat = useRef(0);
  const requestPath = endpoint + '/' + initial.id;
  const hasPending = hasChanges(draft);
  const ownsAttempt = writable && identityId === attempt.assigneeId;

  const update = useCallback((next: Attempt) => {
    current.current = next;
    setAttempt(next);
  }, []);

  const storeDraft = useCallback(
    (value: Draft) => {
      pending.current = value;
      setDraft(value);
      try {
        if (!hasChanges(value)) sessionStorage.removeItem(draftKey);
        else sessionStorage.setItem(draftKey, JSON.stringify(value));
        setDraftStored(hasChanges(value));
      } catch {
        // The draft stays in memory if storage is disabled.
        setDraftStored(false);
      }
    },
    [draftKey],
  );

  useEffect(() => {
    if (!writable) return;
    const load = window.setTimeout(() => {
      if (hasChanges(pending.current)) return;
      const value = restore(draftKey);
      if (!hasChanges(value)) return;
      storeDraft(value);
      if (value.revision !== current.current.revision) {
        setStatus('failed');
        setConflict(true);
        setMessage(
          'Revise a versão atual antes de salvar o rascunho desta sessão.',
        );
      } else {
        setStatus('pending');
      }
    }, 0);
    return () => window.clearTimeout(load);
  }, [draftKey, storeDraft, writable]);

  useEffect(() => {
    if (!hasPending) return;
    const confirmLeaving = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', confirmLeaving);
    return () => window.removeEventListener('beforeunload', confirmLeaving);
  }, [hasPending]);

  const perform = useCallback(
    async (command: Command, saving = false) => {
      if (lock.current || !writable) return false;
      lock.current = true;
      setBusy(true);
      if (saving) setStatus('saving');
      if (command.action !== 'heartbeat') setMessage('');
      try {
        const previous = current.current;
        const next = await mutate<Attempt>('PATCH', requestPath, {
          revision: previous.revision,
          ...command,
        });
        update(next);
        if (
          next.state !== previous.state ||
          next.assigneeId !== previous.assigneeId ||
          (command.action === 'save' && command.idleMinutes !== undefined)
        )
          window.dispatchEvent(new Event('qa:execution-changed'));
        if (saving) setStatus('saved');
        if (command.action !== 'heartbeat') setConflict(false);
        return true;
      } catch (error) {
        const code = statusOf(error);
        if (saving) setStatus('failed');
        if (code === 409 && saving) {
          setConflict(true);
          setMessage(
            'A revisão mudou. Revise a versão atual antes de salvar novamente.',
          );
        } else if (command.action !== 'heartbeat') {
          setMessage(failureMessage(code));
        }
        return false;
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    [requestPath, update, writable],
  );

  const flushOne = useCallback(async () => {
    if (lock.current) return;
    const queued = pending.current;
    const step = Object.values(queued.steps).find(
      (item) => item.result !== 'FAILED' || item.actual.trim().length > 0,
    );
    if (!step && queued.notes === undefined) return;
    const notes = queued.notes;
    const ok = await perform({ action: 'save', step, notes }, true);
    if (!ok) return;
    const latest = pending.current;
    const steps = { ...latest.steps };
    if (step && steps[step.id] === step) delete steps[step.id];
    storeDraft({
      steps,
      notes: latest.notes === notes ? undefined : latest.notes,
      revision: current.current.revision,
    });
  }, [perform, storeDraft]);

  useEffect(() => {
    const editable = attempt.state === 'RUNNING' || attempt.state === 'PAUSED';
    if (!ownsAttempt || !editable || !hasPending || status === 'failed' || busy)
      return;
    const debounce = window.setTimeout(() => void flushOne(), 650);
    return () => window.clearTimeout(debounce);
  }, [attempt.state, busy, draft, flushOne, hasPending, ownsAttempt, status]);

  useEffect(() => {
    if (attempt.state !== 'RUNNING' && attempt.state !== 'PAUSED') return;
    const tick = window.setInterval(() => {
      if (lock.current || document.visibilityState !== 'visible') return;
      if (hasPending || conflict) return;
      if (
        ownsAttempt &&
        attempt.state === 'RUNNING' &&
        lastInteraction.current > lastHeartbeat.current
      ) {
        lastHeartbeat.current = Date.now();
        void perform({ action: 'heartbeat' });
        return;
      }
      const before = current.current;
      void get<Attempt>(requestPath).then(
        (next) => {
          if (
            !lock.current &&
            current.current === before &&
            !hasChanges(pending.current)
          ) {
            update(next);
            if (
              next.state !== before.state ||
              next.assigneeId !== before.assigneeId
            )
              window.dispatchEvent(new Event('qa:execution-changed'));
          }
        },
        () => undefined,
      );
    }, 15000);
    return () => window.clearInterval(tick);
  }, [
    attempt.state,
    conflict,
    hasPending,
    perform,
    requestPath,
    update,
    ownsAttempt,
  ]);

  function queueStep(value: StepDraft) {
    storeDraft({
      ...pending.current,
      revision: pending.current.revision ?? current.current.revision,
      steps: { ...pending.current.steps, [value.id]: value },
    });
    if (!conflict) setStatus('pending');
  }

  function queueNotes(value: string) {
    storeDraft({
      ...pending.current,
      notes: value,
      revision: pending.current.revision ?? current.current.revision,
    });
    if (!conflict) setStatus('pending');
  }

  async function retry() {
    if (conflict) return;
    setStatus('pending');
  }

  async function reloadRevision() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const next = await get<Attempt>(requestPath);
      update(next);
      storeDraft({ ...pending.current, revision: next.revision });
      setConflict(false);
      setStatus('pending');
      setMessage('');
    } catch (error) {
      setMessage(failureMessage(statusOf(error)));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return {
    attempt,
    draft,
    hasPending,
    draftStored,
    status,
    message,
    busy,
    conflict,
    markInteraction: () => {
      if (ownsAttempt) lastInteraction.current = Date.now();
    },
    queueStep,
    queueNotes,
    perform,
    retry,
    reloadRevision,
  };
}
