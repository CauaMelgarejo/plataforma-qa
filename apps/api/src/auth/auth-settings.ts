import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpException, ServiceUnavailableException } from '@nestjs/common';

export const MINUTE = 60_000;
export const SESSION_IDLE = 60 * MINUTE;
export const SESSION_ABSOLUTE = 12 * 60 * MINUTE;
export const INVITE_EXPIRATION = 72 * 60 * MINUTE;
export const RESET_EXPIRATION = 30 * MINUTE;

export class IdentityRateExceeded extends HttpException {
  constructor(readonly retryAfterSeconds: number) {
    super('Limite de requisições excedido.', 429);
  }
}

export function configuredNumber(
  name: string,
  fallback: number,
  maximum = 10_000,
): number {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  if (!/^\d+$/.test(raw)) throw new ServiceUnavailableException();
  const number = Number(raw);
  if (!Number.isSafeInteger(number) || number < 1 || number > maximum) {
    throw new ServiceUnavailableException();
  }
  return number;
}

export function canonicalBase64(value: string, size: number, url = true) {
  if (!(url ? /^[\w-]+$/ : /^[A-Za-z0-9+/]+$/).test(value)) return undefined;
  const selected = url ? 'base64url' : 'base64';
  const bytes = Buffer.from(value, selected);
  if (
    bytes.length !== size ||
    bytes.toString(selected).replace(/=+$/, '') !== value
  )
    return undefined;
  return bytes;
}

export function opaqueToken(raw: string | undefined): raw is string {
  return (
    raw !== undefined &&
    raw.length === 43 &&
    canonicalBase64(raw, 32) !== undefined
  );
}

export function secureEqual(left: Uint8Array, right: Uint8Array) {
  return left.length === right.length && timingSafeEqual(left, right);
}

export function authOrigin(): URL {
  let origin: URL;
  try {
    origin = new URL(process.env.AUTH_ORIGIN ?? '');
  } catch {
    throw new ServiceUnavailableException();
  }
  if (
    origin.origin !== process.env.AUTH_ORIGIN ||
    (origin.protocol !== 'https:' &&
      !(
        origin.protocol === 'http:' &&
        process.env.NODE_ENV !== 'production' &&
        ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)
      ))
  ) {
    throw new ServiceUnavailableException();
  }
  return origin;
}

export function digest(scope: string, value: string) {
  const key = canonicalBase64(process.env.AUTH_TOKEN_KEY ?? '', 32);
  if (!key) throw new ServiceUnavailableException();
  return createHmac('sha256', key)
    .update(scope)
    .update('\0')
    .update(value)
    .digest();
}
