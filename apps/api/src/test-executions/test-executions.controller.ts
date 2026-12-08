import {
  applyDecorators,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  ApiBody,
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiSecurity,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';
import { ApiErrorResponse } from '../api-exception.filter.js';
import {
  executionChange,
  executionDetail,
  executionSummary,
  executionWorkspace,
  historyQuery,
  startExecution,
  workspaceQuery,
} from './execution-contract.js';
import { TestExecutionsService } from './test-executions.service.js';

type Schema = Extract<
  Parameters<typeof ApiBody>[0],
  { schema: unknown }
>['schema'];
const uuid = z.uuid();
function schemaOf(schema: z.ZodType, io: 'input' | 'output' = 'output') {
  return z.toJSONSchema(schema, { target: 'openapi-3.0', io }) as Schema;
}

function operation(
  id: string,
  result: z.ZodType,
  options: {
    param?: string;
    query?: Record<string, z.ZodType>;
    body?: z.ZodType;
    status?: number;
  } = {},
) {
  const { param, query, body, status = 200 } = options;
  return applyDecorators(
    ApiOperation({ operationId: id }),
    ...(param
      ? [ApiParam({ name: param, schema: { type: 'string', format: 'uuid' } })]
      : []),
    ...Object.entries(query ?? {}).map(([name, shape]) =>
      ApiQuery({ name, required: false, schema: schemaOf(shape, 'input') }),
    ),
    ...(body
      ? [
          ApiBody({ schema: schemaOf(body, 'input') }),
          ApiSecurity({ qa_session: [], qa_csrf: [] }),
          ApiHeader({ name: 'X-CSRF-Token', required: true }),
          ApiResponse({ status: 409, type: ApiErrorResponse }),
        ]
      : [ApiCookieAuth('qa_session')]),
    ApiResponse({ status, schema: schemaOf(result) }),
  );
}

function input<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new UnprocessableEntityException();
  return parsed.data;
}

@Controller({ path: 'projects/:projectId/test-executions', version: '1' })
@ApiTags('Manual executions')
@ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
@ApiResponse({ status: 401, type: ApiErrorResponse })
@ApiResponse({ status: 403, type: ApiErrorResponse })
@ApiResponse({ status: 404, type: ApiErrorResponse })
@ApiResponse({ status: 422, type: ApiErrorResponse })
export class TestExecutionsController {
  constructor(private readonly executions: TestExecutionsService) {}

  @Get('workspace')
  @operation('getExecutionWorkspace', executionWorkspace, {
    query: workspaceQuery.shape,
  })
  workspace(
    @Req() request: Request,
    @Param('projectId') project: string,
    @Query() query: unknown,
  ) {
    return this.executions.workspace(
      request,
      input(uuid, project),
      input(workspaceQuery, query),
    );
  }

  @Get()
  @operation(
    'listExecutionAttempts',
    z.strictObject({
      items: z.array(executionSummary),
      nextCursor: z.string().nullable(),
    }),
    { query: historyQuery.shape },
  )
  list(
    @Req() request: Request,
    @Param('projectId') project: string,
    @Query() query: unknown,
  ) {
    return this.executions.list(
      request,
      input(uuid, project),
      input(historyQuery, query),
    );
  }

  @Get(':executionId')
  @operation('getExecutionAttempt', executionDetail, { param: 'executionId' })
  detail(
    @Req() request: Request,
    @Param('projectId') project: string,
    @Param('executionId') id: string,
  ) {
    return this.executions.detail(
      request,
      input(uuid, project),
      input(uuid, id),
    );
  }

  @Post()
  @operation('startExecutionAttempt', executionDetail, {
    body: startExecution,
    status: 201,
  })
  start(
    @Req() request: Request,
    @Param('projectId') project: string,
    @Body() body: unknown,
  ) {
    return this.executions.start(
      request,
      input(uuid, project),
      input(startExecution, body),
    );
  }

  @Patch(':executionId')
  @operation('updateExecutionAttempt', executionDetail, {
    body: executionChange,
    param: 'executionId',
  })
  change(
    @Req() request: Request,
    @Param('projectId') project: string,
    @Param('executionId') id: string,
    @Body() body: unknown,
  ) {
    return this.executions.change(
      request,
      input(uuid, project),
      input(uuid, id),
      input(executionChange, body),
    );
  }
}

@Controller({ path: 'test-executions', version: '1' })
@ApiTags('Manual executions')
export class ExecutionClockController {
  constructor(private readonly executions: TestExecutionsService) {}

  @Get('active')
  @operation(
    'getActiveExecutionClock',
    z
      .strictObject({
        id: uuid,
        projectId: uuid,
        planId: uuid.nullable(),
        suiteId: uuid.nullable(),
        elapsedMs: z.number(),
        serverNow: z.iso.datetime(),
        idleDeadline: z.iso.datetime().nullable(),
      })
      .nullable(),
  )
  active(@Req() request: Request) {
    return this.executions.active(request);
  }
}
