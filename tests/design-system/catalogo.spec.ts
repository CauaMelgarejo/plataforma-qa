import { expect, test, type Page } from '@playwright/test';

const viewports = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];

const themes = [
  { label: 'Claro', value: 'light' },
  { label: 'Escuro', value: 'dark' },
] as const;

async function openCatalog(page: Page): Promise<void> {
  const response = await page.goto('/design-system');
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole('heading', { name: 'Cenários de teste', exact: true }),
  ).toBeVisible();
}

async function chooseTheme(
  page: Page,
  theme: (typeof themes)[number],
): Promise<void> {
  const button = page.getByRole('button', { name: theme.label, exact: true });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.ds-root')).toHaveAttribute(
    'data-ds-theme',
    theme.value,
  );
}

async function expectDocumentToFit(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
}

test('CA-DS-01 · o tema segue o sistema e preserva a escolha após recarregar', async ({
  page,
  context,
}) => {
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (
      message.type() === 'error' &&
      /hydrat|did(?:n't| not) match/i.test(message.text())
    ) {
      browserErrors.push(message.text());
    }
  });
  await page.emulateMedia({ colorScheme: 'dark' });
  await openCatalog(page);

  const root = page.locator('.ds-root');
  const system = page.getByRole('button', { name: 'Sistema', exact: true });
  await expect(system).toHaveAttribute('aria-pressed', 'true');
  await expect(root).toHaveAttribute('data-ds-theme', 'system');
  await expect(root).toHaveCSS('color-scheme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveCSS('color-scheme', 'light');

  await chooseTheme(page, themes[1]);
  expect(await context.cookies()).toEqual(
    expect.arrayContaining([expect.objectContaining({ name: 'qa_ds_theme' })]),
  );
  await page.reload();
  await expect(root).toHaveAttribute('data-ds-theme', 'dark');
  await expect(
    page.getByRole('button', { name: 'Escuro', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');

  await system.click();
  await expect(root).toHaveAttribute('data-ds-theme', 'system');
  await expect(root).toHaveCSS('color-scheme', 'light');
  await page.reload();
  await expect(system).toHaveAttribute('aria-pressed', 'true');
  await expect(root).toHaveAttribute('data-ds-theme', 'system');
  await expect(root).toHaveCSS('color-scheme', 'light');
  expect(browserErrors).toEqual([]);
});

for (const viewport of viewports) {
  test(`CA-DS-03 · o catálogo cabe em ${viewport.width}×${viewport.height} nos dois temas`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await openCatalog(page);

    for (const theme of themes) {
      await chooseTheme(page, theme);
      await expectDocumentToFit(page);
      await expect(page.getByRole('table')).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Novo cenário', exact: true }),
      ).toBeVisible();
    }
  });
}

test('CA-DS-05 · reflow a 320 px e navegação móvel pelo teclado', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openCatalog(page);

  for (const theme of themes) {
    await chooseTheme(page, theme);
    await expectDocumentToFit(page);
  }

  const toggle = page.getByRole('button', { name: 'Alternar barra lateral' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: 'Fechar navegação' }).press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});

test('CA-DS-03 · sidebar e abas preservam seleção e respondem ao teclado', async ({
  page,
}) => {
  await openCatalog(page);
  const toggle = page.getByRole('button', { name: 'Alternar barra lateral' });
  const initialState = await toggle.getAttribute('aria-expanded');
  expect(initialState).toMatch(/^(true|false)$/);
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute(
    'aria-expanded',
    initialState === 'true' ? 'false' : 'true',
  );
  await expect(toggle).toBeFocused();

  const scenarios = page.getByRole('tab', { name: 'Cenários', exact: true });
  const components = page.getByRole('tab', {
    name: 'Componentes e estados',
    exact: true,
  });
  await scenarios.press('ArrowRight');
  await expect(components).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(components).toHaveAttribute('aria-selected', 'true');
  const panel = page.getByRole('tabpanel', { name: 'Componentes e estados' });
  await expect(panel).toBeVisible();
  await page.keyboard.press('Tab');
  if (await panel.evaluate((node) => node === document.activeElement)) {
    await page.keyboard.press('Tab');
  }
  await expect(panel.getByRole('button').first()).toBeFocused();
  await components.focus();
  await page.keyboard.press('Home');
  await expect(scenarios).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(scenarios).toHaveAttribute('aria-selected', 'true');
});

test('CA-DS-03/07 · retornar ao projeto mantém filtro, página e aba', async ({
  page,
}) => {
  await openCatalog(page);
  const project = page.getByRole('button', {
    name: 'Projeto Aurora',
    exact: true,
  });
  const overview = page.getByRole('button', {
    name: 'Visão geral',
    exact: true,
  });
  await project.click();
  await expect(project).toHaveAttribute('aria-pressed', 'true');

  const search = page.getByLabel('Buscar por nome ou código');
  await search.fill('QA-');
  await page
    .getByRole('button', { name: 'Aplicar filtros', exact: true })
    .click();
  const next = page.getByRole('button', { name: 'Próxima página' });
  const previous = page.getByRole('button', { name: 'Página anterior' });
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(previous).toBeEnabled();

  const firstRow = page.getByRole('table').getByRole('row').nth(1);
  const originalRow = await firstRow.innerText();
  const components = page.getByRole('tab', { name: 'Componentes e estados' });
  await components.click();
  await overview.click();
  await expect(overview).toHaveAttribute('aria-pressed', 'true');
  await project.click();
  await expect(project).toHaveAttribute('aria-pressed', 'true');
  await expect(components).toHaveAttribute('aria-selected', 'true');

  await page.getByRole('tab', { name: 'Cenários', exact: true }).click();
  await expect(search).toHaveValue('QA-');
  await expect(previous).toBeEnabled();
  await expect(firstRow).toHaveText(originalRow, { useInnerText: true });
});

