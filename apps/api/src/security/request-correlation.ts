import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

const correlation = new AsyncLocalStorage<string>();

export function runWithRequestCorrelation<T>(action: () => T): T {
  return correlation.run(randomUUID(), action);
}

export function currentRequestCorrelation() {
  return correlation.getStore();
}
