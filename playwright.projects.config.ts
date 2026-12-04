import { defineConfig, devices } from '@playwright/test';

const webOrigin = 'http://127.0.0.1:43420';
const apiOrigin = 'http://127.0.0.1:43421';
const performanceOnly = process.env.QA_PROJECTS_PERFORMANCE === '1';

export default defineConfig({
  testDir: './tests/projects',
  testMatch: performanceOnly ? '**/*.perf.ts' : '**/*.spec.ts',
  workers: 1,
  outputDir: performanceOnly
    ? './test-results/projects-performance'
    : './test-results/projects',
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
      name: 'API de projetos local',
      command: 'pnpm --filter @qa/api start',
      env: {
        NODE_ENV: 'test',
        API_HOST: '127.0.0.1',
        API_PORT: '43421',
        AUTH_ORIGIN: webOrigin,
      },
      url: apiOrigin + '/api/v1/health',
      reuseExistingServer: false,
    },
    {
      name: 'Web de projetos local',
      command: 'pnpm --filter @qa/web start --port 43420',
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
