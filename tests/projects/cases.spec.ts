import { expect, test, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';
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
  type Actor,
} from './actors';

type Scenario = {
  id: string;
  code: string;
  revision: string;
  state: string;
  complexity: number;
  priority: string;
  classificationLabel: string;
  steps: {
    id: string;
    position: number;
    action: string | null;
    text: string | null;
  }[];
};
type Requirement = { id: string; revision: string };
type Coverage = {
  activeRequirementCount: number;
  coveredRequirementCount: number;
  requirementCoverage: { status: string; value: number | null };
  validatedCoverage: { status: string; value: number | null };
};

const regular = {
  title: 'Validar fluxo principal',
  description: 'Exemplo do recorte de teste.',
  format: 'TRADITIONAL',
  classificationCode: 'FUNCTIONAL',
};
const bdd = [
  { keyword: 'GIVEN', text: 'um usuário ativo' },
  { keyword: 'AND', text: 'um projeto disponível' },
  { keyword: 'WHEN', text: 'consultar o catálogo' },
  { keyword: 'THEN', text: 'encontra os itens autorizados' },
  { keyword: 'BUT', text: 'não acessa outro projeto' },
];
const traditional = [
  { action: 'Abrir', expected: 'Tela carregada' },
  { action: 'Pesquisar', expected: 'Itens filtrados' },
];
const pathOf = (path: string, scenario: Scenario) =>
  path + '/cases/' + scenario.id;

async function addRequirement(actor: Actor, project: string, title: string) {
  return change<Requirement>(
    actor,
    'POST',
    project + '/requirements',
    { title, description: title },
    201,
  );
}

test('CASE revisa passos, valida aprovação e preserva conteúdo na troca de formato', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const project = await createProject(admin);
    const root = projectPath(project);
    const lead = await signInFixture(baseURL!, contexts, 14);
    await assignRoles(admin, lead, ['LQA']);
    const membership = await addMember(admin, project, lead);
    expect(membership.userId).toBe(lead.id);

    const created = await change<Scenario>(
      lead,
      'POST',
      root + '/cases',
      { ...regular, steps: [{ action: 'Abrir' }] },
      201,
    );
    expect(created.code).toMatch(/^[A-Z0-9]+-CASE-0001$/);
    expect(created).toMatchObject({
      state: 'DRAFT',
      complexity: 1,
      priority: 'MEDIUM',
      classificationLabel: 'Funcional',
    });
    const path = pathOf(root, created);
    await assertStatus(
      await mutate(lead, 'POST', path + '/approve', {
        expectedRevision: created.revision,
      }),
      422,
    );
    const saved = await change<Scenario>(
      lead,
      'PATCH',
      path,
      {
        expectedRevision: created.revision,
        steps: [{ id: created.steps[0].id, ...traditional[0] }, traditional[1]],
      },
      200,
    );
    const reversed = await change<Scenario>(
      lead,
      'PATCH',
      path,
      {
        expectedRevision: saved.revision,
        steps: [
          { id: saved.steps[1].id, ...traditional[1] },
          { id: saved.steps[0].id, ...traditional[0] },
        ],
      },
      200,
    );
    expect(reversed.steps.map(({ id }) => id)).toEqual([
      saved.steps[1].id,
      saved.steps[0].id,
    ]);
    const approved = await change<Scenario>(
      lead,
      'POST',
      path + '/approve',
      { expectedRevision: reversed.revision },
      200,
    );
    expect(approved.state).toBe('APPROVED');

    const edits = await Promise.all([
      mutate(lead, 'PATCH', path, {
        expectedRevision: approved.revision,
        title: 'Primeiro título',
      }),
      mutate(lead, 'PATCH', path, {
        expectedRevision: approved.revision,
        title: 'Segundo título',
      }),
    ]);
    expect(edits.map((response) => response.status()).sort()).toEqual([
      200, 409,
    ]);
    const draft = await read<Scenario>(lead, path);
    expect(draft.state).toBe('DRAFT');

    await assertStatus(
      await mutate(lead, 'PATCH', path, {
        expectedRevision: draft.revision,
        format: 'BDD',
        steps: bdd,
      }),
      422,
    );
    const switched = await change<Scenario>(
      lead,
      'PATCH',
      path,
      {
        expectedRevision: draft.revision,
        format: 'BDD',
        confirmedFormatChange: true,
        steps: bdd,
      },
      200,
    );
    expect(switched.steps.map(({ text }) => text)).toEqual(
      bdd.map(({ text }) => text),
    );
    const history = await read<{
      items: { event: string; changes: unknown }[];
    }>(lead, path + '/history');
    expect(history.items).toContainEqual(
      expect.objectContaining({
        event: 'format.changed',
        changes: expect.objectContaining({
          before: expect.objectContaining({
            steps: expect.arrayContaining([
              expect.objectContaining({
                id: created.steps[0].id,
                action: 'Abrir',
              }),
            ]),
          }),
        }),
      }),
    );
    const bddApproved = await change<Scenario>(
      lead,
      'POST',
      path + '/approve',
      { expectedRevision: switched.revision },
      200,
    );
    const archived = await change<Scenario>(
      lead,
      'POST',
      path + '/archive',
      { expectedRevision: bddApproved.revision },
      200,
    );
    expect(archived.state).toBe('ARCHIVED');
    await assertStatus(
      await mutate(lead, 'PATCH', path, {
        expectedRevision: archived.revision,
        title: 'Bloqueado',
      }),
      409,
    );
    const result = await change<Scenario>(
      lead,
      'POST',
      path + '/reactivate',
      { expectedRevision: archived.revision },
      200,
    );
    expect(result.state).toBe('DRAFT');
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});

