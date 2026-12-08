'use client';

import { Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from '@/components/ui/primitives';
import { get } from './api';

type Clock = {
  id: string;
  projectId: string;
  planId: string | null;
  suiteId: string | null;
  elapsedMs: number;
  serverNow: string;
  idleDeadline: string | null;
};

function timeLabel(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}

export function ActiveExecutionClock() {
  const [clock, setClock] = useState<(Clock & { observedAt: number }) | null>(
    null,
  );
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    let generation = 0;
    function refresh() {
      const requested = ++generation;
      void get<Clock | null>('/test-executions/active').then(
        (current) => {
          if (alive && requested === generation) {
            const observedAt = performance.now();
            setTick(observedAt);
            setClock(current ? { ...current, observedAt } : null);
          }
        },
        () => {
          if (alive && requested === generation) setClock(null);
        },
      );
    }
    const interval = window.setInterval(refresh, 15_000);
    window.addEventListener('focus', refresh);
    window.addEventListener('qa:execution-changed', refresh);
    refresh();
    return () => {
      alive = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('qa:execution-changed', refresh);
    };
  }, []);

  useEffect(() => {
    if (!clock) return;
    const interval = window.setInterval(() => setTick(performance.now()), 1000);
    return () => window.clearInterval(interval);
  }, [clock]);

  if (!clock) return null;
  const sinceObservation = Math.max(0, tick - clock.observedAt);
  const remainingAtObservation = clock.idleDeadline
    ? Date.parse(clock.idleDeadline) - Date.parse(clock.serverNow)
    : Infinity;
  if (sinceObservation >= remainingAtObservation) return null;
  const query = new URLSearchParams({
    projeto: clock.projectId,
    aba: 'executar',
    execucao: clock.id,
  });
  if (clock.planId) query.set('plano', clock.planId);
  if (clock.suiteId) query.set('suite', clock.suiteId);
  return (
    <Link
      className="qa-clock-link"
      aria-label="Abrir execução ativa"
      href={'/central-testes?' + query.toString()}
    >
      <Timer size={17} aria-hidden="true" />
      <span aria-hidden="true">
        {timeLabel(clock.elapsedMs + sinceObservation)}
      </span>
    </Link>
  );
}
