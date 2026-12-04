import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, request, test, type Page } from '@playwright/test';
import type { AxeResults } from 'axe-core';

const admin = 'qa-admin@example.invalid';
const password = 'Amostra-Adm!42';
const invitedPassword = 'Convidada!74';
const replacement = 'Renovada!12';
const webOrigin = 'http://127.0.0.1:43220';

async function login(page: Page, email: string, secret: string) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  const passwordInput = page.locator('input[name="password"]');
  await expect(passwordInput).toHaveAccessibleName('Senha');
  await passwordInput.fill(secret);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/conta\/sessoes$/);
}

async function post(page: Page, endpoint: string, data: unknown) {
  return page.evaluate(
    async ({ endpoint, data }) => {
      const challenge = await fetch('/api/v1/auth/csrf', { cache: 'no-store' });
      if (!challenge.ok) throw new Error('Desafio indisponível.');
      const value = (await challenge.json()) as { csrfToken: string };
      const response = await fetch('/api/v1' + endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': value.csrfToken,
        },
        body: JSON.stringify(data),
      });
      return {
        status: response.status,
        body: response.status === 204 ? '' : await response.text(),
        location: response.headers.get('location'),
      };
    },
    { endpoint, data },
  );
}

async function deliveryFor(
  email: string,
  kind: string,
): Promise<string | undefined> {
  const path = process.env.AUTH_CAPTURE_DIR;
  if (!path) throw new Error('Capturador fictício indisponível.');
  for (const name of await readdir(path)) {
    if (!/^qa-identity-[a-f0-9-]+\.json$/.test(name)) continue;
    try {
      const data = JSON.parse(await readFile(join(path, name), 'utf8')) as {
        recipient: string;
        kind: string;
        link: string;
      };
      if (data.recipient === email && data.kind === kind) return data.link;
    } catch {
      // An in-progress capture is retried without exposing its path or contents.
    }
  }
}

test('CA-AUTH-01 · convite, sessão e redefinição real por transporte local', async ({
  page,
  browser,
}) => {
  const email = 'convidada-qa@example.invalid';
  await login(page, admin, password);
  const invitation = await post(page, '/auth/invitations', { email });
  expect(invitation.status).toBe(201);
  await expect
    .poll(async () => Boolean(await deliveryFor(email, 'invitation')))
    .toBe(true);
  const link = await deliveryFor(email, 'invitation');
  if (!link) throw new Error('Link fictício indisponível.');

  const guest = await browser.newContext({ baseURL: webOrigin });
  const guestPage = await guest.newPage();
  try {
    await guestPage.goto(link);
    await guestPage
      .locator('input[name="displayName"]')
      .fill('Convidada de teste');
    await guestPage.locator('input[name="password"]').fill(invitedPassword);
    await guestPage.getByRole('button', { name: 'Aceitar convite' }).click();
    await expect(
      guestPage.getByText('Conta criada.', { exact: false }),
    ).toBeVisible();
    await login(guestPage, email, invitedPassword);
    const administrative = await guestPage.request.get('/api/v1/users');
    expect(administrative.status()).toBe(403);

    const reset = await post(page, '/auth/password-reset/requests', { email });
    const absent = await post(page, '/auth/password-reset/requests', {
      email: 'inexistente-qa@example.invalid',
    });
    expect(reset.status).toBe(202);
    expect(reset).toEqual(absent);
    await expect
      .poll(async () => Boolean(await deliveryFor(email, 'password-reset')))
      .toBe(true);
    const resetLink = await deliveryFor(email, 'password-reset');
    if (!resetLink) throw new Error('Recuperação fictícia indisponível.');
    await page.goto(resetLink);
    await page.locator('input[name="password"]').fill(replacement);
    await page.getByRole('button', { name: 'Redefinir senha' }).click();
    await expect(
      page.getByText('Senha redefinida.', { exact: false }),
    ).toBeVisible();
    expect((await guestPage.request.get('/api/v1/auth/me')).status()).toBe(401);
    await login(guestPage, email, replacement);
    await guestPage.goto(link);
    await expect(guestPage.getByText('Link indisponível')).toBeVisible();
  } finally {
    await guest.close();
  }
});

test('CA-SEC-21 · login nos dois temas e navegação por teclado', async ({
  page,
}) => {
  await page.goto('/login');
  const theme = page.getByLabel('Tema');
  for (const palette of ['light', 'dark']) {
    await theme.selectOption(palette);
    await expect(page.locator('html')).toHaveAttribute(
      'data-qa-theme',
      palette,
    );
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    const violations = await page.evaluate(async () => {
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
      return result.violations.map(({ id, impact }) => ({ id, impact }));
    });
    expect(violations).toEqual([]);
  }
  await page.getByLabel('E-mail').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('input[name="password"]')).toBeFocused();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-qa-theme', 'dark');
});

test('CA-SEC-09 · emissor delegado recebe a mesma resposta sem diagnóstico', async ({
  page,
}) => {
  await login(page, 'delegado-qa@example.invalid', 'DelegadoSintetico!56');
  const existing = await post(page, '/auth/invitations', { email: admin });
  const eligible = await post(page, '/auth/invitations', {
    email: 'novo-qa@example.invalid',
  });
  const repeated = await post(page, '/auth/invitations', {
    email: 'novo-qa@example.invalid',
  });
  expect(existing).toEqual({
    status: 202,
    body: JSON.stringify({
      message:
        'Solicitação de convite recebida. Caso o destinatário esteja elegível, o convite será processado conforme as regras da plataforma.',
    }),
    location: null,
  });
  expect(eligible).toEqual(existing);
  expect(repeated).toEqual(existing);
  expect((await page.request.get('/api/v1/users')).status()).toBe(403);
});

test('capacidade local · 20 contas sintéticas iniciam sessões simultâneas', async () => {
  const users = await Promise.all(
    Array.from({ length: 20 }, () =>
      request.newContext({
        baseURL: webOrigin,
        extraHTTPHeaders: { Origin: webOrigin },
      }),
    ),
  );
  const durations: number[] = [];
  const started = performance.now();
  try {
    const accepted = await Promise.all(
      users.map(async (user, index) => {
        const start = performance.now();
        const challenge = await user.get('/api/v1/auth/csrf');
        if (!challenge.ok()) return [challenge.status()];
        const { csrfToken } = (await challenge.json()) as { csrfToken: string };
        const loginResponse = await user.post('/api/v1/auth/sessions', {
          headers: { 'X-CSRF-Token': csrfToken },
          data: {
            email: 'carga-qa-' + index + '@example.invalid',
            password: 'CargaSintetica!56',
          },
        });
        const session = await user.get('/api/v1/auth/me');
        durations.push(Math.round(performance.now() - start));
        return [loginResponse.status(), session.status()];
      }),
    );
    const sorted = durations.sort((a, b) => a - b);
    console.log(
      JSON.stringify({
        concurrentSyntheticUsers: users.length,
        totalMs: Math.round(performance.now() - started),
        p95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1] ?? null,
        complete: durations.length,
        nonSuccess: accepted.filter(
          ([loginCode, meCode]) => loginCode !== 201 || meCode !== 200,
        ).length,
      }),
    );
    expect(accepted).toEqual(users.map(() => [201, 200]));
  } finally {
    await Promise.all(users.map((user) => user.dispose()));
  }
});
