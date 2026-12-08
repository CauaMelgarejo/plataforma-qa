import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';
import {
  adminEmail,
  adminPassword,
  assertStatus,
  change,
  createProject,
  mutate,
  projectPath,
  read,
  signIn,
  signInFixture,
  type Actor,
} from './actors';

type Plan = {
  id: string;
  cycleId: string;
  state: string;
  revision: string;
  plannedCount: number;
  associationCount: number;
  suiteCount: number;
  suites: Suite[];
};

type Suite = {
  id: string;
  name: string;
  parentId: string | null;
  position: number;
  archived: boolean;
};
type Scenario = { id: string; code: string; requirementCount: number };
type Page<T> = { items: T[]; nextCursor: string | null };

async function createPlan(actor: Actor, collection: string) {
  const { id } = await change<Plan>(
    actor,
    'POST',
    collection,
    { name: 'Plano integrado' },
    201,
  );
  return collection + '/' + id;
}

async function appendSuite(
  actor: Actor,
  path: string,
  name: string,
  parentId?: string,
) {
  const { revision } = await read<Plan>(actor, path);
  await assertStatus(
    await mutate(actor, 'POST', path + '/suites', {
      expectedRevision: revision,
      name,
      parentId,
    }),
    204,
  );
  const suite = (await read<Plan>(actor, path)).suites.find(
    (item) => item.name === name,
  );
  if (!suite) throw new Error('Suíte criada não retornou no plano.');
  return suite;
}

async function caseFixture(
  actor: Actor,
  root: string,
  title = 'Cenário reutilizável',
) {
  return change<Scenario>(
    actor,
    'POST',
    root + '/cases',
    {
      title,
      description: 'Demonstração sintética da Central de Testes.',
      format: 'TRADITIONAL',
      classificationCode: 'FUNCTIONAL',
      priority: 'HIGH',
      complexity: 2,
    },
    201,
  );
}

function casesPath(plan: string, suite: Suite) {
  return plan + '/suites/' + suite.id + '/cases';
}

