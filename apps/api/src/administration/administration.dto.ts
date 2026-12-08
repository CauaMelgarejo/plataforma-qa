import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

import { functionalRoles } from './authorization';
const reasonCodes = [
  'ACCESS_REVIEW',
  'ACCESS_RESTORED',
  'SECURITY_RESPONSE',
  'ROLE_CHANGE',
  'TEAM_REORGANIZATION',
] as const;
const name = z.string().trim().min(1).max(120);
const description = z.string().trim().max(500);
const pageFields = {
  cursor: z
    .string()
    .regex(/^[A-Za-z0-9_-]{48}$/)
    .optional(),
  limit: z
    .string()
    .regex(/^\d{1,3}$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(100))
    .default(25),
};
export const uuid = z.uuid();

export class PageQuery {
  static readonly schema = z.strictObject(pageFields);

  @ApiPropertyOptional({ type: String })
  cursor?: string;

  @ApiPropertyOptional({ type: Number, minimum: 1, maximum: 100, default: 25 })
  limit!: number;
}

export class UserQuery extends PageQuery {
  static override readonly schema = z.strictObject({
    ...pageFields,
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  });

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'] })
  status?: 'ACTIVE' | 'INACTIVE';
}

export class TeamQuery extends PageQuery {
  static override readonly schema = z.strictObject({
    ...pageFields,
    status: z.enum(['ACTIVE', 'ARCHIVED']).default('ACTIVE'),
  });

  @ApiPropertyOptional({ enum: ['ACTIVE', 'ARCHIVED'], default: 'ACTIVE' })
  status!: 'ACTIVE' | 'ARCHIVED';
}

export class UpdateUserInput {
  static readonly schema = z.strictObject({ displayName: name });

  @ApiProperty({ type: String, minLength: 1, maxLength: 120 })
  displayName!: string;
}

export class ReasonInput {
  static readonly schema = z.strictObject({ reason: z.enum(reasonCodes) });

  @ApiProperty({ enum: reasonCodes })
  reason!: (typeof reasonCodes)[number];
}

export class CreateTeamInput {
  static readonly schema = z.strictObject({
    name,
    description: description.optional(),
  });

  @ApiProperty({ type: String, minLength: 1, maxLength: 120 })
  name!: string;

  @ApiPropertyOptional({ type: String, maxLength: 500 })
  description?: string;
}

export class UpdateTeamInput {
  static readonly schema = z
    .strictObject({
      name: name.optional(),
      description: description.nullable().optional(),
    })
    .refine(
      (value) => value.name !== undefined || value.description !== undefined,
    );

  @ApiPropertyOptional({ type: String, minLength: 1, maxLength: 120 })
  name?: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  description?: string | null;
}

export class ReplaceUserProfileInput extends ReasonInput {
  static override readonly schema = z.strictObject({
    reason: z.enum(reasonCodes),
    role: z.enum(functionalRoles),
    expectedRole: z.enum(functionalRoles),
  });

  @ApiProperty({ enum: functionalRoles })
  role!: (typeof functionalRoles)[number];

  @ApiProperty({ enum: functionalRoles })
  expectedRole!: (typeof functionalRoles)[number];
}

export class UserAssociationResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String })
  name!: string;
}

export class UserSummaryResponse {
  @ApiProperty({ enum: functionalRoles })
  role!: (typeof functionalRoles)[number];

  @ApiProperty({ type: [UserAssociationResponse] })
  teams!: UserAssociationResponse[];

  @ApiProperty({ type: [UserAssociationResponse] })
  projects!: UserAssociationResponse[];

  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, format: 'email' })
  email!: string;

  @ApiProperty({ type: String })
  displayName!: string;

  @ApiProperty({ enum: ['ACTIVE', 'INACTIVE'] })
  status!: 'ACTIVE' | 'INACTIVE';

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  disabledAt!: Date | null;
}

export class TeamResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  archivedAt!: Date | null;
}

export class TeamMemberResponse {
  @ApiProperty({ type: String, format: 'uuid' })
  userId!: string;

  @ApiProperty({ type: String })
  displayName!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  addedAt!: Date;
}

export class UsersPageResponse {
  @ApiProperty({ type: [UserSummaryResponse] })
  items!: UserSummaryResponse[];

  @ApiProperty({ type: String, nullable: true })
  nextCursor!: string | null;
}

export class TeamsPageResponse {
  @ApiProperty({ type: [TeamResponse] })
  items!: TeamResponse[];

  @ApiProperty({ type: String, nullable: true })
  nextCursor!: string | null;
}

export class TeamMembersPageResponse {
  @ApiProperty({ type: [TeamMemberResponse] })
  items!: TeamMemberResponse[];

  @ApiProperty({ type: String, nullable: true })
  nextCursor!: string | null;
}
