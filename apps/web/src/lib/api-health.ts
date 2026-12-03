import 'server-only';

import type { HealthResponse } from '@qa/contracts';

function readApiOrigin(value: string | undefined): URL | undefined {
  if (!value) return undefined;

  try {
    const url = new URL(value);
    if (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      !url.username &&
      !url.password &&
      url.pathname === '/' &&
      !url.search &&
      !url.hash
    ) {
      return url;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function isHealthy(value: unknown): value is HealthResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    value.status === 'ok'
  );
}

export async function isApiAvailable(): Promise<boolean> {
  const origin = readApiOrigin(process.env.API_BASE_URL);
  if (!origin) return false;

  try {
    const response = await fetch(new URL('/api/v1/health', origin), {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(3000),
    });

    if (response.status !== 200) {
      await response.body?.cancel();
      return false;
    }

    const body: unknown = await response.json();
    return isHealthy(body);
  } catch {
    return false;
  }
}