test('Central reutiliza CASE em planos e suítes, mantém histórico e separa QA e Visualizador', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const qa = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const viewer = await signInFixture(baseURL!, contexts, 12);
    const root = projectPath(await createProject(qa));
    const other = projectPath(await createProject(qa));
    const collection = root + '/test-plans';
    const path = await createPlan(qa, collection);
    const otherPlan = await createPlan(qa, collection);
    const a = await appendSuite(qa, path, 'Regressão');
    const b = await appendSuite(qa, path, 'Busca', a.id);
    const c = await appendSuite(qa, otherPlan, 'Smoke');
    const scenario = await caseFixture(qa, root);
    const foreign = await caseFixture(qa, other);
    const requirement = await change<{ id: string }>(
      qa,
      'POST',
      root + '/requirements',
      {
        title: 'Busca navegável',
        description: 'Requisito sintético.',
      },
      201,
    );
    const caseDetails = await read<{ revision: string }>(
      qa,
      root + '/cases/' + scenario.id,
    );
    await change(
      qa,
      'PUT',
      root + '/cases/' + scenario.id + '/requirements/' + requirement.id,
      {
        expectedRevision: caseDetails.revision,
        linked: true,
      },
      200,
    );

    const initial = await read<Plan>(viewer, path);
    expect(initial.plannedCount).toBe(0);
    expect(initial.suiteCount).toBe(2);
    const payload = {
      expectedRevision: initial.revision,
      caseIds: [scenario.id],
      linked: true,
    };
    await assertStatus(
      await mutate(viewer, 'PUT', casesPath(path, a), payload),
      403,
    );
    await assertStatus(
      await mutate(viewer, 'POST', collection, { name: 'Sem acesso' }),
      403,
    );
    await assertStatus(
      await mutate(qa, 'PUT', casesPath(path, a), {
        ...payload,
        caseIds: [scenario.id, foreign.id],
      }),
      404,
    );
    expect((await read<Plan>(qa, path)).revision).toBe(initial.revision);
    const concurrent = await Promise.all([
      mutate(qa, 'PUT', casesPath(path, a), payload),
      mutate(qa, 'PUT', casesPath(path, b), payload),
    ]);
    expect(concurrent.map((response) => response.status()).sort()).toEqual([
      204, 409,
    ]);
    const current = await read<Plan>(qa, path);
    const missed = concurrent[0]!.status() === 409 ? a : b;
    await assertStatus(
      await mutate(qa, 'PUT', casesPath(path, missed), {
        ...payload,
        expectedRevision: current.revision,
      }),
      204,
    );
    const aligned = await read<Plan>(viewer, path);
    expect(aligned).toMatchObject({ plannedCount: 1, associationCount: 2 });
    expect(
      (await read<Page<Scenario>>(viewer, casesPath(path, a))).items,
    ).toEqual([
      expect.objectContaining({
        id: scenario.id,
        code: scenario.code,
        requirementCount: 1,
      }),
    ]);
    const otherSnapshot = await read<Plan>(qa, otherPlan);
    expect(otherSnapshot.cycleId).not.toBe(aligned.cycleId);
    await assertStatus(
      await mutate(qa, 'PUT', casesPath(otherPlan, c), {
        ...payload,
        expectedRevision: otherSnapshot.revision,
      }),
      204,
    );
    expect((await read<Plan>(viewer, otherPlan)).plannedCount).toBe(1);
    const library = await read<Page<Scenario>>(
      viewer,
      collection +
        '/library?' +
        new URLSearchParams({
          s: scenario.code,
          classification: 'FUNCTIONAL',
          priority: 'HIGH',
          complexity: '2',
          state: 'DRAFT',
        }),
    );
    expect(library.items.map(({ id }) => id)).toEqual([scenario.id]);
    const plans = await read<Page<Plan> & { totalCount: number }>(
      viewer,
      collection + '?limit=1',
    );
    expect(plans.totalCount).toBe(2);
    expect(plans.nextCursor).toBeTruthy();
    expect(
      (
        await read<Page<Plan>>(
          viewer,
          collection + '?limit=1&cursor=' + plans.nextCursor,
        )
      ).items[0]?.id,
    ).not.toBe(plans.items[0]?.id);
    await assertStatus(
      await qa.client.get('/api/v1' + other + '/test-plans/' + aligned.id),
      404,
    );

    await assertStatus(
      await mutate(qa, 'POST', path + '/state', {
        expectedRevision: aligned.revision,
        state: 'IN_PROGRESS',
      }),
      204,
    );
    const running = await read<Plan>(qa, path);
    await assertStatus(
      await mutate(qa, 'PATCH', path + '/suites/' + b.id, {
        expectedRevision: running.revision,
        name: 'Busca avançada',
      }),
      204,
    );
    const renamed = await read<Plan>(qa, path);
    await assertStatus(
      await mutate(qa, 'PUT', casesPath(path, b), {
        ...payload,
        expectedRevision: renamed.revision,
        linked: false,
      }),
      204,
    );
    const removed = await read<Plan>(qa, path);
    expect(removed).toMatchObject({ plannedCount: 1, associationCount: 1 });
    await assertStatus(
      await mutate(qa, 'POST', path + '/state', {
        expectedRevision: removed.revision,
        state: 'COMPLETED',
      }),
      422,
    );
    await assertStatus(
      await mutate(qa, 'POST', path + '/state', {
        expectedRevision: removed.revision,
        state: 'COMPLETED',
        reason: 'Encerramento com cenário ainda pendente',
      }),
      204,
    );
    const completed = await read<Plan>(qa, path);
    await assertStatus(
      await mutate(qa, 'PATCH', path, {
        expectedRevision: completed.revision,
        name: 'Imutável',
      }),
      409,
    );
    await assertStatus(
      await mutate(qa, 'POST', path + '/state', {
        expectedRevision: completed.revision,
        state: 'IN_PROGRESS',
      }),
      409,
    );
    await assertStatus(
      await mutate(qa, 'POST', path + '/state', {
        expectedRevision: completed.revision,
        state: 'IN_PROGRESS',
        reason: 'Revisão do escopo',
      }),
      204,
    );
    const reopened = await read<Plan>(qa, path);
    await assertStatus(
      await mutate(qa, 'POST', path + '/suites/' + a.id + '/archive', {
        expectedRevision: reopened.revision,
      }),
      204,
    );
    const archivedBranch = await read<Plan>(viewer, path);
    expect(archivedBranch).toMatchObject({ plannedCount: 0, suiteCount: 0 });
    expect(archivedBranch.suites.every(({ archived }) => archived)).toBe(true);
    expect(
      (await read<Page<Scenario>>(viewer, casesPath(path, a))).items[0]?.id,
    ).toBe(scenario.id);
    await assertStatus(
      await mutate(qa, 'POST', path + '/state', {
        expectedRevision: archivedBranch.revision,
        state: 'ARCHIVED',
      }),
      204,
    );
    expect((await read<Plan>(viewer, path)).state).toBe('ARCHIVED');
    const history = await read<
      Page<{ action: string; metadata: { reason?: string } }>
    >(viewer, path + '/history');
    expect(history.items.map(({ action }) => action)).toEqual(
      expect.arrayContaining([
        'test-plan.created',
        'test-plan.suite.archived',
        'test-plan.suite.cases.changed',
      ]),
    );
    expect(
      history.items.some(
        ({ metadata }) => metadata.reason === 'Revisão do escopo',
      ),
    ).toBe(true);
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});

