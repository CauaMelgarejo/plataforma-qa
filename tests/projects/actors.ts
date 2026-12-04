import { randomUUID } from 'node:crypto';
import {
  expect,
  request,
  type APIRequestContext,
  type APIResponse,
} from '@playwright/test';

export type Actor = {
  client: APIRequestContext;
  id: string;
  csrf: string;
};
export type Project = {
  id: string;
  revision: string;
  treeRevision: string;
  state: string;
  capabilities?: string[];
};
export type ProjectMember = {
  id: string;
  userId: string;
  projectRevision: string;
};

export const adminEmail = 'qa-admin@example.invalid';
export const adminPassword = 'Amostra-Adm!42';
export const workloadPassword = 'CargaSintetica!56';

export async function assertStatus(
  response: APIResponse,
  expected: number,
): Promise<void> {
  expect(response.status(), new URL(response.url()).pathname).toBe(expected);
}

async function challenge(client: APIRequestContext): Promise<string> {
  const response = await client.get('/api/v1/auth/csrf');
  await assertStatus(response, 200);
  return ((await response.json()) as { csrfToken: string }).csrfToken;
}

export async function signIn(
  baseURL: string,
  contexts: APIRequestContext[],
  email: string,
  password: string,
): Promise<Actor> {
  const client = await request.newContext({
    baseURL,
    extraHTTPHeaders: { Origin: new URL(baseURL).origin },
  });
  contexts.push(client);
  const token = await challenge(client);
  await assertStatus(
    await client.post('/api/v1/auth/sessions', {
      headers: { 'X-CSRF-Token': token },
      data: { email, password },
    }),
    201,
  );
  const profile = await client.get('/api/v1/auth/me');
  await assertStatus(profile, 200);
  return {
    client,
    id: ((await profile.json()) as { id: string }).id,
    csrf: await challenge(client),
  };
}

export async function signInFixture(
  baseURL: string,
  contexts: APIRequestContext[],
  index: number,
): Promise<Actor> {
  return signIn(
    baseURL,
    contexts,
    'carga-qa-' + index + '@example.invalid',
    workloadPassword,
  );
}

export async function mutate(
  actor: Actor,
  method: 'POST' | 'PUT' | 'PATCH',
  path: string,
  data: object,
) {
  return actor.client.fetch('/api/v1' + path, {
    method,
    headers: { 'X-CSRF-Token': actor.csrf },
    data,
  });
}

export async function read<T>(actor: Actor, path: string): Promise<T> {
  const res = await actor.client.get('/api/v1' + path);
  await assertStatus(res, 200);
  return (await res.json()) as T;
}

export async function change<T>(
  actor: Actor,
  method: 'POST' | 'PUT' | 'PATCH',
  path: string,
  data: object,
  status: number,
) {
  const res = await mutate(actor, method, path, data);
  await assertStatus(res, status);
  return (await res.json()) as T;
}

export async function assignRoles(
  admin: Actor,
  target: Actor,
  roleCodes: string[],
  expectedRoleCodes: string[] = [],
): Promise<void> {
  await assertStatus(
    await mutate(admin, 'PUT', '/users/' + target.id + '/roles', {
      roleCodes,
      expectedRoleCodes,
      reason: 'ROLE_CHANGE',
    }),
    204,
  );
}

export function projectPath(project: Project): string {
  return '/projects/' + project.id;
}

export async function createProject(creator: Actor): Promise<Project> {
  const code =
    'QA' + randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase();
  return change<Project>(
    creator,
    'POST',
    '/projects',
    {
      name: 'Projeto sintético ' + code,
      code,
      primaryOwnerId: creator.id,
    },
    201,
  );
}

export async function addMember(
  acting: Actor,
  project: Project,
  target: Actor,
  revision = project.revision,
): Promise<ProjectMember> {
  return change<ProjectMember>(
    acting,
    'POST',
    projectPath(project) + '/members',
    {
      userId: target.id,
      expectedProjectRevision: revision,
    },
    201,
  );
}
