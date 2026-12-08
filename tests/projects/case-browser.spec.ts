import { expect, test, type APIRequestContext } from '@playwright/test';
import type { AxeResults } from 'axe-core';
import {
  adminEmail,
  adminPassword,
  change,
  createProject,
  projectPath,
  signIn,
} from './actors';

test('edita, reordena e aprova cenário CASE com vínculo e cobertura no navegador', async ({
  baseURL,
  page,
}) => {
  test.setTimeout(60_000);
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const project = await createProject(admin);
    const requirement = await change<{ id: string; title: string }>(
      admin,
      'POST',
      projectPath(project) + '/requirements',
      {
        title: 'Evidência da busca CASE',
        description:
          'Requisito sintético para validar a navegação bidirecional.',
      },
      201,
    );
    await page
      .context()
      .addCookies((await admin.client.storageState()).cookies);
    await page.setViewportSize({ width: 390, height: 844 });
    const projectPage = '/projetos/' + project.id;
    await page.goto(projectPage + '/cenarios?s=Consulta&state=DRAFT');
    await expect(
      page.getByRole('heading', { name: 'Cenários de teste' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Novo cenário' }).click();
    await page.getByLabel('Título').fill('Consulta CASE pelo teclado');
    await page
      .getByLabel('Descrição')
      .fill('Objetivo sintético para o fluxo do navegador.');
    await page.getByLabel('Classificação').selectOption('FUNCTIONAL');
    await page.getByRole('button', { name: 'Adicionar passo' }).click();
    await page.getByLabel('Ação do passo 1').fill('Consultar primeiro');
    await page
      .getByLabel('Resultado esperado do passo 1')
      .fill('Encontrar o primeiro resultado');
    await page.getByRole('button', { name: 'Adicionar passo' }).click();
    await page.getByLabel('Ação do passo 2').fill('Consultar segundo');
    await page
      .getByLabel('Resultado esperado do passo 2')
      .fill('Encontrar o segundo resultado');
    await page.getByRole('button', { name: 'Subir passo 2' }).press('Enter');
    await expect(page.getByLabel('Ação do passo 1')).toHaveValue(
      'Consultar segundo',
    );
    await page.getByRole('button', { name: 'Criar rascunho' }).click();
    await expect(
      page.getByRole('heading', { name: 'Consulta CASE pelo teclado' }),
    ).toBeVisible();
    await expect(page.getByText('Rascunho', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Voltar aos cenários' }).click();
    await expect(page.getByLabel('Buscar por título ou código')).toHaveValue(
      'Consulta',
    );
    await expect(page.getByLabel('Situação do cenário')).toHaveValue('DRAFT');
    await page
      .getByRole('link', { name: /Consulta CASE pelo teclado/ })
      .click();
    await page.getByRole('link', { name: 'Editar cenário' }).click();

    const format = page.getByRole('combobox', { name: 'Formato', exact: true });
    await expect(format).toBeVisible();
    await format.focus({ timeout: 5_000 });
    await format.selectOption('BDD');
    let confirmation = page.getByRole('alertdialog', {
      name: 'Trocar o formato do cenário?',
    });
    await expect(confirmation).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(confirmation).toBeHidden();
    await expect(page.getByLabel('Ação do passo 1')).toHaveValue(
      'Consultar segundo',
    );
    await format.selectOption('BDD');
    confirmation = page.getByRole('alertdialog', {
      name: 'Trocar o formato do cenário?',
    });
    await confirmation.getByRole('button', { name: 'Trocar formato' }).click();
    for (const [index, [keyword, phrase]] of [
      ['GIVEN', 'um conjunto de resultados disponível'],
      ['WHEN', 'a pessoa pesquisa pelo título'],
      ['THEN', 'os resultados correspondentes aparecem'],
    ].entries()) {
      await page.getByRole('button', { name: 'Adicionar passo' }).click();
      await page
        .getByLabel('Palavra-chave do passo ' + (index + 1))
        .selectOption(keyword!);
      await page.getByLabel('Texto do passo ' + (index + 1)).fill(phrase!);
    }
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expect(
      page.getByText('um conjunto de resultados disponível'),
    ).toBeVisible();

    await page.getByText('Histórico do cenário', { exact: true }).click();
    const previousSteps = page
      .getByText('Consultar campos registrados', { exact: true })
      .first();
    await previousSteps.click();
    const visibleChanges = page.locator('details[open] > pre');
    await expect(visibleChanges).toBeVisible();
    await expect(visibleChanges).toContainText('Consultar segundo');
    await page.getByText('Histórico do cenário', { exact: true }).click();

    await page.getByText('Associar requisito', { exact: true }).click();
    await page.getByRole('button', { name: /Evidência da busca CASE/ }).click();
    await page.getByRole('button', { name: 'Vincular requisito' }).click();
    await expect(
      page.getByRole('link', { name: /Evidência da busca CASE/ }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Aprovar cenário' }).click();
    await page
      .getByRole('alertdialog', { name: 'Aprovar cenário' })
      .getByRole('button', { name: 'Confirmar' })
      .click();
    await expect(page.getByText('Aprovado', { exact: true })).toBeVisible();

    const scenarioUrl = page.url();
    const theme = page.getByLabel('Tema');
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    for (const palette of ['light', 'dark']) {
      await theme.selectOption(palette);
      await expect(page.locator('html')).toHaveAttribute(
        'data-qa-theme',
        palette,
      );
      const violations = await page.evaluate(async () => {
        const engine = (
          window as Window & {
            axe?: { run(options: { runOnly: string[] }): Promise<AxeResults> };
          }
        ).axe;
        if (!engine) throw new Error('Axe indisponível.');
        return (
          await engine.run({
            runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
          })
        ).violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map(({ target }) => target),
        }));
      });
      expect(violations).toEqual([]);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);

    await page.getByRole('link', { name: /Evidência da busca CASE/ }).click();
    await expect(page).toHaveURL(
      new RegExp('/requisitos/' + requirement.id + '$'),
    );
    await expect(
      page.getByRole('link', { name: /Consulta CASE pelo teclado/ }),
    ).toBeVisible();
    await page
      .getByRole('navigation', { name: 'Navegação do projeto' })
      .getByRole('link', { name: 'Rastreabilidade', exact: true })
      .click();
    const row = page.getByRole('row', { name: /Evidência da busca CASE/ });
    await expect(row.getByText('100%', { exact: true })).toBeVisible();
    await expect(page.getByText('N/D', { exact: true })).toBeVisible();

    await page.goto(scenarioUrl);
    await page.getByRole('button', { name: 'Arquivar cenário' }).click();
    await page
      .getByRole('alertdialog', { name: 'Arquivar cenário' })
      .getByRole('button', { name: 'Confirmar' })
      .click();
    await expect(page.getByText('Arquivado', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Editar cenário' }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'Reativar como Rascunho' }).click();
    await page
      .getByRole('alertdialog', { name: 'Reativar como Rascunho' })
      .getByRole('button', { name: 'Confirmar' })
      .click();
    await expect(page.getByText('Rascunho', { exact: true })).toBeVisible();

    await page.goto(projectPage + '/cenarios/configuracoes');
    await page.getByLabel('Código da nova classificação').fill('REGULATORIO');
    await page.getByLabel('Nome da nova classificação').fill('Regulatório');
    await page.getByRole('button', { name: 'Adicionar classificação' }).click();
    await expect(
      page.getByRole('heading', { name: 'Regulatório' }),
    ).toBeVisible();
    await page.getByLabel('Valor da nova complexidade').fill('13');
    await page.getByRole('button', { name: 'Adicionar complexidade' }).click();
    await expect(
      page.getByRole('heading', { name: '13', exact: true }),
    ).toBeVisible();
  } finally {
    await Promise.all(contexts.map((context) => context.dispose()));
  }
});
