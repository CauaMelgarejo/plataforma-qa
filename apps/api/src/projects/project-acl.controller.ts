import {
  applyDecorators,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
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
import { ProjectAclService } from './project-acl.service.js';

const uuid = z.uuid().transform((id) => id.toLowerCase());
const revision = z
  .union([
    z
      .string()
      .regex(/^[1-9]\d{0,9}$/)
      .refine((value) => Number(value) <= 2_147_483_647),
    z.number().int().min(1).max(2_147_483_647),
  ])
  .transform(String);
const paging = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().min(1).max(160).optional(),
  s: z.string().trim().max(120).optional(),
});
const filter = paging.extend({
  linkState: z.enum(['ACTIVE', 'ENDED']).default('ACTIVE'),
});
const linkRevision = z.strictObject({ expectedProjectRevision: revision });
const memberInput = linkRevision.extend({ userId: uuid });
const managerInput = linkRevision.extend({ isManager: z.boolean() });
const teamInput = linkRevision.extend({ teamId: uuid });
const recovery = z
  .strictObject({
    expectedRevision: revision,
    justification: z.string().trim().min(1).max(1024),
    managerUserId: uuid.optional(),
    primaryOwnerId: uuid.optional(),
    associateMissingRecipients: z.boolean().optional(),
  })
  .refine((item) => !!(item.managerUserId || item.primaryOwnerId));

type SwaggerBodySchema = Extract<
  Parameters<typeof ApiBody>[0],
  { schema: unknown }
>['schema'];

const profiles = z.array(z.enum(['ADM', 'LQA', 'QA', 'LD', 'DEV', 'VIS']));
const memberView = z.strictObject({
  id: z.uuid(),
  userId: z.uuid(),
  label: z.string(),
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime().nullable(),
  isManager: z.boolean(),
  roleCodes: profiles,
  projectRevision: z.string(),
});
const teamView = z.strictObject({
  id: z.uuid(),
  teamId: z.uuid(),
  label: z.string(),
  linkedAt: z.iso.datetime(),
  unlinkedAt: z.iso.datetime().nullable(),
  projectRevision: z.string(),
});
const optionView = z.strictObject({ id: z.uuid(), label: z.string() });
const memberOptionView = optionView.extend({ roleCodes: profiles });

function swaggerSchema(schema: z.ZodType, io: 'input' | 'output' = 'output') {
  return z.toJSONSchema(schema, {
    target: 'openapi-3.0',
    io,
  }) as SwaggerBodySchema;
}

function read<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new UnprocessableEntityException();
  return parsed.data;
}

function responses() {
  return applyDecorators(
    ApiTags('Project access'),
    ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } }),
    ApiUnauthorizedResponse({ type: ApiErrorResponse }),
    ApiForbiddenResponse({ type: ApiErrorResponse }),
    ApiNotFoundResponse({ type: ApiErrorResponse }),
    ApiUnprocessableEntityResponse({ type: ApiErrorResponse }),
  );
}

function pageQuery(item: z.ZodType, includesHistory = false) {
  const pagingDecorators = [
    ApiCookieAuth('qa_session'),
    ApiQuery({ name: 'cursor', required: false, type: String }),
    ApiQuery({ name: 'limit', required: false, type: Number }),
    ApiQuery({ name: 's', required: false, type: String }),
    ApiResponse({
      status: 200,
      schema: swaggerSchema(
        z.strictObject({
          items: z.array(item),
          nextCursor: z.string().nullable(),
        }),
      ),
    }),
  ];
  if (includesHistory)
    pagingDecorators.push(
      ApiQuery({
        name: 'linkState',
        required: false,
        enum: ['ACTIVE', 'ENDED'],
      }),
    );
  return applyDecorators(...pagingDecorators);
}

function mutation(schema: z.ZodType, status: number, view?: z.ZodType) {
  return applyDecorators(
    ApiSecurity({ qa_session: [], qa_csrf: [] }),
    ApiHeader({ name: 'X-CSRF-Token', required: true }),
    ApiConflictResponse({ type: ApiErrorResponse }),
    ApiBody({
      schema: swaggerSchema(schema, 'input'),
    }),
    ApiResponse(view ? { status, schema: swaggerSchema(view) } : { status }),
  );
}

@Controller({ path: 'projects/:projectId', version: '1' })
@responses()
export class ProjectAclController {
  constructor(private readonly acl: ProjectAclService) {}

