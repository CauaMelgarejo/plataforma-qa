import { randomBytes } from 'node:crypto';
import { ForbiddenException, Injectable } from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  authOrigin,
  canonicalBase64,
  digest,
  MINUTE,
  opaqueToken,
  secureEqual,
} from './auth-settings';

const challengeLifetime = 15 * MINUTE;
const preAuthCookie = 'qa_pre_auth';
const sessionCookie = 'qa_session';

function readCookie(request: Request, name: string) {
  const values: string[] = [];
  for (const entry of (request.get('Cookie') ?? '').split(';')) {
    const value = entry.trim();
    if (value.startsWith(name + '=')) values.push(value.slice(name.length + 1));
  }
  const token = values.length === 1 ? values[0] : undefined;
  return opaqueToken(token) ? token : undefined;
}

function cookies() {
  return {
    httpOnly: true,
    secure: authOrigin().protocol === 'https:',
    sameSite: 'lax',
    path: '/',
  } as const;
}

export function newToken() {
  return randomBytes(32).toString('base64url');
}

@Injectable()
export class SessionSecurity {
  readSession(request: Request) {
    return readCookie(request, sessionCookie);
  }

  issueSession(response: Response, token: string, expires: Date) {
    response.cookie(sessionCookie, token, { ...cookies(), expires });
    response.clearCookie(preAuthCookie, cookies());
  }

  clearSession(response: Response) {
    response.clearCookie(sessionCookie, cookies());
    response.clearCookie(preAuthCookie, cookies());
  }

  validateOrigin(request: Request, required: boolean) {
    const origin = request.get('Origin');
    if (
      required
        ? origin !== authOrigin().origin
        : origin !== undefined && origin !== authOrigin().origin
    ) {
      throw new ForbiddenException();
    }
  }

  challenge(request: Request, response: Response, authenticated?: string) {
    this.validateOrigin(request, false);
    let preAuth = readCookie(request, preAuthCookie);
    if (!authenticated && !preAuth) {
      preAuth = newToken();
      response.cookie(preAuthCookie, preAuth, {
        ...cookies(),
        maxAge: challengeLifetime,
      });
    }
    const subject = authenticated
      ? 'session:' + authenticated
      : 'pre:' + preAuth;
    const expires = String(Date.now() + challengeLifetime);
    const mac = digest('csrf', subject + ':' + expires).toString('base64url');
    return { csrfToken: expires + '.' + mac };
  }

  requireCsrf(request: Request, authenticated?: string) {
    this.validateOrigin(request, true);
    const challenge = request.get('X-CSRF-Token') ?? '';
    const preAuth = readCookie(request, preAuthCookie);
    const subject = authenticated
      ? 'session:' + authenticated
      : preAuth
        ? 'pre:' + preAuth
        : undefined;
    const [time, signature, remainder] = challenge.split('.');
    const expiry = Number(time);
    const now = Date.now();
    if (
      !subject ||
      !time ||
      !signature ||
      remainder !== undefined ||
      !/^\d{13}$/.test(time) ||
      expiry <= now ||
      expiry > now + challengeLifetime
    ) {
      throw new ForbiddenException();
    }
    const raw = canonicalBase64(signature, 32);
    if (!raw || !secureEqual(raw, digest('csrf', subject + ':' + time)))
      throw new ForbiddenException();
  }
}
