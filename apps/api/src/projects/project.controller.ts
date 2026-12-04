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
import { ProjectDomainService } from './project-domain.service.js';

const name = z.string().trim().min(1).max(120);
const description = z.string().trim().max(4000);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const icon = z.enum([
  'folder',
  'briefcase',
  'flask',
  'layers',
  'shield',
  'code',
]);
const revision = z.union([
  z
    .string()
    .regex(/^[1-9]\d{0,9}$/)
    .refine((value) => Number(value) <= 2_147_483_647),
  z.number().int().min(1).max(2_147_483_647),
]);
const uuid = z.uuid().transform((value) => value.toLowerCase());
const page = {
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().min(1).max(400).optional(),
  s: z.string().trim().max(120).optional(),
};
const state = z.enum(['ACTIVE', 'ARCHIVED']);
const projectsQuery = z.strictObject({ ...page, state: state.optional() });
const personQuery = z.strictObject(page);
const modulesQuery = projectsQuery.extend({ parentId: uuid.optional() });
const createProject = z.strictObject({
  name,
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9]{1,15}$/),
  description: description.optional(),
  primaryOwnerId: uuid,
  color: color.optional(),
  icon: icon.optional(),
  confirmOwnerLink: z.boolean().optional(),
});
const editProject = z
  .strictObject({
    name: name.optional(),
    description: description.nullable().optional(),
    color: color.nullable().optional(),
    icon: icon.nullable().optional(),
    expectedRevision: revision,
  })
  .refine(({ name, description, color, icon }) =>
    [name, description, color, icon].some((field) => field !== undefined),
  );
const projectRevision = z.strictObject({ expectedRevision: revision });
const treeRevision = z.strictObject({ expectedTreeRevision: revision });
const reactivateProject = projectRevision.extend({
  primaryOwnerId: uuid.optional(),
});
const projectDepth = projectRevision.extend({
  maxModuleDepth: z.number().int().min(1).max(30),
  expectedTreeRevision: revision,
});
const projectOwner = projectRevision.extend({ primaryOwnerId: uuid });
const createModule = treeRevision.extend({
  name,
  parentId: uuid.nullable().optional(),
});
const editModule = treeRevision.extend({ name });
const moveModule = treeRevision.extend({ parentId: uuid.nullable() });
const orderModules = moveModule.extend({
  moduleId: uuid,
  beforeId: uuid.nullable(),
});

function read<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new UnprocessableEntityException();
  return result.data;
}

type SwaggerBodySchema = Extract<
  Parameters<typeof ApiBody>[0],
  { schema: unknown }
>['schema'];

const summaryView = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  color: z.string().nullable(),
  icon: z.string().nullable(),
  state,
  updatedAt: z.iso.datetime(),
});
const projectView = summaryView.extend({
  description: z.string().nullable(),
  primaryOwnerId: z.uuid(),
  maxModuleDepth: z.number().int(),
  createdAt: z.iso.datetime(),
  createdById: z.uuid(),
  revision: z.string(),
  treeRevision: z.string(),
  capabilities: z.array(z.string()).optional(),
});
const moduleView = z.object({
  id: z.uuid(),
  projectId: z.uuid(),
  parentId: z.uuid().nullable(),
  code: z.string(),
  name: z.string(),
  position: z.number().int(),
  state,
  treeRevision: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  hasChildren: z.boolean().optional(),
});
const orderedView = z.object({
  position: z.number().int(),
  treeRevision: z.string(),
});
const principalView = z.object({ id: z.uuid(), label: z.string() });

function responseSchema(schema: z.ZodType) {
  const json = z.toJSONSchema(schema, { target: 'openapi-3.0' });
  delete json.$schema;
  return json as SwaggerBodySchema;
}

function inputSchema(schema: z.ZodType) {
  const json = z.toJSONSchema(schema, { target: 'openapi-3.0', io: 'input' });
  delete json.$schema;
  return ApiBody({ schema: json as SwaggerBodySchema });
}

