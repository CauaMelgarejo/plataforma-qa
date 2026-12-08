import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { functionalRoles } from '../administration/authorization';
import { emailSchema } from './account-security';
import { opaqueToken } from './auth-settings';

const password = z.string().min(1).max(512);
const token = z.string().refine(opaqueToken);
const displayName = z.string().trim().min(1).max(120);
const invitationStates = [
  'PENDING',
  'EXPIRED',
  'CONSUMED',
  'REVOKED',
  'SUPERSEDED',
] as const;

export class EmailInput {
  @ApiProperty({ format: 'email', maxLength: 254 }) email!: string;
  static schema = z.strictObject({ email: emailSchema });
}
export class IssueInvitationInput extends EmailInput {
  @ApiPropertyOptional({ enum: functionalRoles, default: 'VIS' })
  role?: (typeof functionalRoles)[number];
  static override schema = EmailInput.schema.extend({
    role: z.enum(functionalRoles).optional(),
  });
}
export class LoginInput extends EmailInput {
  @ApiProperty({ format: 'password', writeOnly: true }) password!: string;
  static schema = z.strictObject({ email: emailSchema, password });
}
export class TokenInput {
  @ApiProperty({ minLength: 43, maxLength: 43, writeOnly: true })
  token!: string;
  static schema = z.strictObject({ token });
}
export class AcceptInvitationInput extends TokenInput {
  @ApiProperty({ maxLength: 120 }) displayName!: string;
  @ApiProperty({ format: 'password', writeOnly: true }) password!: string;
  static schema = z.strictObject({ token, displayName, password });
}
export class ChangePasswordInput {
  @ApiProperty({ format: 'password', writeOnly: true })
  currentPassword!: string;
  @ApiProperty({ format: 'password', writeOnly: true }) newPassword!: string;
  static schema = z.strictObject({
    currentPassword: password,
    newPassword: password,
  });
}
export class CompleteRecoveryInput extends TokenInput {
  @ApiProperty({ format: 'password', writeOnly: true }) newPassword!: string;
  static schema = z.strictObject({ token, newPassword: password });
}
export class PageInput {
  @ApiPropertyOptional({ format: 'uuid' }) cursor?: string;
  @ApiPropertyOptional({ type: Number, minimum: 1, maximum: 100, default: 25 })
  limit!: number;
  static schema = z.strictObject({
    cursor: z.uuid().optional(),
    limit: z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(100))
      .optional()
      .transform((value) => value ?? 25),
  });
}
export class InvitationListInput extends PageInput {
  @ApiPropertyOptional({ enum: invitationStates })
  state?: (typeof invitationStates)[number];
  static schema = PageInput.schema.extend({
    state: z.enum(invitationStates).optional(),
  });
}
export class ResourceId {
  @ApiProperty({ format: 'uuid' }) id!: string;
  static schema = z.strictObject({ id: z.uuid() });
}
export class ChallengeResponse {
  @ApiProperty({ writeOnly: true }) csrfToken!: string;
}
export class NoticeResponse {
  @ApiProperty() message!: string;
}
export class SessionResponse {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ type: Date }) createdAt!: Date;
  @ApiProperty({ type: Date }) lastActivityAt!: Date;
  @ApiProperty({ type: Date }) absoluteExpiresAt!: Date;
  @ApiProperty({ type: Date }) idleExpiresAt!: Date;
  @ApiProperty() current!: boolean;
}
export class SessionPageResponse {
  @ApiProperty({ type: [SessionResponse] }) items!: SessionResponse[];
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) nextCursor!:
    string | null;
}
export class CurrentUserResponse {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'email' }) email!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty({ enum: functionalRoles, nullable: true })
  role!: (typeof functionalRoles)[number] | null;
  @ApiProperty({ type: [String] }) capabilities!: string[];
}
export class InvitationResponse {
  @ApiProperty({ enum: functionalRoles })
  role!: (typeof functionalRoles)[number];
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'email' }) email!: string;
  @ApiProperty({ enum: invitationStates }) state!: string;
  @ApiProperty({ enum: ['PREPARING', 'SENT', 'FAILED', 'UNKNOWN'] })
  deliveryStatus!: string;
  @ApiProperty({ type: Date }) createdAt!: Date;
  @ApiProperty({ type: Date }) expiresAt!: Date;
  @ApiProperty({ type: Date, nullable: true }) closedAt!: Date | null;
}
export class InvitationPageResponse {
  @ApiProperty({ type: [InvitationResponse] }) items!: InvitationResponse[];
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) nextCursor!:
    string | null;
}
