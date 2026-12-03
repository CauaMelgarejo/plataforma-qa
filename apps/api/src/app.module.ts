import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

@Module({ controllers: [HealthController] })
class HealthModule {}

@Module({ imports: [HealthModule] })
export class AppModule {}
