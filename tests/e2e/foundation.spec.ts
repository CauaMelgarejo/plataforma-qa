import { expect, test } from '@playwright/test';
import {
  apiOrigin,
  degradedWebOrigin,
  healthPath,
  unavailableApiOrigin,
} from './targets';

test('mostra que a API real está disponível na página técnica', async ({
  page,
  request,
}) => {
  const health = await request.get(new URL(healthPath, apiOrigin).href);
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok' });

  const document = await page.goto('/');
  expect(document?.status()).toBe(200);
  expect(await document?.text()).not.toContain(apiOrigin.origin);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Validação técnica' }),
  ).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('API disponível');

  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Ir para o conteúdo' });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#conteudo$/);
  await expect(page.getByRole('main')).toBeFocused();
});

test('explica que a API está indisponível quando a conexão é recusada', async ({
  page,
  request,
}) => {
  await expect(
    request.get(new URL(healthPath, unavailableApiOrigin).href, {
      timeout: 2000,
    }),
  ).rejects.toThrow(/ECONNREFUSED/);

  const document = await page.goto(degradedWebOrigin.href);
  expect(document?.status()).toBe(200);
  expect(await document?.text()).not.toContain(unavailableApiOrigin.origin);
  await expect(page.getByRole('status')).toHaveText('API indisponível');
});
