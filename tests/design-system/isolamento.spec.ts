import { expect, test } from '@playwright/test';

test('CA-DS-04 · o build produtivo responde 404 para o catálogo', async ({
  request,
}) => {
  const home = await request.get('/');
  expect(home.status()).toBe(200);

  const catalog = await request.get('/design-system', {
    maxRedirects: 0,
  });
  expect(catalog.status()).toBe(404);
  const body = await catalog.text();
  expect(body).not.toContain('Cenários de teste');
  expect(body).not.toContain('QA-024');
});
