import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { components } from '../../packages/contracts/src/index';

type Identity = components['schemas']['CurrentUserResponse'];

test('CA-SEC-11 e CA-SEC-21 · administrar equipe e membros pelo navegador', async ({
  page,
}) => {
  const teamName = `Equipe QA ${randomUUID()}`;
  await page.goto('/administracao/equipes');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('E-mail').fill('qa-admin@example.invalid');
  const passwordField = page.locator('input[name="password"]');
  await expect(passwordField).toHaveAccessibleName('Senha');
  await passwordField.fill('Amostra-Adm!42');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/conta\/sessoes$/);
  const identityResponse = await page.request.get('/api/v1/auth/me');
  expect(identityResponse.ok()).toBe(true);
  const administrator = (await identityResponse.json()) as Identity;

  await page.getByRole('link', { name: 'Equipes' }).click();
  const nameInput = page.getByLabel('Nome da equipe');
  const create = page.getByRole('button', { name: 'Criar equipe' });

  await nameInput.fill(teamName);
  await create.click();
  await expect(page.getByText('Equipe criada.', { exact: true })).toBeVisible();
  const team = page.getByRole('row').filter({ hasText: teamName });
  await expect(team).toBeVisible();

  await nameInput.fill(teamName.toUpperCase());
  await create.click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'impediram a ação',
  );
  await expect(team).toHaveCount(1);

  await team.getByRole('button', { name: 'Gerenciar membros' }).click();
  const memberDialog = page.getByRole('dialog', { name: 'Membros da equipe' });
  await expect(memberDialog).toBeVisible();
  const association = page.waitForResponse(
    (response) =>
      response.request().method() === 'PUT' &&
      new URL(response.url()).pathname.endsWith('/members/' + administrator.id),
  );
  await memberDialog
    .getByRole('button', { name: `Associar ${administrator.displayName}` })
    .click();
  expect((await association).status()).toBe(204);
  const members = memberDialog.getByRole('table', { name: 'Membros atuais' });
  await expect(
    members.getByText(administrator.displayName, { exact: true }),
  ).toBeVisible();
  await memberDialog.getByRole('button', { name: 'Fechar' }).click();
  await expect(
    team.getByRole('button', { name: 'Gerenciar membros' }),
  ).toBeFocused();

  await team.getByRole('button', { name: 'Arquivar equipe' }).click();
  const archive = page.getByRole('dialog', { name: 'Arquivar equipe' });
  await archive.getByRole('button', { name: 'Confirmar' }).click();
  await expect(
    archive.getByText('Equipe arquivada.', { exact: true }),
  ).toBeVisible();
  await archive.getByRole('button', { name: 'Fechar' }).click();
  await expect(team).toHaveCount(0);

  await page.getByLabel('Situação da equipe').selectOption('ARCHIVED');
  await expect(team.getByText('Arquivada', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Perfis e permissões' }),
  ).toHaveCount(0);
  await page.getByRole('link', { name: 'Usuários', exact: true }).click();
  const users = page.getByRole('table', { name: 'Usuários' });
  await expect(
    users.getByRole('columnheader', { name: 'Perfil' }),
  ).toBeVisible();
  await expect(
    users.getByRole('button', { name: 'Alterar perfil' }).first(),
  ).toBeVisible();
});