test('Central valida movimento, ordem, escopo do plano e dez níveis na árvore', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const qa = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const collection = projectPath(await createProject(qa)) + '/test-plans';
    const path = await createPlan(qa, collection);
    const another = await createPlan(qa, collection);
    const foreign = await appendSuite(qa, another, 'Outra árvore');
    const root = await appendSuite(qa, path, 'Nível 1');
    const branch = await appendSuite(qa, path, 'Subárvore independente');
    await appendSuite(qa, path, 'Filho independente', branch.id);
    let last = root;
    for (let index = 2; index <= 10; index++)
      last = await appendSuite(qa, path, 'Nível ' + String(index), last.id);
    const plan = await read<Plan>(qa, path);
    const move = (suite: Suite, parentId: string | null, position: number) =>
      mutate(qa, 'POST', path + '/suites/' + suite.id + '/move', {
        expectedRevision: plan.revision,
        parentId,
        position,
      });
    await assertStatus(
      await mutate(qa, 'POST', path + '/suites', {
        expectedRevision: plan.revision,
        parentId: last.id,
        name: 'Inválida',
      }),
      409,
    );
    await assertStatus(await move(root, last.id, 0), 409);
    await assertStatus(await move(branch, last.parentId, 0), 409);
    await assertStatus(await move(branch, foreign.id, 0), 404);
    await assertStatus(await move(branch, null, 8), 409);
    await assertStatus(
      await qa.client.get(
        '/api/v1' + casesPath(path, { ...branch, id: randomUUID() }),
      ),
      404,
    );
    await assertStatus(await move(branch, null, 0), 204);
    const updated = await read<Plan>(qa, path);
    expect(
      updated.suites
        .filter(({ parentId }) => parentId === null)
        .map(({ id }) => id),
    ).toEqual([branch.id, root.id]);
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});

