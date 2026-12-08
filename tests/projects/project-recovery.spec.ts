import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';
import {
  adminEmail,
  adminPassword,
  assertStatus,
  setProfile,
  change,
  createProject,
  mutate,
  projectPath,
  read,
  signIn,
  signInFixture,
  type Project,
} from './actors';

type ProjectDetails = Project & { primaryOwnerId: string };
type ProjectMemberView = { id: string; userId: string; isManager: boolean };

test('recuperação preserva estado arquivado, exige QA e protege responsabilidade', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const owner = await signInFixture(baseURL!, contexts, 5);
    const successor = await signInFixture(baseURL!, contexts, 6);
    await setProfile(admin, owner, 'QA');
    await setProfile(admin, successor, 'QA');

    const project = await createProject(owner);
    const path = projectPath(project);
    const members = await read<{ items: ProjectMemberView[] }>(
      admin,
      path + '/members',
    );
    expect(members.items).toEqual([
      expect.objectContaining({ userId: owner.id, isManager: true }),
    ]);
    const originalMembership = members.items[0]!;
    await assertStatus(
      await mutate(
        admin,
        'POST',
        path + '/members/' + originalMembership.id + '/end',
        {
          expectedProjectRevision: project.revision,
        },
      ),
      409,
    );
    const deactivatePath = '/users/' + owner.id + '/deactivate';
    await assertStatus(
      await mutate(admin, 'POST', deactivatePath, {
        reason: 'SECURITY_RESPONSE',
      }),
      409,
    );

    const archived = await change<ProjectDetails>(
      admin,
      'POST',
      path + '/archive',
      {
        expectedRevision: project.revision,
      },
      200,
    );
    const recovery = {
      expectedRevision: archived.revision,
      justification: 'Restabelecer responsável de projeto arquivado.',
      primaryOwnerId: successor.id,
      managerUserId: successor.id,
      associateMissingRecipients: true,
    };
    await setProfile(admin, owner, 'VIS', 'QA');
    await assertStatus(
      await mutate(owner, 'POST', path + '/recover', recovery),
      403,
    );
    await assertStatus(
      await mutate(admin, 'POST', path + '/recover', {
        ...recovery,
        justification: ' ',
      }),
      422,
    );
    await assertStatus(
      await mutate(admin, 'POST', path + '/recover', {
        ...recovery,
        associateMissingRecipients: false,
      }),
      409,
    );
    await assertStatus(
      await mutate(admin, 'POST', deactivatePath, {
        reason: 'SECURITY_RESPONSE',
      }),
      204,
    );
    await assertStatus(await owner.client.get('/api/v1/auth/me'), 401);
    await assertStatus(
      await mutate(admin, 'POST', path + '/reactivate', {
        expectedRevision: archived.revision,
      }),
      409,
    );

    const attempts = await Promise.all([
      mutate(admin, 'POST', path + '/recover', recovery),
      mutate(admin, 'POST', path + '/recover', recovery),
    ]);
    expect(attempts.map((response) => response.status()).sort()).toEqual([
      204, 409,
    ]);
    const recovered = await read<ProjectDetails>(successor, path);
    expect(recovered).toMatchObject({
      state: 'ARCHIVED',
      primaryOwnerId: successor.id,
    });
    const after = await read<{ items: ProjectMemberView[] }>(
      admin,
      path + '/members',
    );
    expect(after.items.filter(({ userId }) => userId === successor.id)).toEqual(
      [expect.objectContaining({ isManager: true })],
    );
    expect(after.items.some(({ id }) => id === originalMembership.id)).toBe(
      true,
    );
    const active = await change<ProjectDetails>(
      successor,
      'POST',
      path + '/reactivate',
      {
        expectedRevision: recovered.revision,
      },
      200,
    );
    expect(active).toMatchObject({
      state: 'ACTIVE',
      primaryOwnerId: successor.id,
    });
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});

test('equipe vinculada não amplia as ações do Visualizador', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const developer = await signInFixture(baseURL!, contexts, 8);
    const project = await createProject(admin);
    const path = projectPath(project);
    const team = await change<{ id: string }>(
      admin,
      'POST',
      '/teams',
      {
        name: 'Equipe sintética ' + randomUUID(),
      },
      201,
    );
    await assertStatus(
      await mutate(
        admin,
        'PUT',
        '/teams/' + team.id + '/members/' + developer.id,
        {},
      ),
      204,
    );
    await assertStatus(
      await mutate(admin, 'POST', path + '/teams', {
        teamId: team.id,
        expectedProjectRevision: project.revision,
      }),
      201,
    );
    await assertStatus(await developer.client.get('/api/v1' + path), 200);
    await assertStatus(
      await mutate(developer, 'POST', path + '/archive', {
        expectedRevision: project.revision,
      }),
      403,
    );
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});
