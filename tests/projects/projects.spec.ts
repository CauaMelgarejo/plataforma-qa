import { expect, test, type APIRequestContext } from '@playwright/test';
import {
  addMember,
  adminEmail,
  adminPassword,
  assertStatus,
  assignRoles,
  change,
  createProject,
  mutate,
  projectPath,
  read,
  signIn,
  signInFixture,
  type Project,
  type ProjectMember,
} from './actors';

type List<T> = { items: T[] };
type Module = {
  id: string;
  parentId: string | null;
  treeRevision: string;
  code: string;
};
type Requirement = {
  id: string;
  priority: string;
  state: string;
  revision: string;
  moduleId: string | null;
  description: string;
};
type Item = { id: string; requirementRevision: string; state: string };
type Change = {
  revision: string;
  kind: string;
  previousValues: Record<string, unknown>;
};
type Trace = {
  activeRequirementCount: number;
  coveredRequirementCount: number;
  requirementCoverage: Coverage;
  validatedCoverage: Coverage;
  items: {
    requirementId: string;
    state: string;
    coverage: Coverage;
  }[];
};
type Coverage = { status: string; value: number | null };

test('isola projeto por vínculo e usa os perfis vigentes na mesma sessão', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const lead = await signInFixture(baseURL!, contexts, 1);
    const visitor = await signInFixture(baseURL!, contexts, 0);
    await assignRoles(admin, lead, ['LQA']);
    await assignRoles(admin, visitor, ['VIS']);
    const project = await createProject(lead);
    const path = projectPath(project);

    expect((await read<Project>(admin, path)).capabilities).toContain(
      'prj.members.manage',
    );
    const before = await read<List<ProjectMember>>(admin, path + '/members');
    expect(before.items.map(({ userId }) => userId)).toEqual([lead.id]);

    await assertStatus(await visitor.client.get('/api/v1' + path), 404);
    const link = await addMember(lead, project, visitor);
    expect((await read<Project>(visitor, path)).capabilities).toContain(
      'prj.requirements.read',
    );
    await assertStatus(
      await mutate(visitor, 'POST', path + '/requirements', {
        title: 'Inacessível para visualização',
        description: 'Caso de perfil somente leitura.',
      }),
      403,
    );

    await assignRoles(admin, visitor, ['QA', 'DEV'], ['VIS']);
    const requirement = await change<Requirement>(
      visitor,
      'POST',
      path + '/requirements',
      {
        title: 'Acesso atual após troca de perfis',
        description: 'União de capacidades.',
      },
      201,
    );
    expect(requirement.priority).toBe('MEDIUM');
    await assertStatus(
      await mutate(lead, 'POST', path + '/members/' + link.id + '/end', {
        expectedProjectRevision: link.projectRevision,
      }),
      204,
    );
    await assertStatus(
      await visitor.client.get(
        '/api/v1' + path + '/requirements/' + requirement.id,
      ),
      404,
    );
    await assertStatus(await visitor.client.get('/api/v1/auth/me'), 200);
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});

test('recuperação por ADM efetivo regulariza o responsável sem reativar o projeto', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const formerOwner = await signInFixture(baseURL!, contexts, 2);
    const successor = await signInFixture(baseURL!, contexts, 3);
    await assignRoles(admin, formerOwner, ['LQA']);
    await assignRoles(admin, successor, ['LD']);
    const project = await createProject(formerOwner);
    const path = projectPath(project);
    await assertStatus(
      await mutate(admin, 'POST', '/users/' + formerOwner.id + '/deactivate', {
        reason: 'ACCESS_REVIEW',
      }),
      409,
    );
    const archived = await change<Project>(
      formerOwner,
      'POST',
      path + '/archive',
      {
        expectedRevision: project.revision,
      },
      200,
    );
    expect(archived.state).toBe('ARCHIVED');

    const recovery = {
      expectedRevision: archived.revision,
      justification: 'Transferência administrativa aprovada em fixture local',
      primaryOwnerId: successor.id,
      managerUserId: successor.id,
      associateMissingRecipients: true,
    };
    await assertStatus(
      await mutate(formerOwner, 'POST', path + '/recover', recovery),
      403,
    );
    await assertStatus(
      await mutate(admin, 'POST', path + '/recover', recovery),
      204,
    );
    const recovered = await read<Project & { primaryOwnerId: string }>(
      admin,
      path,
    );
    expect(recovered).toMatchObject({
      state: 'ARCHIVED',
      primaryOwnerId: successor.id,
    });
    await assertStatus(
      await mutate(successor, 'POST', path + '/requirements', {
        title: 'Não pode gravar em arquivado',
        description: 'Guarda de estado do projeto.',
      }),
      409,
    );
    const reactivated = await change<Project>(
      successor,
      'POST',
      path + '/reactivate',
      {
        expectedRevision: recovered.revision,
      },
      200,
    );
    expect(reactivated.state).toBe('ACTIVE');
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});

