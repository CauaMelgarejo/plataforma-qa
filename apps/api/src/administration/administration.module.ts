import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import {
  TeamsAdministrationController,
  UsersAdministrationController,
} from './administration.controller';
import { AdministrationService } from './administration.service';

@Module({
  imports: [AuthModule],
  controllers: [UsersAdministrationController, TeamsAdministrationController],
  providers: [AdministrationService],
  exports: [AdministrationService],
})
export class AdministrationModule {}
