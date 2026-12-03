import 'dotenv/config';
import { describe, expect, it } from 'vitest';
import { createPostgresClient } from './postgres.js';

function readTestDatabase(): URL {
  const value = process.env.DATABASE_URL;
  if (!value) {
    throw new Error(
      'Defina DATABASE_URL para um PostgreSQL isolado de testes.',
    );
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('DATABASE_URL inválida.');
  }
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (
    !local ||
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !/^\/[a-z][a-z0-9_]*_test$/.test(url.pathname) ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Use um PostgreSQL em loopback com nome terminado em _test.',
    );
  }

  return url;
}

describe('Prisma e PostgreSQL', () => {
  it('executa uma consulta real em PostgreSQL e fecha a conexão', async () => {
    const client = createPostgresClient(readTestDatabase().toString());
    try {
      const result = await client.$queryRaw<
        Array<{ value: number }>
      >`SELECT 1 AS value`;
      expect(result).toEqual([{ value: 1 }]);
    } finally {
      await client.$disconnect();
    }
  });

  it('sinaliza falha ao conectar com credenciais inválidas', async () => {
    const url = readTestDatabase();
    url.username = 'qa_user_inexistente_a96a';
    url.password = 'valor-ilustrativo-invalido';
    const client = createPostgresClient(url.toString());
    try {
      await expect(client.$queryRaw`SELECT 1`).rejects.toThrow();
    } finally {
      await client.$disconnect();
    }
  });
});
