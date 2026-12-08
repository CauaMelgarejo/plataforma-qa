import { expect, test } from '@playwright/test';

// Keep the original references for the historical Stage 02 design.
test.skip(
  process.platform !== 'win32',
  'Referências visuais Windows/Chromium.',
);

for (const [name, width, height] of [
  ['desktop', 1440, 900],
  ['movel', 390, 844],
] as const) {
  for (const [theme, colorScheme] of [
    ['claro', 'light'],
    ['escuro', 'dark'],
  ] as const) {
    test(`CA-DS-01/05 · referência visual ${name} ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      const response = await page.goto('/design-system');
      expect(response?.status()).toBe(200);
      await page
        .getByRole('button', {
          name: theme === 'claro' ? 'Claro' : 'Escuro',
          exact: true,
        })
        .click();
      await expect(page.locator('.ds-root')).toHaveAttribute(
        'data-ds-theme',
        colorScheme,
      );
      await expect(
        page.getByRole('heading', { name: 'Cenários de teste' }),
      ).toBeVisible();
      await page.addStyleTag({
        content: 'nextjs-portal { display: none !important; }',
      });
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      await expect(page).toHaveScreenshot(`eloom-${name}-${theme}.png`, {
        animations: 'disabled',
        caret: 'hide',
        scale: 'css',
      });
    });
  }
}
