import { UnprocessableEntityException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
const states = ['ACTIVE', 'ARCHIVED'] as const;
const coverageStates = ['AVAILABLE', 'NOT_AVAILABLE'] as const;
const uuid = z.uuid().transform((value) => value.toLowerCase());
const title = z.string().trim().min(1).max(180);
const description = z.string().trim().min(1).max(12_000);
const itemDescription = z.string().trim().min(1).max(4_000);
const revision = z
  .string()
  .regex(/^[1-9]\d{0,9}$/)
  .refine((value) => Number(value) <= 2_147_483_647);
const page = {
  limit: z
    .string()
    .regex(/^\d{1,3}$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(100))
    .default(25),
  cursor: z
    .string()
    .min(1)
    .max(256)
    .regex(/^[A-Za-z0-9_-]+$/)
    .optional(),
};
const state = z.enum(states).default('ACTIVE');

export function requirementUuid(value: string): string {
  const result = uuid.safeParse(value);
  if (!result.success) throw new UnprocessableEntityException();
  return result.data;
}

export class RequirementPageQuery {
  @ApiPropertyOptional({ type: Number, minimum: 1, maximum: 100, default: 25 })
  limit!: number;

  @ApiPropertyOptional()
  cursor?: string;
}

export class RequirementListQuery extends RequirementPageQuery {
  static readonly schema = z
    .strictObject({
      ...page,
      state,
      s: z.string().trim().max(120).optional(),
      priority: z.enum(priorities).optional(),
      moduleId: uuid.optional(),
      module: z.literal('NONE').optional(),
    })
    .refine((value) => !value.moduleId || !value.module);

  @ApiProperty({ enum: states, default: 'ACTIVE', required: false })
  state!: (typeof states)[number];

  @ApiPropertyOptional()
  s?: string;

  @ApiPropertyOptional({ enum: priorities })
  priority?: (typeof priorities)[number];

  @ApiPropertyOptional({ format: 'uuid' })
  moduleId?: string;

  @ApiPropertyOptional({ enum: ['NONE'] })
  module?: 'NONE';
}

export class RequirementItemsQuery extends RequirementPageQuery {
  static readonly schema = z.strictObject({ ...page, state });

  @ApiProperty({ enum: states, default: 'ACTIVE', required: false })
  state!: (typeof states)[number];
}

export class RequirementHistoryQuery extends RequirementPageQuery {
  static readonly schema = z.strictObject({
    ...page,
    kind: z
      .string()
      .regex(/^[a-z][a-z.]{0,39}$/)
      .optional(),
  });

  @ApiPropertyOptional()
  kind?: string;
}

export class CreateRequirementInput {
  static readonly schema = z.strictObject({
    title,
    description,
    moduleId: uuid.optional(),
    priority: z.enum(priorities).default('MEDIUM'),
  });

  @ApiProperty({ maxLength: 180 })
  title!: string;

  @ApiProperty({ maxLength: 12_000 })
  description!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  moduleId?: string;

  @ApiProperty({ enum: priorities, default: 'MEDIUM', required: false })
  priority!: (typeof priorities)[number];
}

export class RequirementRevisionInput {
  static readonly schema = z.strictObject({ expectedRevision: revision });

  @ApiProperty({ type: String, pattern: '^[1-9][0-9]*$' })
  expectedRevision!: string;
}

export class UpdateRequirementInput extends RequirementRevisionInput {
  static override readonly schema = z
    .strictObject({
      title: title.optional(),
      description: description.optional(),
      priority: z.enum(priorities).optional(),
      moduleId: uuid.nullable().optional(),
      expectedRevision: revision,
    })
    .refine(
      (value) =>
        value.title !== undefined ||
        value.description !== undefined ||
        value.moduleId !== undefined ||
        value.priority !== undefined,
    );

  @ApiPropertyOptional({ maxLength: 180 })
  title?: string;

  @ApiPropertyOptional({ maxLength: 12_000 })
  description?: string;

  @ApiPropertyOptional({ enum: priorities })
  priority?: (typeof priorities)[number];

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  moduleId?: string | null;
}

export class ItemRevisionInput {
  static readonly schema = z.strictObject({
    expectedRequirementRevision: revision,
  });

  @ApiProperty({ type: String, pattern: '^[1-9][0-9]*$' })
  expectedRequirementRevision!: string;
}

export class CreateRequirementItemInput extends ItemRevisionInput {
  static override readonly schema = z.strictObject({
    title: title.optional(),
    description: itemDescription,
    expectedRequirementRevision: revision,
  });

  @ApiPropertyOptional({ maxLength: 180 })
  title?: string;

  @ApiProperty({ maxLength: 4_000 })
  description!: string;
}

export class UpdateRequirementItemInput extends ItemRevisionInput {
  static override readonly schema = z
    .strictObject({
      title: title.nullable().optional(),
      description: itemDescription.optional(),
      expectedRequirementRevision: revision,
    })
    .refine(
      (value) => value.title !== undefined || value.description !== undefined,
    );

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 180 })
  title?: string | null;

  @ApiPropertyOptional({ maxLength: 4_000 })
  description?: string;
}

