import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import {
  ForbiddenException,
  ServiceUnavailableException,
  type CanActivate,
  type ExecutionContext,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request, Response } from 'express';

const proofLifetimeMs = 30_000;
const proofCapacity = 8_192;
const readMethods = new Set(['GET', 'HEAD']);

function sha256(value: Buffer | string) {
  return createHash('sha256').update(value).digest('hex');
}

export class IdentityBoundary implements CanActivate {
  private readonly proofs = new Map<string, number>();

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest<RawBodyRequest<Request>>();
    if (/^\/api\/v1\/health\/?$/i.test(request.path)) return true;

    http.getResponse<Response>().setHeader('Cache-Control', 'no-store');

    const configured = process.env.AUTH_BFF_KEY;
    const publicOrigin = process.env.AUTH_ORIGIN;
    if (
      !configured ||
      !/^[\w-]{43}$/.test(configured) ||
      !publicOrigin ||
      !process.env.DATABASE_URL
    ) {
      throw new ServiceUnavailableException();
    }

    const key = Buffer.from(configured, 'base64url');
    const kind = request.header('x-qa-bff-kind');
    const nonce = request.header('x-qa-bff-nonce') ?? '';
    const timestamp = request.header('x-qa-bff-time') ?? '';
    const signature = request.header('x-qa-bff-signature') ?? '';
    const origin = request.header('origin') ?? '';
    const now = Date.now();
    const time = Number(timestamp);
    const isRead = readMethods.has(request.method);

    if (
      key.toString('base64url') !== configured ||
      (kind !== 'browser' && kind !== 'ssr') ||
      !/^[a-f0-9]{32}$/.test(nonce) ||
      !/^\d{13}$/.test(timestamp) ||
      time < now - proofLifetimeMs ||
      time > now + 2_000 ||
      !/^[a-f0-9]{64}$/.test(signature) ||
      (kind === 'ssr' &&
        (request.method !== 'GET' ||
          request.originalUrl !== '/api/v1/auth/me')) ||
      (kind === 'browser' &&
        ((!isRead && origin !== publicOrigin) ||
          (origin !== '' && origin !== publicOrigin)))
    ) {
      throw new ForbiddenException();
    }

    const proof = JSON.stringify([
      kind,
      request.method,
      request.originalUrl,
      origin,
      timestamp,
      nonce,
      sha256(request.rawBody ?? Buffer.alloc(0)),
      sha256(request.header('cookie') ?? ''),
      sha256(request.header('x-csrf-token') ?? ''),
    ]);
    const expected = createHmac('sha256', key).update(proof).digest();
    if (!timingSafeEqual(Buffer.from(signature, 'hex'), expected)) {
      throw new ForbiddenException();
    }

    for (const [seen, expires] of this.proofs) {
      if (expires < now) this.proofs.delete(seen);
    }
    if (this.proofs.has(nonce)) throw new ForbiddenException();
    if (this.proofs.size >= proofCapacity) {
      throw new ServiceUnavailableException();
    }
    this.proofs.set(nonce, time + proofLifetimeMs);
    return true;
  }
}
