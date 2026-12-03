import js from '@eslint/js';
import nextPlugin from '@next/eslint-plugin-next';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    '**/.next/**',
    '**/dist/**',
    '**/coverage/**',
    '**/playwright-report/**',
    '**/test-results/**',
    '**/next-env.d.ts',
    'apps/api/src/database/generated/**',
    'packages/contracts/src/openapi.generated.ts',
  ]),
  {
    files: ['**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: { process: 'readonly', URL: 'readonly' } },
  },
  {
    files: ['apps/web/**/*.{js,jsx,ts,tsx}'],
    extends: [
      ...tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    plugins: { '@next/next': nextPlugin },
    rules: nextPlugin.configs['core-web-vitals'].rules,
    settings: { next: { rootDir: 'apps/web/' } },
  },
  {
    files: [
      'apps/api/**/*.{ts,mts}',
      'packages/**/*.ts',
      'tests/**/*.ts',
      '*.ts',
    ],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
  },
]);
