import { expect, test, type APIRequestContext } from '@playwright/test';
import {
  addMember,
  adminEmail,
  adminPassword,
  change,
  createProject,
  projectPath,
  signIn,
  signInFixture,
  setProfile,
} from './actors';

test('navegação autenticada preserva sidebar e tema e respeita permissões', async ({
  baseURL,
  page,
}) => {
  const contexts: APIRequestContext[] = [];
  try {
    const admin = await signIn(baseURL!, contexts, adminEmail, adminPassword);
    const visible = await createProject(admin);
    const restricted = await createProject(admin);
    const modules = projectPath(visible) + '/modules';
    const parent = await change<{ id: string; treeRevision: string }>(
      admin,
      'POST',
      modules,
      { name: 'Atendimento', expectedTreeRevision: visible.treeRevision },
      201,
    );
    const child = await change<{ id: string }>(
      admin,
      'POST',
      modules,
      {
        name: 'Pesquisa',
        parentId: parent.id,
        expectedTreeRevision: parent.treeRevision,
      },
      201,
    );
    await change(
      admin,
      'POST',
      projectPath(visible) + '/requirements',
      {
        title: 'Filtro preservado',
        description: 'Requisito sintético para testar a volta à matriz.',
        moduleId: child.id,
      },
      201,
    );
    const developer = await signInFixture(baseURL!, contexts, 13);
    await addMember(admin, visible, developer);
    await page
      .context()
      .addCookies((await developer.client.storageState()).cookies);

    await page.goto('/projetos/' + visible.id + '/cenarios');
    await expect(
      page.getByRole('heading', { name: 'Cenários de teste' }),
    ).toBeVisible();
    const sidebar = page.getByRole('navigation', {
      name: 'Navegação principal',
    });
    const projectNav = page.getByRole('navigation', {
      name: 'Navegação do projeto',
    });
    await expect(
      projectNav.getByRole('link', { name: 'Cenários', exact: true }),
    ).toHaveCount(0);
    await expect(
      sidebar.getByRole('link', { name: 'Central de Testes', exact: true }),
    ).toBeVisible();
    await expect(
      sidebar.getByRole('link', { name: 'Cenários', exact: true }),
    ).toHaveCount(0);
    await expect(
      sidebar.getByRole('link', { name: 'Usuários', exact: true }),
    ).toHaveCount(0);
    await expect(
      projectNav.getByLabel('Mais opções do projeto', { exact: true }),
    ).toHaveCount(0);
    const picker = page.getByLabel('Selecionar projeto');
    await picker.click();
    const option = page.locator(
      '.qa-project-picker a[href="/projetos/' + visible.id + '"]',
    );
    await expect(option).toBeVisible();
    await expect(
      page.locator(
        '.qa-project-picker a[href="/projetos/' + restricted.id + '"]',
      ),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(picker).toBeFocused();

    await page.getByRole('button', { name: 'Recolher navegação' }).click();
    await expect(
      page.getByRole('button', { name: 'Expandir navegação' }),
    ).toBeVisible();
    await sidebar.getByRole('link', { name: 'Tema', exact: true }).click();
    await expect(page.getByLabel('Tema')).toBeFocused();
    await page.getByLabel('Tema').selectOption('dark');
    await projectNav.getByRole('link', { name: 'Rastreabilidade' }).click();
    await expect(
      page.getByRole('heading', { name: 'Matriz de rastreabilidade' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Expandir navegação' }),
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-qa-theme', 'dark');
    await page.getByLabel('Pesquisar requisito').fill('preservado');
    await page.getByRole('button', { name: 'Filtrar', exact: true }).click();
    await page
      .getByRole('link', { name: 'Filtro preservado', exact: true })
      .click();
    await page.getByRole('link', { name: 'Voltar à lista' }).click();
    await expect(page.getByLabel('Pesquisar requisito')).toHaveValue(
      'preservado',
    );
    await expect(
      page.getByRole('link', { name: 'Filtro preservado', exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole('button', { name: 'Expandir navegação' }),
    ).toBeVisible();
    await projectNav
      .getByRole('link', { name: 'Módulos', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Abrir submódulos de Atendimento' })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Pesquisa', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Mover Pesquisa' }),
    ).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    const open = page.getByRole('button', { name: 'Abrir navegação' });
    await expect(sidebar).toBeHidden();
    await open.press('Enter');
    await expect(sidebar).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Fechar navegação', exact: true }),
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
    await expect(sidebar).toBeHidden();

    await setProfile(admin, developer, 'QA');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/projetos/' + visible.id);
    await expect(
      page.getByRole('heading', { name: 'Visão geral', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Arquivar projeto' }),
    ).toHaveCount(0);
    const projectMenu = projectNav.getByLabel('Mais opções do projeto', {
      exact: true,
    });
    await projectMenu.click();
    await projectNav.getByRole('link', { name: 'Acesso ao projeto' }).click();
    const accessTabs = page.getByRole('navigation', {
      name: 'Tipo de vínculo',
    });
    await expect(
      accessTabs.getByRole('link', { name: 'Membros' }),
    ).toHaveAttribute('aria-current', 'page');
    await accessTabs.getByRole('link', { name: 'Equipes' }).click();
    await expect(
      accessTabs.getByRole('link', { name: 'Equipes' }),
    ).toHaveAttribute('aria-current', 'page');
    await projectMenu.click();
    await projectNav.getByRole('link', { name: 'Configurações' }).click();
    await page.getByRole('button', { name: 'Arquivar projeto' }).click();
    const archive = page.getByRole('alertdialog', { name: 'Arquivar projeto' });
    await expect(archive).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(archive).toBeHidden();
    await projectNav
      .getByRole('link', { name: 'Requisitos', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Requisitos', exact: true }),
    ).toBeFocused();
    const requirementRow = page.getByRole('row', { name: /Filtro preservado/ });
    await expect(
      requirementRow.getByRole('cell', { name: 'Vinculado', exact: true }),
    ).toBeVisible();
    await page.goto('/administracao/usuarios');
    await expect(
      sidebar.getByRole('link', { name: 'Usuários', exact: true }),
    ).toBeVisible();
    const account = page
      .getByRole('row')
      .filter({ hasText: 'carga-qa-13@example.invalid' });
    await account.getByRole('button', { name: 'Alterar perfil' }).click();
    const dialog = page.getByRole('dialog', { name: 'Alterar perfil' });
    await dialog.getByLabel('Perfil').selectOption('VIS');
    await dialog.getByRole('button', { name: 'Salvar perfil' }).click();
    await expect(page).toHaveURL(new URL('/projetos', baseURL!).href);
    await expect(
      sidebar.getByRole('link', { name: 'Usuários', exact: true }),
    ).toHaveCount(0);
  } finally {
    await Promise.all(contexts.map((context) => context.dispose()));
  }
});