test('valida árvore, revisão, itens, histórico e denominador de rastreabilidade', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const project = await createProject(admin);
    const path = projectPath(project);
    const root = await change<Module>(
      admin,
      'POST',
      path + '/modules',
      {
        name: 'Subsistema raiz',
        expectedTreeRevision: project.treeRevision,
      },
      201,
    );
    const child = await change<Module>(
      admin,
      'POST',
      path + '/modules',
      {
        name: 'Componente filho',
        parentId: root.id,
        expectedTreeRevision: root.treeRevision,
      },
      201,
    );
    await assertStatus(
      await mutate(admin, 'POST', path + '/modules/' + root.id + '/move', {
        parentId: child.id,
        expectedTreeRevision: child.treeRevision,
      }),
      409,
    );
    await assertStatus(
      await mutate(admin, 'PUT', path + '/depth-limit', {
        maxModuleDepth: 1,
        expectedRevision: (await read<Project>(admin, path)).revision,
        expectedTreeRevision: child.treeRevision,
      }),
      409,
    );

    const original = await change<Requirement>(
      admin,
      'POST',
      path + '/requirements',
      {
        title: 'Integridade no cadastro',
        description: 'Texto funcional original.',
        moduleId: child.id,
      },
      201,
    );
    expect(original).toMatchObject({
      priority: 'MEDIUM',
      state: 'ACTIVE',
      moduleId: child.id,
    });
    await assertStatus(
      await mutate(admin, 'POST', path + '/requirements', {
        title: 'Prioridade inválida',
        description: 'Entrada inválida.',
        priority: 'MEDIA',
      }),
      422,
    );
    const reqPath = path + '/requirements/' + original.id;
    const revised = await change<Requirement>(
      admin,
      'PATCH',
      reqPath,
      {
        description: 'Texto funcional atualizado.',
        priority: 'HIGH',
        expectedRevision: original.revision,
      },
      200,
    );
    await assertStatus(
      await mutate(admin, 'PATCH', reqPath, {
        description: 'Revisão vencida',
        expectedRevision: original.revision,
      }),
      409,
    );

    const rules = reqPath + '/business-rules';
    const rule = await change<Item>(
      admin,
      'POST',
      rules,
      {
        description: 'Regra demonstrativa',
        expectedRequirementRevision: revised.revision,
      },
      201,
    );
    const criterion = await change<Item>(
      admin,
      'POST',
      reqPath + '/acceptance-criteria',
      {
        description: 'Evidência esperada',
        expectedRequirementRevision: rule.requirementRevision,
      },
      201,
    );
    expect(
      (await read<List<Item>>(admin, rules)).items.map(({ id }) => id),
    ).toEqual([rule.id]);
    const history = await read<List<Change>>(admin, reqPath + '/history');
    expect(history.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'updated',
          previousValues: expect.objectContaining({
            description: 'Texto funcional original.',
            priority: 'MEDIUM',
          }),
        }),
        expect.objectContaining({ kind: 'criterion.created' }),
      ]),
    );

    const matrix = path + '/requirements/matrix';
    expect(await read<Trace>(admin, matrix)).toMatchObject({
      activeRequirementCount: 1,
      coveredRequirementCount: 0,
      requirementCoverage: { status: 'AVAILABLE', value: 0 },
      validatedCoverage: { status: 'NOT_AVAILABLE', value: null },
      items: [
        {
          requirementId: original.id,
          state: 'ACTIVE',
          coverage: { status: 'AVAILABLE', value: 0 },
        },
      ],
    });
    await change<Requirement>(
      admin,
      'POST',
      reqPath + '/archive',
      {
        expectedRevision: criterion.requirementRevision,
      },
      200,
    );
    expect(await read<Trace>(admin, matrix + '?state=ARCHIVED')).toMatchObject({
      activeRequirementCount: 0,
      coveredRequirementCount: 0,
      requirementCoverage: { status: 'NOT_AVAILABLE', value: null },
      items: [
        {
          requirementId: original.id,
          state: 'ARCHIVED',
          coverage: { status: 'NOT_AVAILABLE', value: null },
        },
      ],
    });
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});
