import { describe, expect, it } from 'vitest';
import { loadApiConfig } from './environment';

describe('configuração da API', () => {
  it('usa padrões locais e conserva OpenAPI e CORS desabilitados', () => {
    expect(loadApiConfig({})).toEqual({
      host: '127.0.0.1',
      port: 3001,
      corsOrigins: [],
      openApiEnabled: false,
      production: false,
    });
  });

  it('carrega porta, host, origens exatas e Swagger do ambiente local', () => {
    const config = loadApiConfig({
      NODE_ENV: 'test',
      API_HOST: '::1',
      API_PORT: '4401',
      API_CORS_ORIGINS:
        'http://localhost:4400, https://qa.test, http://localhost:4400',
      API_OPENAPI_ENABLED: 'true',
      DATABASE_URL: 'postgresql://localhost:5432/qa_test',
    });

    expect(config).toEqual({
      host: '::1',
      port: 4401,
      corsOrigins: ['http://localhost:4400', 'https://qa.test'],
      openApiEnabled: true,
      production: false,
    });
  });

  it('desabilita Swagger em produção mesmo sob opt-in', () => {
    expect(
      loadApiConfig({ NODE_ENV: 'production', API_OPENAPI_ENABLED: 'true' }),
    ).toMatchObject({
      production: true,
      openApiEnabled: false,
    });
  });

  it('desabilita Swagger quando a API escuta fora do loopback', () => {
    expect(
      loadApiConfig({ API_HOST: '0.0.0.0', API_OPENAPI_ENABLED: 'true' })
        .openApiEnabled,
    ).toBe(false);
  });

  it.each([
    ['NODE_ENV', 'invalid'],
    ['API_HOST', 'http://localhost'],
    ['API_PORT', '0'],
    ['API_PORT', '70000'],
    ['API_PORT', '3001.5'],
    ['API_OPENAPI_ENABLED', 'yes'],
    ['API_CORS_ORIGINS', '*'],
    ['API_CORS_ORIGINS', 'https://qa.test/path'],
    ['API_CORS_ORIGINS', 'https://user@qa.test'],
    ['API_CORS_ORIGINS', 'https://qa.test/?key=value'],
    ['API_CORS_ORIGINS', 'https://qa.test,'],
    ['DATABASE_URL', 'mysql://localhost/qa_test'],
    ['DATABASE_URL', 'postgresql://localhost'],
  ])('rejeita %s com valor inválido', (field, value) => {
    expect(() => loadApiConfig({ [field]: value })).toThrow(field);
  });

  it('protege o valor bruto de DATABASE_URL na mensagem de validação', () => {
    expect(() =>
      loadApiConfig({
        DATABASE_URL: 'https://user:segredo-de-teste@database.test/qa',
      }),
    ).toThrow('Configuração inválida da API (DATABASE_URL).');
  });
});
