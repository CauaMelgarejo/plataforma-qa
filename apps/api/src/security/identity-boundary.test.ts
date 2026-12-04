import { createHash, createHmac, randomBytes } from 'node:crypto';
import {
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IdentityBoundary } from './identity-boundary';

const origin = 'http://127.0.0.1:43220';
const path = '/api/v1/auth/sessions';
const key = randomBytes(32);
const body = Buffer.from('{}');

function digest(value: Buffer | string) {
  return createHash('sha256').update(value).digest('hex');
}

function context(
  options: {
    path?: string;
    method?: string;
    body?: Buffer;
    headers?: Record<string, string>;
  } = {},
) {
  const request = {
    path: options.path ?? path,
    originalUrl: options.path ?? path,
    method: options.method ?? 'POST',
    rawBody: options.body ?? body,
    header: (name: string) => options.headers?.[name],
  };
  return new ExecutionContextHost([request, { setHeader: vi.fn() }]);
}

function signedHeaders(kind: 'browser' | 'ssr' = 'browser') {
  const time = Date.now().toString();
  const nonce = randomBytes(16).toString('hex');
  const proof = JSON.stringify([
    kind,
    'POST',
    path,
    origin,
    time,
    nonce,
    digest(body),
    digest(''),
    digest(''),
  ]);
  return {
    origin,
    'x-qa-bff-kind': kind,
    'x-qa-bff-time': time,
    'x-qa-bff-nonce': nonce,
    'x-qa-bff-signature': createHmac('sha256', key).update(proof).digest('hex'),
  };
}

describe('Fronteira de identidade do Nest', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_ORIGIN', origin);
    vi.stubEnv('AUTH_BFF_KEY', key.toString('base64url'));
    vi.stubEnv('DATABASE_URL', 'postgresql://test@127.0.0.1:1/test');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('mantém a saúde disponível quando o ambiente de identidade não foi configurado', () => {
    vi.stubEnv('AUTH_BFF_KEY', undefined);
    const boundary = new IdentityBoundary();
    expect(
      boundary.canActivate(context({ path: '/api/v1/health', method: 'GET' })),
    ).toBe(true);
    expect(() => boundary.canActivate(context())).toThrow(
      ServiceUnavailableException,
    );
  });

  it('aceita a requisição autenticada pela fronteira uma única vez', () => {
    const boundary = new IdentityBoundary();
    const request = context({ headers: signedHeaders() });
    expect(boundary.canActivate(request)).toBe(true);
    expect(() => boundary.canActivate(request)).toThrow(ForbiddenException);
  });

  it('nega origem divergente, corpo diferente do que foi assinado e escrita SSR', () => {
    const boundary = new IdentityBoundary();
    expect(() =>
      boundary.canActivate(
        context({ headers: { ...signedHeaders(), origin: 'null' } }),
      ),
    ).toThrow(ForbiddenException);
    expect(() =>
      boundary.canActivate(
        context({ body: Buffer.from('[]'), headers: signedHeaders() }),
      ),
    ).toThrow(ForbiddenException);
    expect(() =>
      boundary.canActivate(context({ headers: signedHeaders('ssr') })),
    ).toThrow(ForbiddenException);
    expect(() => boundary.canActivate(context())).toThrow(ForbiddenException);
  });
});