  @Get('members')
  @ApiOperation({ operationId: 'listProjectMembers' })
  @pageQuery(memberView, true)
  members(
    @Req() request: Request,
    @Param('projectId') id: string,
    @Query() query: unknown,
  ) {
    return this.acl.listMembers(request, read(uuid, id), read(filter, query));
  }

  @Post('members')
  @ApiOperation({ operationId: 'addProjectMember' })
  @mutation(memberInput, 201, memberView)
  addMember(
    @Req() request: Request,
    @Param('projectId') id: string,
    @Body() body: unknown,
  ) {
    const input = read(memberInput, body);
    return this.acl.addMember(
      request,
      read(uuid, id),
      input.userId,
      input.expectedProjectRevision,
    );
  }

  @Post('members/:memberId/end')
  @HttpCode(204)
  @ApiOperation({ operationId: 'endProjectMembership' })
  @ApiParam({ name: 'memberId', schema: { type: 'string', format: 'uuid' } })
  @mutation(linkRevision, 204)
  endMember(
    @Req() request: Request,
    @Param('projectId') id: string,
    @Param('memberId') memberId: string,
    @Body() body: unknown,
  ) {
    return this.acl.endMember(
      request,
      read(uuid, id),
      read(uuid, memberId),
      read(linkRevision, body).expectedProjectRevision,
    );
  }

  @Put('members/:memberId/manager')
  @ApiOperation({ operationId: 'setProjectMemberManager' })
  @ApiParam({ name: 'memberId', schema: { type: 'string', format: 'uuid' } })
  @mutation(managerInput, 200, memberView)
  setManager(
    @Req() request: Request,
    @Param('projectId') id: string,
    @Param('memberId') memberId: string,
    @Body() body: unknown,
  ) {
    const input = read(managerInput, body);
    return this.acl.setManager(
      request,
      read(uuid, id),
      read(uuid, memberId),
      input.isManager,
      input.expectedProjectRevision,
    );
  }

  @Get('options/members')
  @ApiOperation({ operationId: 'listProjectMemberOptions' })
  @pageQuery(memberOptionView)
  memberOptions(
    @Req() request: Request,
    @Param('projectId') id: string,
    @Query() query: unknown,
  ) {
    return this.acl.memberOptions(request, read(uuid, id), {
      ...read(paging, query),
      linkState: 'ACTIVE',
    });
  }

  @Get('teams')
  @ApiOperation({ operationId: 'listProjectTeams' })
  @pageQuery(teamView, true)
  teams(
    @Req() request: Request,
    @Param('projectId') id: string,
    @Query() query: unknown,
  ) {
    return this.acl.listTeams(request, read(uuid, id), read(filter, query));
  }

  @Post('teams')
  @ApiOperation({ operationId: 'linkProjectTeam' })
  @mutation(teamInput, 201, teamView)
  linkTeam(
    @Req() request: Request,
    @Param('projectId') id: string,
    @Body() body: unknown,
  ) {
    const input = read(teamInput, body);
    return this.acl.linkTeam(
      request,
      read(uuid, id),
      input.teamId,
      input.expectedProjectRevision,
    );
  }

  @Post('teams/:teamLinkId/end')
  @HttpCode(204)
  @ApiOperation({ operationId: 'unlinkProjectTeam' })
  @ApiParam({ name: 'teamLinkId', schema: { type: 'string', format: 'uuid' } })
  @mutation(linkRevision, 204)
  unlinkTeam(
    @Req() request: Request,
    @Param('projectId') id: string,
    @Param('teamLinkId') teamLinkId: string,
    @Body() body: unknown,
  ) {
    return this.acl.unlinkTeam(
      request,
      read(uuid, id),
      read(uuid, teamLinkId),
      read(linkRevision, body).expectedProjectRevision,
    );
  }

  @Get('options/teams')
  @ApiOperation({ operationId: 'listProjectTeamOptions' })
  @pageQuery(optionView)
  teamOptions(
    @Req() request: Request,
    @Param('projectId') id: string,
    @Query() query: unknown,
  ) {
    return this.acl.teamOptions(request, read(uuid, id), {
      ...read(paging, query),
      linkState: 'ACTIVE',
    });
  }

  @Post('recover')
  @HttpCode(204)
  @ApiOperation({ operationId: 'recoverArchivedProjectManagement' })
  @mutation(recovery, 204)
  recover(
    @Req() request: Request,
    @Param('projectId') id: string,
    @Body() body: unknown,
  ) {
    return this.acl.recoverArchivedProject(
      request,
      read(uuid, id),
      read(recovery, body),
    );
  }
}
