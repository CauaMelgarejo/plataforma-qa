import { defineConfig, devices } from '@playwright/test';

const catalogOrigin = 'http://127.0.0.1:43120';
const productionOrigin = 'http://127.0.0.1:43121';
const catalogPath = '/design-system';

export default defineConfig({
  testDir: './tests/design-system',
  outputDir: './test-results/design-system',
  snapshotPathTemplate: '{testDir}/__screenshots__/{platform}/{arg}{ext}',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: 'light',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium-catalogo',
      testIgnore: '**/isolamento.spec.ts',
      use: { baseURL: catalogOrigin },
    },
    {
      name: 'chromium-producao',
      testMatch: '**/isolamento.spec.ts',
      use: { baseURL: productionOrigin },
    },
  ],
  webServer: [
    {
      name: 'Catálogo Next.js em desenvolvimento',
      command: 'pnpm --filter @qa/web dev --port 43120',
      env: { NEXT_TELEMETRY_DISABLED: '1', API_BASE_URL: '' },
      url: `${catalogOrigin}${catalogPath}`,
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      name: 'Aplicação Next.js compilada',
      command: 'pnpm --filter @qa/web start --port 43121',
      env: { NEXT_TELEMETRY_DISABLED: '1', API_BASE_URL: '' },
      url: productionOrigin,
      timeout: 60_000,
      reuseExistingServer: false,
    },
  ],
});