function mutation(
  schema: z.ZodType,
  status = 200,
  response: z.ZodType = projectView,
) {
  return applyDecorators(
    ApiSecurity({ qa_session: [], qa_csrf: [] }),
    ApiHeader({ name: 'X-CSRF-Token', required: true }),
    ApiConflictResponse({ type: ApiErrorResponse }),
    inputSchema(schema),
    ApiResponse({
      status,
      schema: responseSchema(response),
    }),
  );
}

function pageQuery(
  item: z.ZodType,
  metadata: z.ZodRawShape,
  ...extra: string[]
) {
  return applyDecorators(
    ApiCookieAuth('qa_session'),
    ApiQuery({ name: 'cursor', required: false, type: String }),
    ApiQuery({ name: 'limit', required: false, type: Number }),
    ApiQuery({ name: 's', required: false, type: String }),
    ...extra.map((item) =>
      ApiQuery({ name: item, required: false, type: String }),
    ),
    ApiResponse({
      status: 200,
      schema: responseSchema(
        z.object({
          items: z.array(item),
          nextCursor: z.string().nullable(),
          ...metadata,
        }),
      ),
    }),
  );
}

function projectId() {
  return ApiParam({
    name: 'projectId',
    schema: { type: 'string', format: 'uuid' },
  });
}

function moduleId() {
  return applyDecorators(
    projectId(),
    ApiParam({ name: 'moduleId', schema: { type: 'string', format: 'uuid' } }),
  );
}

@Controller({ path: 'projects', version: '1' })
@ApiTags('Projects')
@ApiUnauthorizedResponse({ type: ApiErrorResponse })
@ApiForbiddenResponse({ type: ApiErrorResponse })
@ApiNotFoundResponse({ type: ApiErrorResponse })
@ApiUnprocessableEntityResponse({ type: ApiErrorResponse })
export class ProjectController {
  constructor(private readonly projects: ProjectDomainService) {}

  @Get()
  @ApiOperation({ operationId: 'listProjects' })
  @pageQuery(summaryView, { canCreate: z.boolean() }, 'state')
  list(@Req() req: Request, @Query() query: unknown) {
    return this.projects.list(req, read(projectsQuery, query));
  }

  @Get('options/principals')
  @ApiOperation({ operationId: 'listProjectPrincipalOptions' })
  @pageQuery(principalView, {})
  principals(@Req() req: Request, @Query() query: unknown) {
    return this.projects.principals(req, read(personQuery, query));
  }

  @Post()
  @ApiOperation({ operationId: 'createProject' })
  @mutation(createProject, 201)
  create(@Req() req: Request, @Body() body: unknown) {
    return this.projects.create(req, read(createProject, body));
  }

  @Get(':projectId')
  @ApiCookieAuth('qa_session')
  @projectId()
  @ApiOperation({ operationId: 'getProject' })
  @ApiResponse({
    status: 200,
    schema: responseSchema(projectView),
  })
  detail(@Req() req: Request, @Param('projectId') id: string) {
    return this.projects.detail(req, read(uuid, id));
  }

  @Patch(':projectId')
  @projectId()
  @ApiOperation({ operationId: 'updateProject' })
  @mutation(editProject)
  update(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Body() body: unknown,
  ) {
    return this.projects.update(req, read(uuid, id), read(editProject, body));
  }

  @Post(':projectId/archive')
  @HttpCode(200)
  @projectId()
  @ApiOperation({ operationId: 'archiveProject' })
  @mutation(projectRevision)
  archive(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Body() body: unknown,
  ) {
    return this.projects.archive(
      req,
      read(uuid, id),
      read(projectRevision, body),
    );
  }

  @Post(':projectId/reactivate')
  @HttpCode(200)
  @projectId()
  @ApiOperation({ operationId: 'reactivateProject' })
  @mutation(reactivateProject)
  reactivate(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Body() body: unknown,
  ) {
    return this.projects.reactivate(
      req,
      read(uuid, id),
      read(reactivateProject, body),
    );
  }