test('CASE isola projetos e aplica todos os perfis e a união de papéis', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const project = await createProject(admin);
    const outside = await createProject(admin);
    const root = projectPath(project);
    const sample = await change<Scenario>(
      admin,
      'POST',
      root + '/cases',
      regular,
      201,
    );
    const path = pathOf(root, sample);
    let revision = project.revision;
    let qa: Actor | undefined;
    let viewer: Actor | undefined;
    for (const [index, role] of ['LQA', 'QA', 'LD', 'DEV', 'VIS'].entries()) {
      const actor = await signInFixture(baseURL!, contexts, index + 15);
      await assignRoles(admin, actor, [role]);
      await assertStatus(await actor.client.get('/api/v1' + path), 404);
      revision = (await addMember(admin, project, actor, revision))
        .projectRevision;
      expect((await read<Scenario>(actor, path)).id).toBe(sample.id);
      await assertStatus(
        await mutate(actor, 'POST', root + '/cases', regular),
        role === 'LQA' || role === 'QA' ? 201 : 403,
      );
      await assertStatus(
        await actor.client.get(
          '/api/v1' + pathOf(projectPath(outside), sample),
        ),
        404,
      );
      await assertStatus(
        await mutate(actor, 'PUT', root + '/cases/settings/complexities/13', {
          active: true,
        }),
        role === 'LQA' ? 204 : 403,
      );
      if (role === 'QA') qa = actor;
      if (role === 'VIS') viewer = actor;
    }
    if (!qa || !viewer) throw new Error('Contas de teste ausentes');
    await assignRoles(admin, qa, ['QA', 'DEV'], ['QA']);
    await assertStatus(await mutate(qa, 'POST', root + '/cases', regular), 201);
    await assertStatus(
      await mutate(
        admin,
        'PUT',
        root + '/cases/settings/classifications/FUNCTIONAL',
        { label: 'Fluxo funcional', active: false },
      ),
      204,
    );
    await assertStatus(
      await mutate(admin, 'POST', root + '/cases', regular),
      422,
    );
    expect((await read<Scenario>(admin, path)).classificationLabel).toBe(
      'Funcional',
    );

    const archived = await change<{ state: string }>(
      admin,
      'POST',
      root + '/archive',
      { expectedRevision: revision },
      200,
    );
    expect(archived.state).toBe('ARCHIVED');
    expect((await read<Scenario>(qa, path)).id).toBe(sample.id);
    await assertStatus(await mutate(qa, 'POST', root + '/cases', regular), 409);
    const patch = { expectedRevision: sample.revision, title: 'Sem permissão' };
    await assertStatus(await mutate(viewer, 'PATCH', path, patch), 403);
    await assertStatus(
      await mutate(viewer, 'PATCH', root + '/cases/' + randomUUID(), patch),
      404,
    );
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});

