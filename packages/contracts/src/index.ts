import type { paths } from './openapi.generated';

export type { components, paths } from './openapi.generated';

export type HealthResponse =
  paths['/api/v1/health']['get']['responses'][200]['content']['application/json'];
