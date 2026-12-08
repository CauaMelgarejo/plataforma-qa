import { UnprocessableEntityException } from '@nestjs/common';
import { z } from 'zod';
import { priorities } from '../requirements/requirements.dto';

export const formats = ['TRADITIONAL', 'BDD'] as const;
export const states = ['DRAFT', 'APPROVED', 'ARCHIVED'] as const;
export const keywords = ['GIVEN', 'WHEN', 'THEN', 'AND', 'BUT'] as const;
const uuid = z.uuid();
const revision = z
  .string()
  .regex(/^[1-9]\d{0,9}$/)
  .refine((n) => Number(n) <= 2_147_483_647);
const stepText = z.string().trim().max(4_000);
const optionalText = z.string().trim().max(8_000).nullable().optional();
const step = z.strictObject({
  id: uuid.optional(),
  action: stepText.optional(),
  expected: stepText.optional(),
  keyword: z.enum(keywords).optional(),
  text: stepText.optional(),
});
const fields = {
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().min(1).max(12_000),
  format: z.enum(formats),
  classificationCode: z.string().regex(/^[A-Z][A-Z0-9_-]{0,39}$/),
  priority: z.enum(priorities),
  complexity: z.number().int().min(1).max(32_767),
  moduleId: uuid.nullable().optional(),
  responsibleId: uuid.nullable().optional(),
  preconditions: optionalText,
  testData: optionalText,
  steps: z.array(step).max(100),
};

export const createCase = z.strictObject({
  ...fields,
  priority: fields.priority.default('MEDIUM'),
  complexity: fields.complexity.default(1),
  steps: fields.steps.default([]),
});
export const updateCase = z.strictObject(fields).partial().extend({
  expectedRevision: revision,
  confirmedFormatChange: z.boolean().optional(),
  approve: z.boolean().optional(),
});
export const caseRevision = z.strictObject({ expectedRevision: revision });
export const caseLink = caseRevision.extend({ linked: z.boolean() });
export const classificationSetting = z.strictObject({
  label: z.string().trim().min(1).max(120),
  active: z.boolean(),
});
export const complexitySetting = z.strictObject({ active: z.boolean() });
export const classificationCode = fields.classificationCode;
export const complexityValue = z
  .string()
  .regex(/^[1-9]\d{0,4}$/)
  .transform(Number)
  .pipe(fields.complexity);
export const caseId = uuid.transform((id) => id.toLowerCase());
export const pageQuery = z.strictObject({
  cursor: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,256}$/)
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export const caseSearch = pageQuery.extend({
  s: z.string().trim().max(180).optional(),
});
export const caseList = caseSearch.extend({
  state: z.enum(states).optional(),
  format: z.enum(formats).optional(),
  priority: z.enum(priorities).optional(),
  moduleId: uuid.optional(),
});
export const linkList = pageQuery.extend({
  linkState: z.enum(['ALL', 'ACTIVE', 'ENDED']).default('ACTIVE'),
});

export const caseSummary = z.strictObject({
  id: uuid,
  code: z.string(),
  projectId: uuid,
  moduleId: uuid.nullable(),
  title: z.string(),
  description: z.string(),
  format: z.enum(formats),
  classificationCode: fields.classificationCode,
  classificationLabel: z.string(),
  priority: z.enum(priorities),
  complexity: fields.complexity,
  preconditions: z.string().nullable(),
  responsibleId: uuid.nullable(),
  testData: z.string().nullable(),
  state: z.enum(states),
  revision,
  createdById: uuid,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const caseDetail = caseSummary.extend({
  steps: z.array(
    z.strictObject({
      id: uuid,
      position: z.number().int(),
      action: z.string().nullable(),
      expected: z.string().nullable(),
      keyword: z.enum(keywords).nullable(),
      text: z.string().nullable(),
    }),
  ),
});
export function casePage<T extends z.ZodType>(item: T) {
  return z.strictObject({
    items: z.array(item),
    nextCursor: z.string().nullable(),
  });
}
const linkInfo = z.strictObject({
  id: uuid,
  code: z.string(),
  title: z.string(),
  linkedAt: z.iso.datetime(),
  unlinkedAt: z.iso.datetime().nullable(),
});
export const linkedRequirements = casePage(
  linkInfo.extend({ requirementId: uuid }),
);
export const linkedCases = casePage(
  linkInfo.extend({
    caseId: uuid,
    state: z.enum(states),
  }),
);
export const caseHistory = casePage(
  z.strictObject({
    id: uuid,
    revision,
    event: z.string(),
    actorId: uuid,
    occurredAt: z.iso.datetime(),
    changes: z.record(z.string(), z.unknown()),
  }),
);
export const caseSettings = z.strictObject({
  classifications: z.array(
    classificationSetting.extend({ code: classificationCode }),
  ),
  complexities: z.array(complexitySetting.extend({ value: fields.complexity })),
});
export const responsibleOptions = casePage(
  z.strictObject({ id: uuid, label: z.string() }),
);

export function caseInput<T extends z.ZodType>(
  schema: T,
  value: unknown,
): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw new UnprocessableEntityException();
  return result.data;
}

export type CreateCase = z.output<typeof createCase>;
export type UpdateCase = z.output<typeof updateCase>;
export type CaseList = z.output<typeof caseList>;
export type LinkList = z.output<typeof linkList>;
export type CaseSearch = z.output<typeof caseSearch>;
export type CasePageQuery = z.output<typeof pageQuery>;
export type StepInput = z.output<typeof step>;
