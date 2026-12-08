import {
  applyDecorators,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  ApiBody,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiSecurity,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';
import { ApiErrorResponse } from '../api-exception.filter.js';
import {
  caseDetail,
  caseId,
  caseSearch,
  classificationCode,
  complexityValue,
  createCase,
  states,
} from '../cases/case-contract.js';
import { priorities } from '../requirements/requirements.dto.js';
import { TestPlansService } from './test-plans.service.js';

const planStates = z.enum(['DRAFT', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED']);
const name = z.string().trim().min(1).max(120);
const revision = z.strictObject({
  expectedRevision: z
    .string()
    .regex(/^[1-9]\d{0,9}$/)
    .refine((value) => Number(value) <= 2_147_483_647),
});
const planInput = z.strictObject({
  name,
  description: z.string().trim().max(4000).nullable().optional(),
});
const planEdit = revision.extend(planInput.shape);
const stateChange = revision.extend({
  state: planStates,
  reason: z.string().trim().min(1).max(1024).optional(),
});
const suiteInput = revision.extend({
  name,
  parentId: caseId.nullable().optional(),
});
const suiteEdit = revision.extend({ name });
const suiteMove = revision.extend({
  parentId: caseId.nullable(),
  position: z.number().int().min(0).max(2_147_483_647),
});
const suiteLinks = revision.extend({
  reason: z.string().trim().min(1).max(1024).optional(),
  caseIds: z
    .array(caseId)
    .min(1)
    .max(100)
    .refine((ids) => new Set(ids).size === ids.length),
  linked: z.boolean(),
});
const suiteCase = revision.extend({
  requestId: caseId,
  approve: z.boolean().default(false),
  requirementIds: z
    .array(caseId)
    .max(100)
    .refine((ids) => new Set(ids).size === ids.length)
    .default([]),
  scenario: createCase,
});
const suiteArchive = revision.extend({
  reason: z.string().trim().min(1).max(1024).optional(),
});
const libraryQuery = caseSearch.extend({
  moduleId: caseId.optional(),
  classification: classificationCode.optional(),
  priority: z.enum(priorities).optional(),
  complexity: complexityValue.optional(),
  state: z.enum(states).optional(),
});
const uuid = z.uuid();
const suiteView = z.strictObject({
  id: uuid,
  parentId: uuid.nullable(),
  name: z.string(),
  position: z.int(),
  archived: z.boolean(),
  plannedCount: z.int(),
});
const planView = z.strictObject({
  id: uuid,
  name: z.string(),
  description: z.string().nullable(),
  state: planStates,
  revision: z.string(),
  cycleId: uuid,
  suiteCount: z.int(),
  plannedCount: z.int(),
  associationCount: z.int(),
});
const caseView = z.strictObject({
  id: uuid,
  code: z.string(),
  title: z.string(),
  state: z.enum(states),
  requirementCount: z.int(),
  moduleId: uuid.nullable(),
  classificationCode,
  classificationLabel: z.string(),
  complexity: z.int(),
  priority: z.enum(priorities),
});
const historyView = z.strictObject({
  id: uuid,
  action: z.string(),
  occurredAt: z.iso.datetime(),
  actor: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()),
});

function page(item: z.ZodType) {
  return z.strictObject({
    items: z.array(item),
    nextCursor: z.string().nullable(),
  });
}

type Schema = Extract<
  Parameters<typeof ApiBody>[0],
  { schema: unknown }
>['schema'];
function schemaOf(schema: z.ZodType, io: 'input' | 'output' = 'output') {
  return z.toJSONSchema(schema, { target: 'openapi-3.0', io }) as Schema;
}

function route(
  operationId: string,
  options: {
    params?: string[];
    query?: z.ZodObject;
    body?: z.ZodType;
    response?: z.ZodType;
    status?: number;
  } = {},
) {
  const { params = [], query, body, response, status = 200 } = options;
  return applyDecorators(
    ApiOperation({ operationId }),
    ...params.map((name) =>
      ApiParam({ name, schema: { type: 'string', format: 'uuid' } }),
    ),
    ...Object.entries(query?.shape ?? {}).map(([name, shape]) =>
      ApiQuery({ name, required: false, schema: schemaOf(shape, 'input') }),
    ),
    ...(body
      ? [
          ApiBody({ schema: schemaOf(body, 'input') }),
          ApiSecurity({ qa_session: [], qa_csrf: [] }),
          ApiHeader({ name: 'X-CSRF-Token', required: true }),
          ApiConflictResponse({ type: ApiErrorResponse }),
        ]
      : [ApiCookieAuth('qa_session')]),
    ApiResponse(response ? { status, schema: schemaOf(response) } : { status }),
  );
}

function read<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new UnprocessableEntityException();
  return result.data;
}

@Controller({ path: 'projects/:projectId/test-plans', version: '1' })
@ApiTags('Test plans')
@ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
@ApiUnauthorizedResponse({ type: ApiErrorResponse })
@ApiForbiddenResponse({ type: ApiErrorResponse })
@ApiNotFoundResponse({ type: ApiErrorResponse })
@ApiUnprocessableEntityResponse({ type: ApiErrorResponse })
export class TestPlansController {
  constructor(private readonly plans: TestPlansService) {}

  @Get()
  @route('listTestPlans', {
    query: caseSearch,
    response: page(planView).extend({ totalCount: z.int() }),
  })
  list(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Query() query: unknown,
  ) {
    return this.plans.list(
      request,
      read(caseId, projectId),
      read(caseSearch, query),
    );
  }

  @Get('library')
  @route('listTestPlanningLibrary', {
    query: libraryQuery,
    response: page(caseView),
  })
  library(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Query() query: unknown,
  ) {
    return this.plans.library(
      request,
      read(caseId, projectId),
      read(libraryQuery, query),
    );
  }

  @Get(':planId')
  @route('getTestPlan', {
    params: ['planId'],
    response: planView.extend({ suites: z.array(suiteView) }),
  })
  detail(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
  ) {
    return this.plans.detail(
      request,
      read(caseId, projectId),
      read(caseId, planId),
    );
  }

  @Post()
  @route('createTestPlan', { body: planInput, response: planView, status: 201 })
  create(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Body() body: unknown,
  ) {
    return this.plans.create(
      request,
      read(caseId, projectId),
      read(planInput, body),
    );
  }

  @Patch(':planId')
  @HttpCode(204)
  @route('updateTestPlan', { params: ['planId'], body: planEdit, status: 204 })
  edit(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Body() body: unknown,
  ) {
    return this.plans.edit(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(planEdit, body),
    );
  }

  @Post(':planId/state')
  @HttpCode(204)
  @route('transitionTestPlan', {
    params: ['planId'],
    body: stateChange,
    status: 204,
  })
  transition(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Body() body: unknown,
  ) {
    return this.plans.transition(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(stateChange, body),
    );
  }

  @Post(':planId/suites')
  @HttpCode(204)
  @route('createTestSuite', {
    params: ['planId'],
    body: suiteInput,
    status: 204,
  })
  createSuite(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Body() body: unknown,
  ) {
    return this.plans.createSuite(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(suiteInput, body),
    );
  }

  @Patch(':planId/suites/:suiteId')
  @HttpCode(204)
  @route('updateTestSuite', {
    params: ['planId', 'suiteId'],
    body: suiteEdit,
    status: 204,
  })
  editSuite(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Param('suiteId') suiteId: string,
    @Body() body: unknown,
  ) {
    return this.plans.editSuite(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(caseId, suiteId),
      read(suiteEdit, body),
    );
  }

  @Post(':planId/suites/:suiteId/move')
  @HttpCode(204)
  @route('moveTestSuite', {
    params: ['planId', 'suiteId'],
    body: suiteMove,
    status: 204,
  })
  moveSuite(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Param('suiteId') suiteId: string,
    @Body() body: unknown,
  ) {
    return this.plans.moveSuite(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(caseId, suiteId),
      read(suiteMove, body),
    );
  }

  @Post(':planId/suites/:suiteId/archive')
  @HttpCode(204)
  @route('archiveTestSuite', {
    params: ['planId', 'suiteId'],
    body: suiteArchive,
    status: 204,
  })
  archiveSuite(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Param('suiteId') suiteId: string,
    @Body() body: unknown,
  ) {
    return this.plans.archiveSuite(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(caseId, suiteId),
      read(suiteArchive, body),
    );
  }

  @Get(':planId/cases')
  @route('listTestPlanCases', {
    params: ['planId'],
    query: libraryQuery,
    response: page(caseView),
  })
  plannedCases(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Query() query: unknown,
  ) {
    return this.plans.cases(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(libraryQuery, query),
    );
  }

  @Get(':planId/suites/:suiteId/cases')
  @route('listTestSuiteCases', {
    params: ['planId', 'suiteId'],
    query: libraryQuery,
    response: page(caseView),
  })
  cases(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Param('suiteId') suiteId: string,
    @Query() query: unknown,
  ) {
    return this.plans.cases(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(libraryQuery, query),
      read(caseId, suiteId),
    );
  }

  @Post(':planId/suites/:suiteId/cases')
  @route('createTestSuiteCase', {
    params: ['planId', 'suiteId'],
    body: suiteCase,
    response: caseDetail,
    status: 201,
  })
  createCase(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Param('suiteId') suiteId: string,
    @Body() body: unknown,
  ) {
    return this.plans.createSuiteCase(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(caseId, suiteId),
      read(suiteCase, body),
    );
  }

  @Put(':planId/suites/:suiteId/cases')
  @HttpCode(204)
  @route('setTestSuiteCases', {
    params: ['planId', 'suiteId'],
    body: suiteLinks,
    status: 204,
  })
  setCases(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Param('suiteId') suiteId: string,
    @Body() body: unknown,
  ) {
    return this.plans.setCases(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(caseId, suiteId),
      read(suiteLinks, body),
    );
  }

  @Get(':planId/history')
  @route('listTestPlanHistory', {
    params: ['planId'],
    query: caseSearch,
    response: page(historyView),
  })
  history(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('planId') planId: string,
    @Query() query: unknown,
  ) {
    return this.plans.history(
      request,
      read(caseId, projectId),
      read(caseId, planId),
      read(caseSearch, query),
    );
  }
}
