import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/client.js';

export function createPostgresClient(connectionString: string): PrismaClient {
  const adapter = new PrismaPg({
    connectionString,
    connectionTimeoutMillis: 3_000,
    statement_timeout: 3_000,
    options: '-c timezone=UTC',
    max: 2,
  });

  return new PrismaClient({ adapter });
}
