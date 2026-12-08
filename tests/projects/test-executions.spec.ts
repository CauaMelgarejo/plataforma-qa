import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';
import type { paths } from '@qa/contracts';
import {
  adminEmail,
  adminPassword,
  assertStatus,
  change,
  createProject,
  mutate,
  projectPath,
  read,
  setProfile,
  signIn,
  signInFixture,
  type Actor,
} from './actors';

type Attempt =
  paths['/api/v1/projects/{projectId}/test-executions/{executionId}']['get']['responses'][200]['content']['application/json'];
type Workspace =
  paths['/api/v1/projects/{projectId}/test-executions/workspace']['get']['responses'][200]['content']['application/json'];
type Plan = {
  id: string;
  revision: string;
  suites: { id: string; name: string }[];
};
type Scenario = { id: string; revision: string };

async function createCase(
  actor: Actor,
  project: string,
  title: string,
  requirements: string[] = [],
  approved = true,
) {
  const scenario = await change<Scenario>(
    actor,
    'POST',
    project + '/cases',
    {
      title,
      description: 'Fluxo sintético de execução manual.',
      preconditions: 'Conta ativa.',
      testData: 'Perfil de teste fictício.',
      format: 'TRADITIONAL',
      classificationCode: 'FUNCTIONAL',
      priority: 'HIGH',
      complexity: 2,
      steps: [
        { action: 'Pesquisar o cadastro', expected: 'Cadastro encontrado' },
        { action: 'Abrir cadastro', expected: 'Dados visíveis' },
      ],
    },
    201,
  );
  if (!approved) return scenario;
  const url = project + '/cases/' + scenario.id;
  let revision = scenario.revision;
  for (const requirementId of requirements) {
    ({ revision } = await change<Scenario>(
      actor,
      'PUT',
      url + '/requirements/' + requirementId,
      { expectedRevision: revision, linked: true },
      200,
    ));
  }
  return change<Scenario>(
    actor,
    'POST',
    url + '/approve',
    { expectedRevision: revision },
    200,
  );
}

async function planWith(actor: Actor, project: string, cases: string[]) {
  const plan = await change<Plan>(
    actor,
    'POST',
    project + '/test-plans',
    { name: 'Ciclo de regressão' },
    201,
  );
  const url = project + '/test-plans/' + plan.id;
  for (const name of ['Pesquisa', 'Regressão']) {
    const current = await read<Plan>(actor, url);
    await assertStatus(
      await mutate(actor, 'POST', url + '/suites', {
        expectedRevision: current.revision,
        name,
      }),
      204,
    );
    const updated = await read<Plan>(actor, url);
    const suite = updated.suites.find((entry) => entry.name === name)!;
    await assertStatus(
      await mutate(actor, 'PUT', url + '/suites/' + suite.id + '/cases', {
        expectedRevision: updated.revision,
        caseIds: cases,
        linked: true,
      }),
      204,
    );
  }
  const updated = await read<Plan>(actor, url);
  await assertStatus(
    await mutate(actor, 'POST', url + '/state', {
      expectedRevision: updated.revision,
      state: 'IN_PROGRESS',
    }),
    204,
  );
  return read<Plan>(actor, url);
}

function update(
  actor: Actor,
  endpoint: string,
  attempt: Attempt,
  data: object,
) {
  return change<Attempt>(
    actor,
    'PATCH',
    endpoint + '/' + attempt.id,
    { revision: attempt.revision, ...data },
    200,
  );
}

async function result(
  actor: Actor,
  endpoint: string,
  attempt: Attempt,
  value: 'APPROVED' | 'FAILED',
  through = attempt.steps.length,
) {
  let current = attempt;
  for (const step of attempt.steps.slice(0, through)) {
    current = await update(actor, endpoint, current, {
      action: 'save',
      step: {
        id: step.id,
        result: value,
        actual: value === 'FAILED' ? 'Cadastro não apresentado.' : '',
        notes: 'Observação fictícia.',
      },
    });
  }
  return current;
}

