import { expect, test } from '@playwright/test';
import type { AxeResults } from 'axe-core';
import { adminEmail, adminPassword } from './actors';

test('projetos acessíveis por teclado e sem violações axe nos dois temas', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(adminEmail);
  await page.locator('input[name="password"]').fill(adminPassword);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL('**/conta/sessoes');
  await page.goto('/projetos');
  await expect(
    page.getByRole('heading', { name: 'Projetos', exact: true }),
  ).toBeVisible();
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
      const result = await engine.run({
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      });
      return result.violations.map(({ id, impact, nodes }) => ({
        id,
        impact,
        targets: nodes.map(({ target }) => target),
      }));
    });
    expect(violations).toEqual([]);
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
  const newProject = page.getByRole('link', { name: 'Novo projeto' });
  await newProject.focus();
  await expect(newProject).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/projetos\/novo$/);
  await expect(
    page.getByRole('heading', { name: 'Novo projeto', exact: true }),
  ).toBeVisible();
});
