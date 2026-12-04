import {
  Global,
  Injectable,
  Module,
  type OnModuleDestroy,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/client.js';

@Injectable()
export class IdentityDatabase extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const adapter = new PrismaPg({
      connectionString:
        process.env.DATABASE_URL ??
        'postgresql://identity_unconfigured@127.0.0.1:1/identity_unconfigured',
      connectionTimeoutMillis: 3_000,
      statement_timeout: 8_000,
      options: '-c timezone=UTC',
      max: 10,
    });
    super({ adapter });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

@Global()
@Module({ providers: [IdentityDatabase], exports: [IdentityDatabase] })
export class IdentityDatabaseModule {}
