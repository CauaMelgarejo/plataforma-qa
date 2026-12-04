import { defineConfig, devices } from '@playwright/test';

const webOrigin = 'http://127.0.0.1:43220';
const apiOrigin = 'http://127.0.0.1:43221';

export default defineConfig({
  testDir: './tests/identity',
  workers: 1,
  outputDir: './test-results/identity',
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: webOrigin,
    locale: 'pt-BR',
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  webServer: [
    {
      name: 'API de identidade local',
      command: 'pnpm --filter @qa/api start',
      env: {
        NODE_ENV: 'test',
        API_HOST: '127.0.0.1',
        API_PORT: '43221',
        AUTH_ORIGIN: webOrigin,
      },
      url: apiOrigin + '/api/v1/health',
      reuseExistingServer: false,
    },
    {
      name: 'Web de identidade local',
      command: 'pnpm --filter @qa/web start --port 43220',
      env: {
        API_BASE_URL: apiOrigin,
        AUTH_ORIGIN: webOrigin,
        NEXT_TELEMETRY_DISABLED: '1',
      },
      url: webOrigin + '/login',
      reuseExistingServer: false,
    },
  ],
});
