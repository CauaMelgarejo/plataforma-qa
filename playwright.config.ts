import { defineConfig, devices } from '@playwright/test';
import {
  apiOrigin,
  degradedWebOrigin,
  healthPath,
  localHost,
  unavailableApiOrigin,
  webOrigin,
} from './tests/e2e/targets';

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  use: {
    baseURL: webOrigin.origin,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      name: 'API NestJS',
      command: 'pnpm --filter @qa/api start',
      env: {
        NODE_ENV: 'production',
        API_HOST: localHost,
        API_PORT: apiOrigin.port,
        API_OPENAPI_ENABLED: 'false',
      },
      url: new URL(healthPath, apiOrigin).href,
      timeout: 60_000,
      reuseExistingServer: false,
    },
    {
      name: 'Web com API disponível',
      command: `pnpm --filter @qa/web start --port ${webOrigin.port}`,
      env: { API_BASE_URL: apiOrigin.origin },
      url: webOrigin.href,
      timeout: 60_000,
      reuseExistingServer: false,
    },
    {
      name: 'Web com API indisponível',
      command: `pnpm --filter @qa/web start --port ${degradedWebOrigin.port}`,
      env: { API_BASE_URL: unavailableApiOrigin.origin },
      url: degradedWebOrigin.href,
      timeout: 60_000,
      reuseExistingServer: false,
    },
  ],
});
