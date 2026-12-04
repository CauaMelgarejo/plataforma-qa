import { expect, test, type Page } from '@playwright/test';

async function scanCatalog(page: Page): Promise<void> {
  const violations = await page.evaluate(async () => {
    const { axe } = window as Window & { axe?: typeof import('axe-core') };
    if (!axe) throw new Error('O runtime axe-core não foi carregado.');
    const report = await axe.run(
      { exclude: ['nextjs-portal'] },
      {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
        },
      },
    );
    return report.violations.map(({ id, impact, nodes }) => ({
      id,
      impact,
      elements: nodes.map(({ target, failureSummary }) => ({
        target,
        failureSummary,
      })),
    }));
  });

  expect(violations).toEqual([]);
}

for (const [theme, colorScheme] of [
  ['Claro', 'light'],
  ['Escuro', 'dark'],
] as const) {
  test(`CA-DS-05 · axe avalia catálogo, estados e diálogo no tema ${theme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    const response = await page.goto('/design-system');
    expect(response?.status()).toBe(200);
    await page.getByRole('button', { name: theme, exact: true }).click();
    await expect(page.locator('.ds-root')).toHaveAttribute(
      'data-ds-theme',
      colorScheme,
    );
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });

    await scanCatalog(page);

    await page
      .getByRole('button', { name: 'Novo cenário', exact: true })
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await scanCatalog(page);
    await page.keyboard.press('Escape');

    await page.getByRole('tab', { name: 'Componentes e estados' }).click();
    await expect(
      page.getByRole('tabpanel', { name: 'Componentes e estados' }),
    ).toBeVisible();
    await scanCatalog(page);
    await expect
      .poll(() =>
        page
          .locator('.ds-root')
          .evaluate(
            (node) =>
              node
                .getAnimations({ subtree: true })
                .filter((animation) => animation.playState === 'running')
                .length,
          ),
      )
      .toBe(0);
  });
}
