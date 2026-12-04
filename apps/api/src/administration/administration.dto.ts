import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export const roleCodes = ['ADM', 'LQA', 'QA', 'DEV', 'LD', 'VIS'] as const;
const reasonCodes = [
  'ACCESS_REVIEW',
  'ACCESS_RESTORED',
  'SECURITY_RESPONSE',
  'ROLE_CHANGE',
  'TEAM_REORGANIZATION',
] as const;
const effects = ['ALLOW', 'DENY', 'NONE'] as const;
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

const roleSet = z
  .array(z.enum(roleCodes))
  .max(roleCodes.length)
  .refine((codes) => new Set(codes).size === codes.length);

export class ReplaceUserRolesInput extends ReasonInput {
  static override readonly schema = z.strictObject({
    reason: z.enum(reasonCodes),
    roleCodes: roleSet,
    expectedRoleCodes: roleSet,
  });

  @ApiProperty({ enum: roleCodes, isArray: true })
  roleCodes!: Array<(typeof roleCodes)[number]>;

  @ApiProperty({ enum: roleCodes, isArray: true })
  expectedRoleCodes!: Array<(typeof roleCodes)[number]>;
}

export class UpdateUserPermissionInput extends ReasonInput {
  static override readonly schema = z.strictObject({
    reason: z.enum(reasonCodes),
    effect: z.enum(effects),
    expectedEffect: z.enum(effects),
  });

  @ApiProperty({ enum: effects })
  effect!: (typeof effects)[number];

  @ApiProperty({ enum: effects })
  expectedEffect!: (typeof effects)[number];
}

export class UserSummaryResponse {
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

export class RoleResponse {
  @ApiProperty({ enum: roleCodes })
  code!: (typeof roleCodes)[number];

  @ApiProperty({ type: String })
  label!: string;

  @ApiProperty({ type: [String] })
  permissionCodes!: string[];
}

export class PermissionResponse {
  @ApiProperty({ type: String })
  code!: string;

  @ApiProperty({ type: String })
  resource!: string;

  @ApiProperty({ type: String })
  operation!: string;

  @ApiProperty({ enum: ['GLOBAL'] })
  scope!: 'GLOBAL';

  @ApiProperty({ type: Boolean })
  individuallyGrantable!: boolean;
}

export class UserRolesResponse {
  @ApiProperty({ enum: roleCodes, isArray: true })
  roleCodes!: Array<(typeof roleCodes)[number]>;
}

export class UserPermissionResponse {
  @ApiProperty({ type: String })
  permissionCode!: string;

  @ApiProperty({ enum: ['ALLOW', 'DENY'] })
  effect!: 'ALLOW' | 'DENY';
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

export class RolesResponse {
  @ApiProperty({ type: [RoleResponse] })
  items!: RoleResponse[];
}

export class PermissionsResponse {
  @ApiProperty({ type: [PermissionResponse] })
  items!: PermissionResponse[];
}

export class UserPermissionsResponse {
  @ApiProperty({ type: [UserPermissionResponse] })
  items!: UserPermissionResponse[];
}
