import type {
  Effect,
  Identity,
  Invitation,
  Items,
  Member,
  Page,
  Permission,
  Reason,
  Schema,
  Role,
  RoleCode,
  Session,
  Team,
  UserPermission,
  UserSummary,
} from './types';

const namespace = '/api/v1';

export class IdentityRequestError extends Error {
  constructor(readonly status: number) {
    super('Falha ao consultar a API de identidade.');
  }
}

type Verb = 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type Message = Schema<'NoticeResponse'>;
type Input = Record<string, unknown>;

async function responseJson<T>(response: Response): Promise<T> {
  if (!response.ok) throw new IdentityRequestError(response.status);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function get<T>(path: string) {
  return fetch(namespace + path, {
    cache: 'no-store',
    credentials: 'same-origin',
    redirect: 'error',
  }).then(responseJson<T>);
}

export async function mutate<T>(method: Verb, path: string, input?: Input) {
  const { csrfToken } = await get<Schema<'ChallengeResponse'>>('/auth/csrf');
  const headers = new Headers({ 'X-CSRF-Token': csrfToken });
  if (input) headers.set('Content-Type', 'application/json');
  return fetch(namespace + path, {
    method,
    cache: 'no-store',
    credentials: 'same-origin',
    redirect: 'error',
    headers,
    body: input ? JSON.stringify(input) : undefined,
  }).then(responseJson<T>);
}

function list<T>(
  path: string,
  cursor?: string | null,
  state?: [string, string],
) {
  const query = new URLSearchParams({ limit: '25' });
  if (cursor) query.set('cursor', cursor);
  if (state?.[1]) query.set(state[0], state[1]);
  return get<Page<T>>(`${path}?${query}`);
}

const user = (id: string) => `/users/${encodeURIComponent(id)}`;
const team = (id: string) => `/teams/${encodeURIComponent(id)}`;
const invitation = (id: string) =>
  `/auth/invitations/${encodeURIComponent(id)}`;

export const identityApi = {
  me: () => get<Identity>('/auth/me'),
  login: (email: string, password: string) =>
    mutate<Session>('POST', '/auth/sessions', {
      email,
      password,
    } satisfies Schema<'LoginInput'>),
  logout: () => mutate<void>('DELETE', '/auth/sessions/current'),
  activity: () => mutate<void>('POST', '/auth/sessions/current/activity'),
  sessions: (cursor?: string | null) => list<Session>('/auth/sessions', cursor),
  endSession: (id: string) =>
    mutate<void>('DELETE', `/auth/sessions/${encodeURIComponent(id)}`),
  changePassword: (currentPassword: string, newPassword: string) =>
    mutate<void>('POST', '/auth/password/change', {
      currentPassword,
      newPassword,
    } satisfies Schema<'ChangePasswordInput'>),
  requestReset: (email: string) =>
    mutate<Message>('POST', '/auth/password-reset/requests', {
      email,
    } satisfies Schema<'EmailInput'>),
  validateReset: (token: string) =>
    mutate<void>('POST', '/auth/password-reset/validate', {
      token,
    } satisfies Schema<'TokenInput'>),
  resetPassword: (token: string, newPassword: string) =>
    mutate<void>('POST', '/auth/password-reset/complete', {
      token,
      newPassword,
    } satisfies Schema<'CompleteRecoveryInput'>),
  validateInvitation: (token: string) =>
    mutate<void>('POST', '/auth/invitations/validate', {
      token,
    } satisfies Schema<'TokenInput'>),
  acceptInvitation: (token: string, displayName: string, password: string) =>
    mutate<void>('POST', '/auth/invitations/accept', {
      token,
      displayName,
      password,
    } satisfies Schema<'AcceptInvitationInput'>),
  invitations: (cursor?: string | null, state = '') =>
    list<Invitation>('/auth/invitations', cursor, ['state', state]),
  issueInvitation: (email: string) =>
    mutate<Invitation | Message>('POST', '/auth/invitations', { email }),
  resendInvitation: (id: string) =>
    mutate<Invitation>('POST', `${invitation(id)}/resend`),
  revokeInvitation: (id: string) =>
    mutate<void>('POST', `${invitation(id)}/revoke`),
  users: (cursor?: string | null, status = '') =>
    list<UserSummary>('/users', cursor, ['status', status]),
  updateUser: (id: string, displayName: string) =>
    mutate<UserSummary>('PATCH', user(id), {
      displayName,
    } satisfies Schema<'UpdateUserInput'>),
  deactivateUser: (id: string, reason: Reason) =>
    mutate<void>('POST', `${user(id)}/deactivate`, {
      reason,
    } satisfies Schema<'ReasonInput'>),
  reactivateUser: (id: string, reason: Reason) =>
    mutate<void>('POST', `${user(id)}/reactivate`, {
      reason,
    } satisfies Schema<'ReasonInput'>),
  revokeUserSessions: (id: string, reason: Reason) =>
    mutate<void>('POST', `${user(id)}/sessions/revoke-all`, {
      reason,
    } satisfies Schema<'ReasonInput'>),
  teams: (cursor?: string | null, status = 'ACTIVE') =>
    list<Team>('/teams', cursor, ['status', status]),
  createTeam: (name: string, description?: string) =>
    mutate<Team>('POST', '/teams', {
      name,
      description,
    } satisfies Schema<'CreateTeamInput'>),
  updateTeam: (id: string, name: string, description: string | null) =>
    mutate<Team>('PATCH', team(id), { name, description }),
  archiveTeam: (id: string, reason: Reason) =>
    mutate<void>('POST', `${team(id)}/archive`, {
      reason,
    } satisfies Schema<'ReasonInput'>),
  members: (id: string, cursor?: string | null) =>
    list<Member>(`${team(id)}/members`, cursor),
  addMember: (id: string, userId: string) =>
    mutate<void>('PUT', `${team(id)}/members/${encodeURIComponent(userId)}`),
  removeMember: (id: string, userId: string) =>
    mutate<void>('DELETE', `${team(id)}/members/${encodeURIComponent(userId)}`),
  roles: () => get<Items<Role>>('/roles'),
  permissions: () => get<Items<Permission>>('/permissions'),
  userRoles: (id: string) =>
    get<{ roleCodes: RoleCode[] }>(`${user(id)}/roles`),
  userPermissions: (id: string) =>
    get<Items<UserPermission>>(`${user(id)}/permissions`),
  setRoles: (
    id: string,
    roleCodes: RoleCode[],
    expectedRoleCodes: RoleCode[],
    reason: Reason,
  ) =>
    mutate<void>('PUT', `${user(id)}/roles`, {
      roleCodes,
      expectedRoleCodes,
      reason,
    }),
  setPermission: (
    id: string,
    code: string,
    effect: Effect,
    expectedEffect: Effect,
    reason: Reason,
  ) =>
    mutate<void>('PUT', `${user(id)}/permissions/${encodeURIComponent(code)}`, {
      effect,
      expectedEffect,
      reason,
    }),
};
