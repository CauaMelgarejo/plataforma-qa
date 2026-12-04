import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import {
  PermissionsAdministrationController,
  RolesAdministrationController,
  TeamsAdministrationController,
  UsersAdministrationController,
} from './administration.controller';
import { AdministrationService } from './administration.service';

@Module({
  imports: [AuthModule],
  controllers: [
    UsersAdministrationController,
    TeamsAdministrationController,
    RolesAdministrationController,
    PermissionsAdministrationController,
  ],
  providers: [AdministrationService],
  exports: [AdministrationService],
})
export class AdministrationModule {}