export class ReorderRequirementItemInput extends ItemRevisionInput {
  static override readonly schema = z.strictObject({
    itemId: uuid,
    beforeId: uuid.nullable(),
    expectedRequirementRevision: revision,
  });

  @ApiProperty({ format: 'uuid' })
  itemId!: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  beforeId!: string | null;
}

export class RequirementResponse {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  projectId!: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  moduleId!: string | null;

  @ApiProperty()
  code!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ enum: priorities })
  priority!: (typeof priorities)[number];

  @ApiProperty({ enum: states })
  state!: (typeof states)[number];

  @ApiProperty()
  revision!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}

export class RequirementItemResponse {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  requirementId!: string;

  @ApiProperty({ type: Number })
  itemNumber!: number;

  @ApiProperty({ type: String, nullable: true })
  title!: string | null;

  @ApiProperty()
  description!: string;

  @ApiProperty({ type: Number })
  position!: number;

  @ApiProperty({ enum: states })
  state!: (typeof states)[number];

  @ApiProperty()
  requirementRevision!: string;
}

export class RequirementOrderResponse {
  @ApiProperty()
  requirementRevision!: string;

  @ApiProperty({ type: Number })
  position!: number;
}

export class RequirementChangeResponse {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  revision!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  occurredAt!: Date;

  @ApiProperty({ format: 'uuid' })
  actorId!: string;

  @ApiProperty()
  kind!: string;

  @ApiProperty({ type: 'object', additionalProperties: true })
  previousValues!: unknown;

  @ApiPropertyOptional({ format: 'uuid' })
  itemId?: string;
}

export class RequirementCoverageResponse {
  @ApiProperty({ enum: coverageStates })
  status!: (typeof coverageStates)[number];

  @ApiProperty({ type: Number, nullable: true, minimum: 0, maximum: 100 })
  value!: number | null;
}

export class RequirementTraceRow {
  @ApiProperty({ format: 'uuid' })
  requirementId!: string;

  @ApiProperty()
  code!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  moduleId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  moduleName!: string | null;

  @ApiProperty({ enum: priorities })
  priority!: (typeof priorities)[number];

  @ApiProperty({ enum: states })
  state!: (typeof states)[number];

  @ApiProperty({ type: RequirementCoverageResponse })
  coverage!: RequirementCoverageResponse;
}

export class RequirementPageResponse {
  @ApiProperty({ type: [RequirementResponse] })
  items!: RequirementResponse[];

  @ApiProperty({ type: String, nullable: true })
  nextCursor!: string | null;
}

export class RequirementItemsPageResponse {
  @ApiProperty({ type: [RequirementItemResponse] })
  items!: RequirementItemResponse[];

  @ApiProperty({ type: String, nullable: true })
  nextCursor!: string | null;
}

export class RequirementHistoryPageResponse {
  @ApiProperty({ type: [RequirementChangeResponse] })
  items!: RequirementChangeResponse[];

  @ApiProperty({ type: String, nullable: true })
  nextCursor!: string | null;
}

export class RequirementMatrixResponse {
  @ApiProperty({ type: [RequirementTraceRow] })
  items!: RequirementTraceRow[];

  @ApiProperty({ type: String, nullable: true })
  nextCursor!: string | null;

  @ApiProperty({ type: Number, minimum: 0 })
  activeRequirementCount!: number;

  @ApiProperty({ type: Number, minimum: 0 })
  coveredRequirementCount!: number;

  @ApiProperty({ type: RequirementCoverageResponse })
  requirementCoverage!: RequirementCoverageResponse;

  @ApiProperty({ type: RequirementCoverageResponse })
  validatedCoverage!: RequirementCoverageResponse;
}
