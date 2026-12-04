import { Module } from '@nestjs/common';
import { AdministrationModule } from './administration/administration.module';
import { AuthModule } from './auth/auth.module';
import { IdentityDatabaseModule } from './database/identity-database';
import { HealthController } from './health.controller';
import { ProjectsModule } from './projects/projects.module';

@Module({ controllers: [HealthController] })
class HealthModule {}

@Module({
  imports: [
    HealthModule,
    IdentityDatabaseModule,
    AuthModule,
    AdministrationModule,
    ProjectsModule,
  ],
})
export class AppModule {}
