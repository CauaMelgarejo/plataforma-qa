import { Module } from '@nestjs/common';
import { AccountSecurity } from './account-security';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { IdentityDelivery } from './identity-delivery';
import { IdentityRateLimit } from './identity-rate-limit';
import { IdentityTokens } from './identity-tokens';
import { SessionSecurity } from './session-security';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    AccountSecurity,
    IdentityDelivery,
    IdentityRateLimit,
    IdentityTokens,
    SessionSecurity,
  ],
  exports: [AuthService, AccountSecurity],
})
export class AuthModule {}
