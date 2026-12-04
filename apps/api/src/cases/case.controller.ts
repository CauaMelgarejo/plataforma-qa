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
import { ApiErrorResponse } from '../api-exception.filter';
import * as contract from './case-contract';
import { CaseService } from './case.service';

type DocumentationSchema = Exclude<
  Extract<Parameters<typeof ApiBody>[0], { schema: unknown }>['schema'],
  { $ref: string }
>;

function schemaOf(schema: z.ZodType): DocumentationSchema {
  const data = z.toJSONSchema(schema, {
    target: 'openapi-3.0',
    unrepresentable: 'any',
    io: 'input',
  });
  delete data.$schema;
  return data as DocumentationSchema;
}

function CaseApi() {
  return applyDecorators(
    ApiTags('Test cases'),
    ApiUnauthorizedResponse({ type: ApiErrorResponse }),
    ApiForbiddenResponse({ type: ApiErrorResponse }),
    ApiNotFoundResponse({ type: ApiErrorResponse }),
    ApiUnprocessableEntityResponse({ type: ApiErrorResponse }),
  );
}

function endpoint(
  operationId: string,
  ids: string[],
  options: {
    query?: z.ZodObject;
    body?: z.ZodType;
    response?: z.ZodType;
    status?: number;
  },
) {
  const { body, query, response, status = 200 } = options;
  const path = ids.map((name) =>
    ApiParam({
      name,
      schema:
        name === 'code'
          ? schemaOf(contract.classificationCode)
          : name === 'value'
            ? { type: 'integer', minimum: 1, maximum: 32_767 }
            : { type: 'string', format: 'uuid' },
    }),
  );
  const q = query
    ? Object.entries(query.shape).map(([name, type]) =>
        ApiQuery({
          name,
          required: false,
          schema:
            name === 'limit'
              ? { type: 'integer', default: 25, minimum: 1, maximum: 100 }
              : schemaOf(type as z.ZodType),
        }),
      )
    : [];
  return applyDecorators(
    ApiOperation({ operationId }),
    ...path,
    ...q,
    ...(body
      ? [
          ApiBody({ schema: schemaOf(body) }),
          ApiSecurity({ qa_session: [], qa_csrf: [] }),
          ApiHeader({ name: 'X-CSRF-Token', required: true }),
          ApiConflictResponse({ type: ApiErrorResponse }),
        ]
      : [ApiCookieAuth('qa_session')]),
    ApiResponse({
      status,
      ...(response ? { schema: schemaOf(response) } : {}),
    }),
  );
}

const project = ['projectId'];
const scenario = [...project, 'caseId'];
const parse = contract.caseInput;
const id = (value: string) => parse(contract.caseId, value);

@Controller({ path: 'projects/:projectId/cases', version: '1' })
@CaseApi()
export class CaseController {
  constructor(private readonly service: CaseService) {}

  @Get()
  @endpoint('listTestCases', project, {
    query: contract.caseList,
    response: contract.casePage(contract.caseSummary),
  })
  list(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Query() query: unknown,
  ) {
    return this.service.list(
      request,
      id(projectId),
      parse(contract.caseList, query),
    );
  }

  @Post()
  @endpoint('createTestCase', project, {
    body: contract.createCase,
    response: contract.caseDetail,
    status: 201,
  })
  create(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Body() body: unknown,
  ) {
    return this.service.create(
      request,
      id(projectId),
      parse(contract.createCase, body),
    );
  }

  @Get('settings')
  @endpoint('getTestCaseSettings', project, { response: contract.caseSettings })
  settings(@Req() request: Request, @Param('projectId') projectId: string) {
    return this.service.settings(request, id(projectId));
  }

  @Put('settings/classifications/:code')
  @HttpCode(204)
  @endpoint('setTestCaseClassification', [...project, 'code'], {
    body: contract.classificationSetting,
    status: 204,
  })
  classification(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('code') code: string,
    @Body() body: unknown,
  ) {
    return this.service.classification(
      request,
      id(projectId),
      parse(contract.classificationCode, code),
      parse(contract.classificationSetting, body),
    );
  }