test('CA-DS-02/03/07 · diálogos têm foco, Escape e retorno ao acionador', async ({
  page,
}) => {
  await openCatalog(page);

  const details = page.getByRole('button', { name: 'Ver QA-024' });
  await details.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Detalhes do cenário' });
  await expect(drawer).toBeVisible();
  await expect
    .poll(() =>
      drawer.evaluate((node) => node.contains(document.activeElement)),
    )
    .toBe(true);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(details).toBeFocused();

  const create = page.getByRole('button', {
    name: 'Novo cenário',
    exact: true,
  });
  await create.press('Enter');
  const formDialog = page.getByRole('dialog');
  const title = formDialog.getByRole('textbox', { name: 'Nome do cenário' });
  await expect(title).toBeVisible();
  await title.fill('Amostra para revisão');
  await formDialog.getByRole('button', { name: 'Revisar cadastro' }).click();

  const confirmation = page.getByRole('alertdialog', {
    name: 'Confirmar ação',
  });
  await expect(confirmation).toBeVisible();
  const safeAction = confirmation.getByRole('button', {
    name: /Voltar|Cancelar/,
  });
  await expect(safeAction).toBeFocused();
  await page.keyboard.press('Tab');
  await expect
    .poll(() =>
      confirmation.evaluate((node) => node.contains(document.activeElement)),
    )
    .toBe(true);
  await page.keyboard.press('Escape');
  await expect(confirmation).toBeHidden();
  await expect(title).toHaveValue('Amostra para revisão');
  await page.keyboard.press('Escape');
  await expect(formDialog).toBeHidden();
  await expect(create).toBeFocused();
});

test('CA-DS-02/07 · confirmar demonstra o retorno sem chamar API ou persistir', async ({
  page,
}) => {
  const backendRequests: string[] = [];
  const expectedOrigin = new URL('/design-system', 'http://127.0.0.1:43120')
    .origin;
  page.on('request', (request) => {
    const method = request.method();
    const { pathname, origin } = new URL(request.url());
    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(method) ||
      pathname.startsWith('/api/') ||
      origin !== expectedOrigin
    ) {
      backendRequests.push(`${method} ${pathname}`);
    }
  });
  await openCatalog(page);

  const create = page.getByRole('button', {
    name: 'Novo cenário',
    exact: true,
  });
  await create.click();
  const form = page.getByRole('dialog');
  await form
    .getByRole('textbox', { name: 'Nome do cenário' })
    .fill('Registro sintético');
  await form.getByRole('button', { name: 'Revisar cadastro' }).click();
  const confirm = page.getByRole('alertdialog', { name: 'Confirmar ação' });
  await confirm.getByRole('button', { name: 'Confirmar', exact: true }).click();

  await expect(confirm).toBeHidden();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(create).toBeFocused();
  await expect(
    page.getByRole('status').filter({
      hasText: 'Ação demonstrativa concluída. Nenhum registro foi salvo.',
    }),
  ).toBeVisible();
  await expect(page.getByRole('table')).not.toContainText('Registro sintético');
  expect(backendRequests).toEqual([]);
});

test('CA-DS-02/05 · controles nativos e retentativa preservam teclado e foco', async ({
  page,
}) => {
  await openCatalog(page);
  await page.getByRole('tab', { name: 'Componentes e estados' }).click();
  const checkbox = page.getByRole('checkbox', { name: 'Seleção parcial' });
  await expect(checkbox).toHaveJSProperty('indeterminate', true);
  await checkbox.press('Space');
  await expect(checkbox).toBeChecked();
  const first = page.getByRole('radio', { name: 'Com texto' });
  await first.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Com ícone' })).toBeChecked();
  await expect(first).not.toBeChecked();
  const retry = page.getByRole('button', { name: 'Tentar novamente' });
  await retry.press('Enter');
  await expect(retry).toHaveAttribute('aria-busy', 'true');
  await expect(retry).toBeFocused();
  await expect(
    page.getByRole('group', { name: 'Retentativa demonstrada' }),
  ).toBeFocused();
});

test('CA-DS-03 · Voltar ao projeto entrega o foco ao conteúdo', async ({
  page,
}) => {
  await openCatalog(page);
  await page.getByRole('button', { name: 'Visão geral' }).click();
  await page.getByRole('button', { name: 'Voltar ao projeto' }).press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Cenários de teste' }),
  ).toBeFocused();
});