  @Put(':projectId/depth-limit')
  @projectId()
  @ApiOperation({ operationId: 'setProjectDepthLimit' })
  @mutation(projectDepth)
  depth(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Body() body: unknown,
  ) {
    return this.projects.setDepthLimit(
      req,
      read(uuid, id),
      read(projectDepth, body),
    );
  }

  @Put(':projectId/principal')
  @projectId()
  @ApiOperation({ operationId: 'transferProjectPrincipal' })
  @mutation(projectOwner)
  transfer(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Body() body: unknown,
  ) {
    return this.projects.transferOwner(
      req,
      read(uuid, id),
      read(projectOwner, body),
    );
  }

  @Get(':projectId/modules')
  @projectId()
  @ApiOperation({ operationId: 'listProjectModules' })
  @pageQuery(moduleView, { treeRevision: z.string() }, 'parentId', 'state')
  modules(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Query() query: unknown,
  ) {
    return this.projects.listModules(
      req,
      read(uuid, id),
      read(modulesQuery, query),
    );
  }

  @Post(':projectId/modules')
  @projectId()
  @ApiOperation({ operationId: 'createProjectModule' })
  @mutation(createModule, 201, moduleView)
  addModule(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Body() body: unknown,
  ) {
    return this.projects.createModule(
      req,
      read(uuid, id),
      read(createModule, body),
    );
  }

  @Put(':projectId/modules/order')
  @projectId()
  @ApiOperation({ operationId: 'orderProjectModules' })
  @mutation(orderModules, 200, orderedView)
  order(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Body() body: unknown,
  ) {
    return this.projects.orderModules(
      req,
      read(uuid, id),
      read(orderModules, body),
    );
  }

  @Get(':projectId/modules/:moduleId')
  @ApiCookieAuth('qa_session')
  @moduleId()
  @ApiOperation({ operationId: 'getProjectModule' })
  @ApiResponse({
    status: 200,
    schema: responseSchema(moduleView),
  })
  module(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Param('moduleId') node: string,
  ) {
    return this.projects.getModule(req, read(uuid, id), read(uuid, node));
  }

  @Patch(':projectId/modules/:moduleId')
  @moduleId()
  @ApiOperation({ operationId: 'updateProjectModule' })
  @mutation(editModule, 200, moduleView)
  changeModule(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Param('moduleId') node: string,
    @Body() body: unknown,
  ) {
    return this.projects.updateModule(
      req,
      read(uuid, id),
      read(uuid, node),
      read(editModule, body),
    );
  }

  @Post(':projectId/modules/:moduleId/move')
  @HttpCode(200)
  @moduleId()
  @ApiOperation({ operationId: 'moveProjectModule' })
  @mutation(moveModule, 200, moduleView)
  move(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Param('moduleId') node: string,
    @Body() body: unknown,
  ) {
    return this.projects.moveModule(
      req,
      read(uuid, id),
      read(uuid, node),
      read(moveModule, body),
    );
  }

  @Post(':projectId/modules/:moduleId/archive')
  @HttpCode(200)
  @moduleId()
  @ApiOperation({ operationId: 'archiveProjectModule' })
  @mutation(treeRevision, 200, moduleView)
  archiveModule(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Param('moduleId') node: string,
    @Body() body: unknown,
  ) {
    return this.projects.archiveModule(
      req,
      read(uuid, id),
      read(uuid, node),
      read(treeRevision, body),
    );
  }

  @Post(':projectId/modules/:moduleId/reactivate')
  @HttpCode(200)
  @moduleId()
  @ApiOperation({ operationId: 'reactivateProjectModule' })
  @mutation(treeRevision, 200, moduleView)
  reactivateModule(
    @Req() req: Request,
    @Param('projectId') id: string,
    @Param('moduleId') node: string,
    @Body() body: unknown,
  ) {
    return this.projects.reactivateModule(
      req,
      read(uuid, id),
      read(uuid, node),
      read(treeRevision, body),
    );
  }
}
