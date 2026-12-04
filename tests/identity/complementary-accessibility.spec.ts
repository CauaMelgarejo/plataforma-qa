import { expect, test } from '@playwright/test';
import type { AxeResults } from 'axe-core';

const publicPages = [
  '/login',
  '/convite',
  '/recuperar-senha',
  '/redefinir-senha',
  '/acesso-negado',
  '/sessao-expirada',
];
const authenticatedPages = [
  '/conta/senha',
  '/conta/sessoes',
  '/administracao/usuarios',
  '/administracao/equipes',
  '/administracao/convites',
  '/administracao/perfis-permissoes',
];

test('@audit acessibilidade das 12 telas no recorte carregado', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const results: Array<{
    path: string;
    theme: string;
    overflow: boolean;
    violations: string[];
  }> = [];
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [authenticated, paths] of [
    [false, publicPages],
    [true, authenticatedPages],
  ] as const) {
    if (authenticated) {
      await page.goto('/login');
      await page
        .getByRole('textbox', { name: 'E-mail' })
        .fill('qa-admin@example.invalid');
      await page.locator('input[name="password"]').fill('Amostra-Adm!42');
      await page.getByRole('button', { name: 'Entrar' }).click();
      await expect(page).toHaveURL(/\/conta\/sessoes$/);
    }
    for (const path of paths) {
      await page.goto(path);
      const expected = new URL(path, page.url()).href;
      await expect(page).toHaveURL(expected);
      await expect(
        page.getByRole('main').getByRole('heading', { level: 1 }),
      ).toBeVisible();
      const skip = page.getByRole('link', { name: 'Ir para o conteúdo' });
      // Identity pages may move focus to their heading on navigation.
      // Traverse the keyboard order until the skip link is reached.
      for (let step = 0; step < 25; step++) {
        if (await skip.evaluate((link) => link === document.activeElement))
          break;
        await page.keyboard.press('Shift+Tab');
      }
      await expect(skip).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('main')).toBeFocused();
      for (const theme of ['light', 'dark']) {
        await page.getByLabel('Tema').selectOption(theme);
        await expect(page.locator('html')).toHaveAttribute(
          'data-qa-theme',
          theme,
        );
        if (theme === 'light')
          await page.addScriptTag({
            path: require.resolve('axe-core/axe.min.js'),
          });
        const item = await page.evaluate(async () => {
          const engine = (
            window as Window & {
              axe?: {
                run: (options: { runOnly: string[] }) => Promise<AxeResults>;
              };
            }
          ).axe;
          if (!engine) throw new Error('Axe indisponível.');
          const result = await engine.run({
            runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
          });
          return {
            overflow:
              document.documentElement.scrollWidth >
              document.documentElement.clientWidth,
            violations: result.violations.map(
              ({ id, nodes }) => id + ' (' + nodes.length + ')',
            ),
          };
        });
        results.push({ path, theme, ...item });
      }
    }
  }
  console.log('AUDIT_ACCESSIBILITY ' + JSON.stringify(results));
  expect(
    results.filter((row) => row.overflow || row.violations.length),
  ).toEqual([]);
});
