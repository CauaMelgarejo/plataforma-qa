import { isIP } from 'node:net';
import { z } from 'zod';

const hostnamePattern =
  /^(?=.{1,253}$)[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)*$/i;

function isHttpOrigin(value: string): boolean {
  const url = URL.parse(value);
  return Boolean(
    url && ['http:', 'https:'].includes(url.protocol) && url.origin === value,
  );
}

function isPostgresUrl(value: string): boolean {
  const url = URL.parse(value);
  return Boolean(
    url &&
    ['postgresql:', 'postgres:'].includes(url.protocol) &&
    url.hostname &&
    url.pathname.length > 1 &&
    !url.hash,
  );
}

function isLoopback(host: string): boolean {
  return (
    host.toLowerCase() === 'localhost' ||
    host === '::1' ||
    (isIP(host) === 4 && host.startsWith('127.'))
  );
}

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  API_HOST: z
    .string()
    .refine((host) => isIP(host) !== 0 || hostnamePattern.test(host))
    .default('127.0.0.1'),
  API_PORT: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535))
    .prefault('3001'),
  API_CORS_ORIGINS: z
    .string()
    .transform((value) =>
      value.trim() === '' ? [] : value.split(',').map((item) => item.trim()),
    )
    .pipe(z.array(z.string().refine(isHttpOrigin)))
    .prefault(''),
  API_OPENAPI_ENABLED: z.enum(['true', 'false']).default('false'),
  DATABASE_URL: z.string().refine(isPostgresUrl).optional(),
});

export interface ApiConfig {
  host: string;
  port: number;
  corsOrigins: readonly string[];
  openApiEnabled: boolean;
  production: boolean;
}

export class InvalidApiConfigurationError extends Error {}

export function loadApiConfig(environment: NodeJS.ProcessEnv): ApiConfig {
  const parsed = environmentSchema.safeParse(environment);

  if (!parsed.success) {
    const fields = [
      ...new Set(parsed.error.issues.map((issue) => String(issue.path[0]))),
    ];
    throw new InvalidApiConfigurationError(
      `Configuração inválida da API (${fields.join(', ')}).`,
    );
  }

  const values = parsed.data;
  const production = values.NODE_ENV === 'production';

  return {
    host: values.API_HOST,
    port: values.API_PORT,
    corsOrigins: [...new Set(values.API_CORS_ORIGINS)],
    openApiEnabled:
      !production &&
      isLoopback(values.API_HOST) &&
      values.API_OPENAPI_ENABLED === 'true',
    production,
  };
}