  @Put('settings/complexities/:value')
  @HttpCode(204)
  @endpoint('setTestCaseComplexity', [...project, 'value'], {
    body: contract.complexitySetting,
    status: 204,
  })
  complexity(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('value') value: string,
    @Body() body: unknown,
  ) {
    return this.service.complexity(
      request,
      id(projectId),
      parse(contract.complexityValue, value),
      parse(contract.complexitySetting, body).active,
    );
  }

  @Get('options/responsibles')
  @endpoint('listTestCaseResponsibles', project, {
    query: contract.caseSearch,
    response: contract.responsibleOptions,
  })
  responsibles(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Query() query: unknown,
  ) {
    return this.service.responsibleOptions(
      request,
      id(projectId),
      parse(contract.caseSearch, query),
    );
  }

  @Get(':caseId')
  @endpoint('getTestCase', scenario, { response: contract.caseDetail })
  get(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('caseId') caseId: string,
  ) {
    return this.service.get(request, id(projectId), id(caseId));
  }

  @Patch(':caseId')
  @endpoint('updateTestCase', scenario, {
    body: contract.updateCase,
    response: contract.caseDetail,
  })
  update(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('caseId') caseId: string,
    @Body() body: unknown,
  ) {
    return this.service.update(
      request,
      id(projectId),
      id(caseId),
      parse(contract.updateCase, body),
    );
  }

  @Post(':caseId/approve')
  @HttpCode(200)
  @endpoint('approveTestCase', scenario, {
    body: contract.caseRevision,
    response: contract.caseDetail,
  })
  approve(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('caseId') caseId: string,
    @Body() body: unknown,
  ) {
    return this.service.transition(
      request,
      id(projectId),
      id(caseId),
      parse(contract.caseRevision, body).expectedRevision,
      'APPROVED',
    );
  }

  @Post(':caseId/archive')
  @HttpCode(200)
  @endpoint('archiveTestCase', scenario, {
    body: contract.caseRevision,
    response: contract.caseDetail,
  })
  archive(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('caseId') caseId: string,
    @Body() body: unknown,
  ) {
    return this.service.transition(
      request,
      id(projectId),
      id(caseId),
      parse(contract.caseRevision, body).expectedRevision,
      'ARCHIVED',
    );
  }

  @Post(':caseId/reactivate')
  @HttpCode(200)
  @endpoint('reactivateTestCase', scenario, {
    body: contract.caseRevision,
    response: contract.caseDetail,
  })
  reactivate(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('caseId') caseId: string,
    @Body() body: unknown,
  ) {
    return this.service.transition(
      request,
      id(projectId),
      id(caseId),
      parse(contract.caseRevision, body).expectedRevision,
      'DRAFT',
    );
  }

  @Get(':caseId/history')
  @endpoint('listTestCaseHistory', scenario, {
    query: contract.pageQuery,
    response: contract.caseHistory,
  })
  history(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('caseId') caseId: string,
    @Query() query: unknown,
  ) {
    return this.service.history(
      request,
      id(projectId),
      id(caseId),
      parse(contract.pageQuery, query),
    );
  }

  @Get(':caseId/requirements')
  @endpoint('listTestCaseRequirements', scenario, {
    query: contract.linkList,
    response: contract.linkedRequirements,
  })
  requirements(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('caseId') caseId: string,
    @Query() query: unknown,
  ) {
    return this.service.requirements(
      request,
      id(projectId),
      id(caseId),
      parse(contract.linkList, query),
    );
  }

  @Put(':caseId/requirements/:requirementId')
  @endpoint('setTestCaseRequirementLink', [...scenario, 'requirementId'], {
    body: contract.caseLink,
    response: contract.caseDetail,
  })
  link(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('caseId') caseId: string,
    @Param('requirementId') requirementId: string,
    @Body() body: unknown,
  ) {
    return this.service.link(
      request,
      id(projectId),
      id(caseId),
      id(requirementId),
      parse(contract.caseLink, body),
    );
  }
}

@Controller({
  path: 'projects/:projectId/requirements/:requirementId/cases',
  version: '1',
})
@CaseApi()
export class RequirementCasesController {
  constructor(private readonly service: CaseService) {}

  @Get()
  @endpoint('listRequirementTestCases', [...project, 'requirementId'], {
    query: contract.linkList,
    response: contract.linkedCases,
  })
  list(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Query() query: unknown,
  ) {
    return this.service.byRequirement(
      request,
      id(projectId),
      id(requirementId),
      parse(contract.linkList, query),
    );
  }
}