test('Central no navegador vincula cenário, mantém contexto CASE e apresenta Visualizador somente leitura', async ({
  baseURL,
  page,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const qa = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const viewer = await signInFixture(baseURL!, contexts, 14);
    const project = await change<{ id: string }>(
      qa,
      'POST',
      '/projects',
      {
        name: 'Portal de atendimento',
        code: 'PA' + randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase(),
        primaryOwnerId: qa.id,
      },
      201,
    );
    const root = '/projects/' + project.id;
    const collection = root + '/test-plans';
    const plan = await change<Plan>(
      qa,
      'POST',
      collection,
      {
        name: 'Validação do portal',
        description: 'Organização dos testes de acesso e pesquisa.',
      },
      201,
    );
    const path = collection + '/' + plan.id;
    const suite = await appendSuite(qa, path, 'Acesso e pesquisa');
    await appendSuite(qa, path, 'Pesquisa por nome', suite.id);
    const scenario = await caseFixture(qa, root, 'Pesquisa de clientes ativos');
    await caseFixture(qa, root, 'Abertura do portal');
    const url =
      '/central-testes?' +
      new URLSearchParams({
        projeto: project.id,
        plano: plan.id,
        suite: suite.id,
      });
    const evidence = process.env.QA_PLANS_EVIDENCE_DIR;
    async function capture(filename: string) {
      if (evidence)
        await page.screenshot({
          path: evidence + '/' + filename,
          animations: 'disabled',
          fullPage: true,
        });
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.context().addCookies((await qa.client.storageState()).cookies);
    await page
      .context()
      .addCookies([{ name: 'qa_theme', value: 'light', url: baseURL! }]);
    await page.goto('/conta/sessoes');
    const sidebar = page.getByRole('navigation', {
      name: 'Navegação principal',
    });
    await sidebar.getByRole('link', { name: 'Central de Testes' }).click();
    await expect(
      page.getByRole('heading', { name: 'Central de Testes', exact: true }),
    ).toBeVisible();
    await page.goto(url);
    await expect(page.getByRole('tab', { name: 'Executar' })).toBeEnabled();
    await expect(page.getByRole('tab', { name: 'Resultados' })).toBeEnabled();
    await expect(
      page.getByRole('heading', { name: 'Acesso e pesquisa' }),
    ).toBeVisible();
    await page
      .getByRole('link', { name: 'Adicionar cenários existentes' })
      .click();
    await page.getByLabel('Buscar por código ou título').fill('Pesquisa');
    await page.getByRole('button', { name: 'Filtrar', exact: true }).click();
    await expect(page).toHaveURL(/[?&]s=Pesquisa/);
    const checkbox = page.getByRole('checkbox', {
      name: 'Selecionar ' + scenario.code,
    });
    await expect(checkbox).toBeVisible();
    await expect(page.getByText('Abertura do portal')).toHaveCount(0);
    await checkbox.check();
    await expect(checkbox).toBeChecked();
    await capture('02-biblioteca-claro.png');
    const mutation = page.waitForResponse(
      (response) =>
        response.request().method() === 'PUT' &&
        response.url().endsWith('/cases'),
    );
    await page.getByRole('button', { name: /Adicionar selecionados/ }).click();
    expect((await mutation).status()).toBe(204);
    await page.getByRole('link', { name: 'Voltar à suíte' }).click();
    await expect(
      page.getByRole('table', { name: 'Cenários da suíte' }),
    ).toContainText(scenario.code);
    await capture('01-central-claro.png');
    await page
      .getByRole('link', { name: /Adicionar cenários existentes/ })
      .click();
    await page.getByLabel('Buscar por código ou título').fill('Pesquisa');
    await page.getByRole('button', { name: 'Filtrar', exact: true }).click();
    await expect(page).toHaveURL(/[?&]s=Pesquisa/);
    const filtered = new URL(page.url());
    await page
      .getByRole('link', { name: /Pesquisa de clientes ativos/ })
      .click();
    const details = page.getByRole('dialog', { name: 'Cenário de teste' });
    await page
      .getByRole('dialog', { name: 'Cenário de teste' })
      .getByRole('button', { name: 'Fechar' })
      .click();
    await expect(details).not.toBeVisible();
    await expect(page).toHaveURL(filtered.href);
    await expect(page.getByLabel('Buscar por código ou título')).toHaveValue(
      'Pesquisa',
    );
    await page.context().clearCookies();
    await page
      .context()
      .addCookies((await viewer.client.storageState()).cookies);
    await page
      .context()
      .addCookies([{ name: 'qa_theme', value: 'dark', url: baseURL! }]);
    await page.goto(url);
    await expect(page.locator('html')).toHaveAttribute('data-qa-theme', 'dark');
    await expect(
      page.getByRole('table', { name: 'Cenários da suíte' }),
    ).toContainText(scenario.code);
    await expect(page.getByRole('button', { name: 'Nova suíte' })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole('link', { name: 'Adicionar cenários existentes' }),
    ).toHaveCount(0);
    await capture('03-visualizador-escuro.png');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Recolher árvore' }).click();
    await expect(
      page.getByRole('button', { name: 'Expandir árvore' }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
    await capture('04-central-mobile.png');
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});

test('cadastro contextual valida escopo e reverte a gravação incompleta', async ({
  baseURL,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const qa = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const viewer = await signInFixture(baseURL!, contexts, 14);
    const root = projectPath(await createProject(qa));
    const other = projectPath(await createProject(qa));
    const plan = await createPlan(qa, root + '/test-plans');
    const suite = await appendSuite(qa, plan, 'Cadastro contextual');
    const foreign = await createPlan(qa, other + '/test-plans');
    const foreignSuite = await appendSuite(
      qa,
      foreign,
      'Suíte de outro projeto',
    );
    const requirement = await change<{ id: string }>(
      qa,
      'POST',
      root + '/requirements',
      { title: 'Pesquisa contextual', description: 'Requisito fictício.' },
      201,
    );
    const before = await read<Plan>(qa, plan);
    const endpoint = casesPath(plan, suite);
    const payload = {
      expectedRevision: before.revision,
      requestId: randomUUID(),
      approve: true,
      requirementIds: [requirement.id],
      scenario: {
        title: 'Cadastro atômico',
        description: 'Cenário fictício criado dentro da suíte.',
        classificationCode: 'FUNCTIONAL',
        format: 'TRADITIONAL',
        steps: [{ action: 'Pesquisar', expected: 'Encontrar cadastro' }],
      },
    };
    await assertStatus(await mutate(viewer, 'POST', endpoint, payload), 403);
    await assertStatus(
      await mutate(qa, 'POST', casesPath(plan, foreignSuite), payload),
      404,
    );
    await assertStatus(
      await mutate(qa, 'POST', endpoint, {
        ...payload,
        scenario: { ...payload.scenario, steps: [] },
      }),
      422,
    );
    expect(await read<Plan>(qa, plan)).toMatchObject({
      revision: before.revision,
      plannedCount: 0,
      associationCount: 0,
    });
    expect(
      (
        await read<Page<Scenario>>(
          qa,
          root + '/cases?s=Cadastro%20at%C3%B4mico',
        )
      ).items,
    ).toHaveLength(0);
    const [created, replayed] = await Promise.all([
      change<Scenario>(qa, 'POST', endpoint, payload, 201),
      change<Scenario>(qa, 'POST', endpoint, payload, 201),
    ]);
    expect(created).toMatchObject({ id: replayed.id, state: 'APPROVED' });
    await assertStatus(
      await mutate(qa, 'POST', endpoint, {
        ...payload,
        scenario: { ...payload.scenario, title: 'Outra intenção' },
      }),
      409,
    );
    expect(await read<Plan>(qa, plan)).toMatchObject({
      plannedCount: 1,
      associationCount: 1,
    });
    expect((await read<Page<Scenario>>(viewer, endpoint)).items).toEqual([
      expect.objectContaining({ id: created.id, requirementCount: 1 }),
    ]);
    const caseHistory = await read<Page<{ event: string }>>(
      viewer,
      root + '/cases/' + created.id + '/history',
    );
    expect(caseHistory.items.map(({ event }) => event)).toEqual(
      expect.arrayContaining(['created', 'approved', 'requirement.linked']),
    );
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});

test('edita no contexto da suíte, executa e consulta resultados do plano e da suíte', async ({
  baseURL,
  page,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const qa = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const viewer = await signInFixture(baseURL!, contexts, 14);
    const { id: projectId } = await createProject(qa);
    const evidence = process.env.QA_CENTRAL_EVIDENCE_DIR;
    const capture = async (file: string) => {
      if (!evidence) return;
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      await page.screenshot({
        path: evidence + '/' + file,
        animations: 'disabled',
      });
    };
    const root = '/projects/' + projectId;
    const path = await createPlan(qa, root + '/test-plans');
    const first = await appendSuite(qa, path, 'Pesquisa de registros');
    const second = await appendSuite(qa, path, 'Outra suíte');
    const plan = await read<Plan>(qa, path);
    const url =
      '/central-testes?' +
      new URLSearchParams({
        projeto: projectId,
        plano: plan.id,
        suite: first.id,
      });
    await page.setViewportSize({ width: 1440, height: 1020 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.context().addCookies((await qa.client.storageState()).cookies);
    await page.goto(url);
    await page.getByRole('link', { name: 'Novo cenário', exact: true }).click();
    const editor = page.getByRole('dialog', { name: 'Novo cenário' });
    await expect(editor).toContainText('Pesquisa de registros');
    await editor
      .getByRole('textbox', { name: 'Título' })
      .fill('Localizar registro sintético');
    await editor.getByLabel(/Classificação/).selectOption('FUNCTIONAL');
    await editor
      .getByLabel(/descrição/i, { exact: false })
      .fill('Consultar o registro de teste.');
    await editor.getByLabel(/ação.*passo 1/i).fill('Abrir a pesquisa');
    await editor
      .getByLabel(/resultado esperado.*passo 1/i)
      .fill('Pesquisa disponível');
    await capture('editor-claro.png');
    await editor.getByRole('button', { name: 'Salvar e aprovar' }).click();
    await expect(editor).not.toBeVisible();
    const suiteTable = page.getByRole('table', { name: 'Cenários da suíte' });
    await expect(suiteTable).toContainText('Localizar registro sintético');
    await capture('definir-claro.png');
    const {
      items: [scenario],
    } = await read<Page<Scenario>>(qa, casesPath(path, first));
    await suiteTable
      .getByRole('link', { name: /Localizar registro sintético/ })
      .click();
    const details = page.getByRole('dialog', { name: 'Cenário de teste' });
    await details.getByRole('button', { name: 'Editar cenário' }).click();
    const editing = page.getByRole('dialog', { name: 'Editar cenário' });
    await editing
      .getByRole('textbox', { name: 'Descrição' })
      .fill('Descrição revisada no contexto da suíte.');
    await editing.getByRole('button', { name: 'Salvar e aprovar' }).click();
    await expect(
      details.getByText('Descrição revisada no contexto da suíte.', {
        exact: true,
      }),
    ).toBeVisible();
    await expect(details.getByText('Aprovado', { exact: true })).toBeVisible();
    await details.getByRole('button', { name: 'Fechar' }).click();
    const secondary = await caseFixture(
      qa,
      root,
      'Validar política alternativa',
    );
    const current = await read<Plan>(qa, path);
    await assertStatus(
      await mutate(qa, 'PUT', casesPath(path, second), {
        expectedRevision: current.revision,
        caseIds: [scenario!.id, secondary.id],
        linked: true,
      }),
      204,
    );
    await assertStatus(
      await mutate(qa, 'POST', path + '/state', {
        expectedRevision: (await read<Plan>(qa, path)).revision,
        state: 'IN_PROGRESS',
      }),
      204,
    );
    await page.reload();
    await page.getByRole('tab', { name: 'Executar' }).click();
    await page.getByRole('button', { name: 'Iniciar', exact: true }).click();
    const result = page.getByLabel('Resultado do passo', { exact: true });
    await result.selectOption('APPROVED');
    await expect(
      page.getByText('Alterações salvas', { exact: true }),
    ).toBeVisible();
    await page
      .getByRole('combobox', { name: 'Tema', exact: true })
      .selectOption('dark');
    await expect(page.locator('html')).toHaveAttribute('data-qa-theme', 'dark');
    await capture('executar-escuro.png');
    await page
      .getByRole('button', { name: 'Finalizar execução', exact: true })
      .click();
    const finish = page.getByRole('dialog');
    await finish
      .getByRole('button', { name: 'Finalizar execução', exact: true })
      .click();
    await expect(
      page.getByText('Finalizada', { exact: true }).first(),
    ).toBeVisible();
    await page.getByRole('tab', { name: 'Resultados' }).click();
    const report = page.getByRole('table', { name: 'Resultados por cenário' });
    await expect(
      report.getByRole('row', { name: /Localizar registro sintético/ }),
    ).toContainText('Aprovado');
    await expect(
      report.getByRole('row', { name: /Validar política alternativa/ }),
    ).toHaveCount(0);
    await page.getByRole('link', { name: /Outra suíte/ }).click();
    await expect(
      report.getByRole('row', { name: /Localizar registro sintético/ }),
    ).toContainText('Aprovado');
    await expect(
      report.getByRole('row', { name: /Validar política alternativa/ }),
    ).toBeVisible();
    await expect(
      page.getByRole('table', { name: 'Histórico de tentativas' }),
    ).toContainText('Localizar registro sintético');
    await page
      .getByRole('link', { name: 'Todas as suítes', exact: true })
      .click();
    await expect(
      report.getByRole('row', { name: /Localizar registro sintético/ }),
    ).toHaveCount(1);
    await expect(
      page.getByRole('heading', { name: 'Resultados do ciclo' }),
    ).toBeVisible();
    await capture('resultados-escuro.png');
    await page.context().clearCookies();
    await page
      .context()
      .addCookies((await viewer.client.storageState()).cookies);
    await page.goto(url + '&aba=resultados');
    await expect(report).toContainText('Localizar registro sintético');
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  } finally {
    await Promise.all(contexts.map((actor) => actor.dispose()));
  }
});