test('execução planejada preserva snapshot e tentativas e usa cobertura distinta do último resultado válido', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const qa = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const viewer = await signInFixture(baseURL!, contexts, 12);
    const project = projectPath(await createProject(qa));
    const other = projectPath(await createProject(qa));
    const endpoint = project + '/test-executions';
    const requirement = await change<{ id: string }>(
      qa,
      'POST',
      project + '/requirements',
      { title: 'Consulta de clientes', description: 'Requisito sintético.' },
      201,
    );
    const first = await createCase(qa, project, 'Consulta por nome', [
      requirement.id,
    ]);
    const second = await createCase(qa, project, 'Consulta por código', [
      requirement.id,
    ]);
    const draft = await createCase(
      qa,
      project,
      'Rascunho de consulta',
      [],
      false,
    );
    const plan = await planWith(qa, project, [first.id, second.id, draft.id]);
    const workspace = endpoint + '/workspace?planId=' + plan.id;
    const queue = await read<Workspace>(viewer, workspace);
    expect(queue.metrics).toMatchObject({
      planned: 3,
      pending: 3,
      validatedCoverage: 0,
    });
    const firstItem = queue.items.find((entry) => entry.caseId === first.id)!;
    const secondItem = queue.items.find((entry) => entry.caseId === second.id)!;
    const request = {
      caseId: first.id,
      itemId: firstItem.itemId,
      suiteId: plan.suites[0].id,
      requestId: randomUUID(),
    };
    await assertStatus(await mutate(viewer, 'POST', endpoint, request), 403);
    await assertStatus(
      await mutate(qa, 'POST', endpoint, {
        caseId: draft.id,
        requestId: randomUUID(),
      }),
      409,
    );
    const [started, replay] = await Promise.all([
      change<Attempt>(qa, 'POST', endpoint, request, 201),
      change<Attempt>(qa, 'POST', endpoint, request, 201),
    ]);
    expect(replay.id).toBe(started.id);
    await assertStatus(
      await mutate(viewer, 'PATCH', endpoint + '/' + started.id, {
        action: 'pause',
        revision: started.revision,
      }),
      403,
    );
    const beforeArchive = await read<{ revision: string }>(qa, project);
    await assertStatus(
      await mutate(qa, 'POST', project + '/archive', {
        expectedRevision: beforeArchive.revision,
      }),
      409,
    );
    await assertStatus(
      await mutate(qa, 'POST', endpoint, {
        ...request,
        requestId: randomUUID(),
      }),
      409,
    );
    await assertStatus(
      await viewer.client.get(
        '/api/v1' + other + '/test-executions/' + started.id,
      ),
      404,
    );
    await change<Scenario>(
      qa,
      'PATCH',
      project + '/cases/' + first.id,
      { title: 'Consulta revisada', expectedRevision: first.revision },
      200,
    );
    expect(
      (await read<Attempt>(viewer, endpoint + '/' + started.id)).snapshot,
    ).toMatchObject({
      title: 'Consulta por nome',
      preconditions: 'Conta ativa.',
      testData: 'Perfil de teste fictício.',
    });
    await assertStatus(
      await mutate(qa, 'PATCH', endpoint + '/' + started.id, {
        action: 'save',
        revision: started.revision,
        step: {
          id: started.steps[0].id,
          result: 'FAILED',
          actual: '',
          notes: '',
        },
      }),
      422,
    );
    const failedStep = await result(qa, endpoint, started, 'FAILED', 1);
    await assertStatus(
      await mutate(qa, 'PATCH', endpoint + '/' + started.id, {
        action: 'save',
        revision: started.revision,
        notes: 'Concorrência obsoleta',
      }),
      409,
    );
    await assertStatus(
      await mutate(qa, 'PATCH', endpoint + '/' + started.id, {
        action: 'finish',
        revision: failedStep.revision,
      }),
      422,
    );
    const override = await update(qa, endpoint, failedStep, {
      action: 'finish',
      result: 'APPROVED',
      reason: 'Resultado aceito em revisão sintética',
    });
    expect(override).toMatchObject({
      state: 'FINISHED',
      calculatedResult: 'FAILED',
      finalResult: 'APPROVED',
    });
    expect((await read<Workspace>(viewer, workspace)).metrics).toMatchObject({
      approved: 1,
      pending: 2,
      validatedCoverage: 0,
    });

    const secondStart = await change<Attempt>(
      qa,
      'POST',
      endpoint,
      { caseId: second.id, itemId: secondItem.itemId, requestId: randomUUID() },
      201,
    );
    const finished = await update(
      qa,
      endpoint,
      await result(qa, endpoint, secondStart, 'APPROVED'),
      { action: 'finish' },
    );
    expect((await read<Workspace>(viewer, workspace)).metrics).toMatchObject({
      planned: 3,
      approved: 2,
      pending: 1,
      validatedCoverage: 100,
    });
    const standalone = await change<Attempt>(
      qa,
      'POST',
      endpoint,
      { caseId: second.id, requestId: randomUUID() },
      201,
    );
    await update(
      qa,
      endpoint,
      await result(qa, endpoint, standalone, 'FAILED'),
      { action: 'finish' },
    );
    const canceledStart = await change<Attempt>(
      qa,
      'POST',
      endpoint,
      { caseId: second.id, itemId: secondItem.itemId, requestId: randomUUID() },
      201,
    );
    await update(qa, endpoint, canceledStart, {
      action: 'cancel',
      reason: 'Dados indisponíveis na tentativa',
    });
    expect((await read<Workspace>(viewer, workspace)).metrics).toMatchObject({
      planned: 3,
      approved: 2,
      validatedCoverage: 100,
    });

    const correction = await update(qa, endpoint, finished, {
      action: 'correct',
      result: 'BLOCKED',
      reason: 'Ambiente incorreto na primeira validação',
    });
    expect(correction.history).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'correct',
          metadata: expect.objectContaining({
            originalFinalResult: 'APPROVED',
            finalResult: 'BLOCKED',
          }),
        }),
      ]),
    );
    expect((await read<Workspace>(viewer, workspace)).metrics).toMatchObject({
      planned: 3,
      approved: 1,
      blocked: 1,
      validatedCoverage: 0,
    });
    expect(
      (
        await read<{ items: Attempt[] }>(
          viewer,
          endpoint + '?planId=' + plan.id,
        )
      ).items,
    ).toHaveLength(3);
    await change<Scenario>(
      qa,
      'POST',
      project + '/cases/' + second.id + '/archive',
      { expectedRevision: second.revision },
      200,
    );
    await assertStatus(
      await mutate(qa, 'POST', endpoint, {
        caseId: second.id,
        requestId: randomUUID(),
      }),
      409,
    );
    await change(
      qa,
      'POST',
      project + '/archive',
      { expectedRevision: beforeArchive.revision },
      200,
    );
    await assertStatus(await mutate(qa, 'POST', endpoint, request), 409);
    expect((await read<Attempt>(viewer, endpoint + '/' + started.id)).id).toBe(
      started.id,
    );
  } finally {
    await Promise.all(contexts.map((ctx) => ctx.dispose()));
  }
});

