import 'server-only';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { forwardIdentityRequest } from '@/lib/identity-transport';
import type { Identity } from './types';

export async function requireIdentity(
  allowed: readonly string[] = [],
): Promise<Identity> {
  const cookie = (await cookies()).get('qa_session');
  if (!cookie) redirect('/login');

  let upstream: Response;
  try {
    upstream = await forwardIdentityRequest({
      method: 'GET',
      path: '/api/v1/auth/me',
      headers: new Headers({ cookie: `qa_session=${cookie.value}` }),
      kind: 'ssr',
    });
  } catch {
    redirect('/login');
  }

  if (upstream.status === 401) redirect('/sessao-expirada');
  if (upstream.status === 403) redirect('/acesso-negado');
  if (!upstream.ok) redirect('/login');

  const identity = (await upstream.json()) as Identity;
  if (
    allowed.length &&
    !allowed.some((code) => identity.capabilities.includes(code))
  ) {
    redirect('/acesso-negado');
  }

  return identity;
}
