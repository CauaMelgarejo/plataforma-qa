import { ConsoleLogger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { createApiApp } from './create-api-app';
import { loadApiConfig } from './environment';

describe('API HTTP real', () => {
  let app: NestExpressApplication;
  let url: string;

  beforeAll(async () => {
    app = await createApiApp(loadApiConfig({ NODE_ENV: 'test' }));
    app.use('/__test/falha', () => {
      throw new Error('Detalhe privado de teste em banco.interno.test');
    });
    await app.listen(0, '127.0.0.1');
    url = await app.getUrl();
  });

  afterAll(async () => {
    await app?.close();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('serve o endpoint de saúde da versão 1 com cabeçalhos defensivos', async () => {
    const response = await fetch(`${url}/api/v1/health`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('x-powered-by')).toBeNull();
    expect(response.headers.get('strict-transport-security')).toBeNull();
    expect(await response.json()).toEqual({ status: 'ok' });
  });

  it('responde 404 padronizado para prefixo sem versão, rota desconhecida e versão não publicada', async () => {
    for (const path of [
      '/api/health',
      '/api/v1/rota-inexistente',
      '/api/v2/health',
    ]) {
      const response = await fetch(`${url}${path}`);
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        code: 'NOT_FOUND',
        message: 'Recurso não encontrado.',
      });
    }
  });

  it('preserva a rejeição 415 do adaptador para charset não suportado', async () => {
    const clientLog = vi.spyOn(ConsoleLogger.prototype, 'log');
    const serverLog = vi.spyOn(ConsoleLogger.prototype, 'error');
    const response = await fetch(`${url}/api/v1/health`, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=iso-8859-1' },
      body: '{}',
    });

    expect(response.status).toBe(415);
    expect(await response.json()).toEqual({
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Tipo de mídia ou charset não suportado.',
    });
    expect(clientLog).toHaveBeenCalledExactlyOnceWith({
      method: 'POST',
      route: 'unmatched',
      status: 415,
      durationMs: expect.any(Number),
    });
    expect(serverLog).not.toHaveBeenCalled();
  });

  it.each([
    [400, '{', 'BAD_REQUEST', 'Requisição inválida.'],
    [
      413,
      JSON.stringify({ text: 'a'.repeat(101 * 1024) }),
      'PAYLOAD_TOO_LARGE',
      'O conteúdo excede o limite permitido.',
    ],
  ])(
    'preserva a rejeição HTTP %i do parser',
    async (status, input, code, message) => {
      const response = await fetch(`${url}/api/v1/health`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: input,
      });

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ code, message });
    },
  );

  it('registra uma falha inesperada como erro e mantém a resposta 500 sanitizada', async () => {
    const serverLog = vi.spyOn(ConsoleLogger.prototype, 'error');
    const response = await fetch(`${url}/__test/falha`);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Erro interno do servidor.',
    });
    expect(serverLog).toHaveBeenCalledExactlyOnceWith({
      method: 'GET',
      route: 'unmatched',
      status: 500,
      durationMs: expect.any(Number),
    });
  });

  it('mantém CORS e OpenAPI fechados por padrão', async () => {
    const health = await fetch(`${url}/api/v1/health`, {
      headers: { origin: 'http://localhost:3000' },
    });
    const openapi = await fetch(`${url}/api/openapi.json`);
    const docs = await fetch(`${url}/api/docs`);

    expect(health.headers.get('access-control-allow-origin')).toBeNull();
    expect(openapi.status).toBe(404);
    expect(docs.status).toBe(404);
    await Promise.all([health.text(), openapi.text(), docs.text()]);
  });
});

describe('OpenAPI e CORS sob configuração local explícita', () => {
  const allowedOrigin = 'http://localhost:3000';
  let app: NestExpressApplication;
  let url: string;

  beforeAll(async () => {
    app = await createApiApp(
      loadApiConfig({
        NODE_ENV: 'test',
        API_OPENAPI_ENABLED: 'true',
        API_CORS_ORIGINS: allowedOrigin,
      }),
    );
    await app.listen(0, '127.0.0.1');
    url = await app.getUrl();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('publica UI e contrato de saúde versão 1', async () => {
    const response = await fetch(`${url}/api/openapi.json`);
    const docs = await fetch(`${url}/api/docs`);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      paths: {
        '/api/v1/health': {
          get: { operationId: 'getHealth', responses: { 200: {} } },
        },
      },
      components: {
        schemas: {
          HealthResponse: { properties: { status: { enum: ['ok'] } } },
        },
      },
    });
    expect(docs.status).toBe(200);
    expect(await docs.text()).toContain('Swagger UI');
  });

  it('permite preflight somente para a origem configurada e sem credenciais', async () => {
    for (const origin of [allowedOrigin, 'http://127.0.0.1:3000']) {
      const response = await fetch(`${url}/api/v1/health`, {
        method: 'OPTIONS',
        headers: { origin, 'access-control-request-method': 'GET' },
      });

      expect(response.status).toBe(204);
      expect(response.headers.get('access-control-allow-origin')).toBe(
        origin === allowedOrigin ? allowedOrigin : null,
      );
      expect(
        response.headers.get('access-control-allow-credentials'),
      ).toBeNull();
    }
  });
});