test('cronômetro único, transferência, retomada e pausa real pelo Runner', async ({
  baseURL,
  page,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const qa = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const colleague = await signInFixture(baseURL!, contexts, 13);
    await setProfile(qa, colleague, 'QA');
    const projectData = await createProject(qa);
    const project = projectPath(projectData);
    const endpoint = project + '/test-executions';
    const first = await createCase(qa, project, 'Verificação interativa');
    const second = await createCase(qa, project, 'Verificação paralela');
    const plan = await planWith(qa, project, [first.id, second.id]);
    const queue = await read<Workspace>(
      qa,
      endpoint + '/workspace?planId=' + plan.id,
    );
    const item = queue.items.find((entry) => entry.caseId === first.id)!;
    const started = await change<Attempt>(
      qa,
      'POST',
      endpoint,
      { caseId: first.id, itemId: item.itemId, requestId: randomUUID() },
      201,
    );
    await assertStatus(
      await mutate(qa, 'POST', endpoint, {
        caseId: second.id,
        requestId: randomUUID(),
      }),
      409,
    );
    await assertStatus(
      await mutate(colleague, 'POST', endpoint, {
        caseId: first.id,
        itemId: item.itemId,
        requestId: randomUUID(),
      }),
      409,
    );
    const parallel = await change<Attempt>(
      colleague,
      'POST',
      endpoint,
      { caseId: second.id, requestId: randomUUID() },
      201,
    );
    const transferred = await update(qa, endpoint, started, {
      action: 'transfer',
      assigneeId: colleague.id,
    });
    expect(transferred).toMatchObject({
      state: 'PAUSED',
      actorId: qa.id,
      assigneeId: colleague.id,
    });
    expect(transferred.elapsedMs).toBeGreaterThanOrEqual(started.elapsedMs);
    await assertStatus(
      await mutate(colleague, 'PATCH', endpoint + '/' + transferred.id, {
        action: 'resume',
        revision: transferred.revision,
      }),
      409,
    );
    await update(colleague, endpoint, parallel, {
      action: 'cancel',
      reason: 'Liberar cronômetro para esta demonstração',
    });
    const resumed = await update(colleague, endpoint, transferred, {
      action: 'resume',
    });
    expect(resumed.startedRunningAt).not.toBeNull();
    await page
      .context()
      .addCookies((await colleague.client.storageState()).cookies);
    const url =
      '/central-testes?' +
      new URLSearchParams({
        projeto: projectData.id,
        plano: plan.id,
        aba: 'executar',
        execucao: resumed.id,
      });
    await page.goto(url);
    await expect(
      page.getByRole('link', { name: 'Abrir execução ativa' }),
    ).toBeVisible();
    const obtained = page.getByLabel('Resultado obtido', { exact: true });
    await expect(obtained).toBeVisible();
    await obtained.fill('Cliente localizado no ambiente de teste.');
    await expect
      .poll(
        async () =>
          (await read<Attempt>(colleague, endpoint + '/' + resumed.id)).steps[0]
            .actual,
      )
      .toBe('Cliente localizado no ambiente de teste.');
    const savePath = process.env.QA_EXECUTION_EVIDENCE_DIR;
    if (savePath) await page.setViewportSize({ width: 1280, height: 1800 });
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    const theme = page.getByLabel('Tema');
    for (const palette of ['light', 'dark']) {
      await theme.selectOption(palette);
      await expect(page.locator('html')).toHaveAttribute(
        'data-qa-theme',
        palette,
      );
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      const violations = await page.evaluate(async () => {
        const { axe } = window as Window & { axe?: typeof import('axe-core') };
        if (!axe) throw new Error('Axe indisponível.');
        const report = await axe.run('.qa-runner', {
          runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
        });
        return report.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map(({ target }) => target),
        }));
      });
      expect(violations).toEqual([]);
      if (savePath) {
        await page.evaluate(() =>
          window.scrollTo({ top: 0, behavior: 'instant' }),
        );
        await page.screenshot({
          path: savePath + '/runner-' + palette + '.png',
        });
      }
    }
    await page.getByRole('button', { name: 'Pausar', exact: true }).click();
    await expect
      .poll(
        async () =>
          (await read<Attempt>(colleague, endpoint + '/' + resumed.id)).state,
      )
      .toBe('PAUSED');
    await page.reload();
    await expect(obtained).toHaveValue(
      'Cliente localizado no ambiente de teste.',
    );
    await expect(
      page.getByRole('button', { name: 'Retomar', exact: true }),
    ).toBeVisible();
    const paused = await read<Attempt>(colleague, endpoint + '/' + resumed.id);
    await assertStatus(
      await mutate(qa, 'PATCH', endpoint + '/' + resumed.id, {
        revision: paused.revision,
        action: 'adjust-time',
        deltaSeconds: 60,
        reason: 'Intervalo atribuído a outro responsável',
      }),
      403,
    );
    await assertStatus(
      await mutate(colleague, 'PATCH', endpoint + '/' + resumed.id, {
        revision: paused.revision,
        action: 'adjust-time',
        deltaSeconds: -2_147_483_647,
        reason: 'Tentativa de tornar o total negativo',
      }),
      422,
    );
    await page
      .getByRole('button', { name: 'Ajustar tempo', exact: true })
      .click();
    const adjust = page.getByRole('dialog');
    await adjust.getByLabel(/segundos/i).fill('60');
    await adjust
      .getByLabel(/justificativa/i)
      .fill('Tempo confirmado fora do Runner');
    await adjust
      .getByRole('button', { name: 'Ajustar tempo efetivo', exact: true })
      .click();
    await expect
      .poll(
        async () =>
          (await read<Attempt>(colleague, endpoint + '/' + resumed.id))
            .elapsedMs,
      )
      .toBe(paused.elapsedMs + 60_000);
    expect(
      (await read<Attempt>(colleague, endpoint + '/' + resumed.id)).history,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'adjust-time',
          metadata: expect.objectContaining({
            deltaSeconds: 60,
            elapsedBeforeMs: paused.elapsedMs,
          }),
        }),
      ]),
    );
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole('button', { name: 'Voltar à fila' }).click();
    const queueTable = page.getByRole('table', {
      name: 'Cenários para execução',
    });
    for (const title of ['Verificação interativa', 'Verificação paralela']) {
      await queueTable
        .getByRole('row', { name: new RegExp(title) })
        .getByRole('checkbox')
        .check();
    }
    await page.getByRole('button', { name: 'Executar seleção (2)' }).click();
    await expect(
      page.getByRole('heading', { name: 'Verificação interativa' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Próximo cenário' }).click();
    await expect(
      page.getByRole('heading', { name: 'Verificação paralela' }),
    ).toBeVisible();
  } finally {
    await Promise.all(contexts.map((ctx) => ctx.dispose()));
  }
});