test('CASE liga requisitos nos dois sentidos e calcula cobertura única de aprovados ativos', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const root = projectPath(await createProject(admin));
    const other = projectPath(await createProject(admin));
    const matrix = root + '/requirements/matrix';
    const first = await addRequirement(admin, root, 'Primeira cobertura');
    const second = await addRequirement(admin, root, 'Segunda cobertura');
    const foreign = await addRequirement(admin, other, 'Outra origem');
    const a = await change<Scenario>(
      admin,
      'POST',
      root + '/cases',
      { ...regular, steps: traditional },
      201,
    );
    const b = await change<Scenario>(
      admin,
      'POST',
      root + '/cases',
      {
        ...regular,
        title: 'Validação BDD',
        format: 'BDD',
        steps: bdd,
      },
      201,
    );
    const aPath = pathOf(root, a);
    const bPath = pathOf(root, b);
    const put = (
      path: string,
      requirement: Requirement,
      current: Scenario,
      linked: boolean,
    ) =>
      change<Scenario>(
        admin,
        'PUT',
        path + '/requirements/' + requirement.id,
        {
          expectedRevision: current.revision,
          linked,
        },
        200,
      );
    await assertStatus(
      await mutate(admin, 'PUT', aPath + '/requirements/' + foreign.id, {
        expectedRevision: a.revision,
        linked: true,
      }),
      404,
    );
    const aLinked = await put(aPath, first, a, true);
    const bLinked = await put(bPath, first, b, true);
    expect((await read<Coverage>(admin, matrix)).coveredRequirementCount).toBe(
      0,
    );
    const aApproved = await change<Scenario>(
      admin,
      'POST',
      aPath + '/approve',
      { expectedRevision: aLinked.revision },
      200,
    );
    const bApproved = await change<Scenario>(
      admin,
      'POST',
      bPath + '/approve',
      { expectedRevision: bLinked.revision },
      200,
    );
    expect(await read<Coverage>(admin, matrix)).toMatchObject({
      activeRequirementCount: 2,
      coveredRequirementCount: 1,
      requirementCoverage: { status: 'AVAILABLE', value: 50 },
      validatedCoverage: { status: 'NOT_AVAILABLE', value: null },
    });
    expect(
      (
        await read<{ items: { caseId: string }[] }>(
          admin,
          root + '/requirements/' + first.id + '/cases',
        )
      ).items
        .map(({ caseId }) => caseId)
        .sort(),
    ).toEqual([a.id, b.id].sort());
    const two = await put(aPath, second, aApproved, true);
    expect(two.state).toBe('DRAFT');
    const approvedAgain = await change<Scenario>(
      admin,
      'POST',
      aPath + '/approve',
      { expectedRevision: two.revision },
      200,
    );
    expect(
      (await read<Coverage>(admin, matrix + '?s=Segunda')).requirementCoverage
        .value,
    ).toBe(100);
    const removed = await put(aPath, second, approvedAgain, false);
    expect(removed.state).toBe('DRAFT');
    expect(
      (
        await read<{ items: { requirementId: string; unlinkedAt: string }[] }>(
          admin,
          aPath + '/requirements?linkState=ENDED',
        )
      ).items[0],
    ).toMatchObject({
      requirementId: second.id,
      unlinkedAt: expect.any(String),
    });
    await change<Scenario>(
      admin,
      'POST',
      bPath + '/archive',
      { expectedRevision: bApproved.revision },
      200,
    );
    expect((await read<Coverage>(admin, matrix)).coveredRequirementCount).toBe(
      0,
    );
    await change<Requirement>(
      admin,
      'POST',
      root + '/requirements/' + second.id + '/archive',
      { expectedRevision: second.revision },
      200,
    );
    await assertStatus(
      await mutate(admin, 'PUT', aPath + '/requirements/' + second.id, {
        expectedRevision: removed.revision,
        linked: true,
      }),
      409,
    );
    expect(
      (await read<Coverage>(admin, matrix + '?s=SemResultados'))
        .requirementCoverage,
    ).toEqual({ status: 'NOT_AVAILABLE', value: null });
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});
