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
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiSecurity,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { ApiErrorResponse } from '../api-exception.filter';
import {
  RequirementItemsService,
  type ItemKind,
} from './requirement-items.service';
import {
  CreateRequirementInput,
  CreateRequirementItemInput,
  ItemRevisionInput,
  ReorderRequirementItemInput,
  RequirementHistoryPageResponse,
  RequirementHistoryQuery,
  RequirementItemResponse,
  RequirementItemsPageResponse,
  RequirementItemsQuery,
  RequirementListQuery,
  RequirementMatrixResponse,
  RequirementOrderResponse,
  RequirementPageResponse,
  RequirementResponse,
  RequirementRevisionInput,
  UpdateRequirementInput,
  UpdateRequirementItemInput,
  requirementUuid,
} from './requirements.dto';
import { RequirementsService } from './requirements.service';

function ApiRequirements(tag: string) {
  return applyDecorators(
    ApiTags(tag),
    ApiUnauthorizedResponse({ type: ApiErrorResponse }),
    ApiForbiddenResponse({ type: ApiErrorResponse }),
    ApiNotFoundResponse({ type: ApiErrorResponse }),
    ApiUnprocessableEntityResponse({ type: ApiErrorResponse }),
  );
}

function ApiRead(...ids: string[]) {
  return applyDecorators(ApiCookieAuth('qa_session'), ...ids.map(ApiUuid));
}

function ApiWrite(...ids: string[]) {
  return applyDecorators(
    ApiSecurity({ qa_session: [], qa_csrf: [] }),
    ApiHeader({ name: 'X-CSRF-Token', required: true }),
    ApiConflictResponse({ type: ApiErrorResponse }),
    ...ids.map(ApiUuid),
  );
}

function ApiUuid(name: string) {
  return ApiParam({ name, schema: { type: 'string', format: 'uuid' } });
}

@Controller({ path: 'projects/:projectId/requirements', version: '1' })
@ApiRequirements('Requirements')
export class RequirementsController {
  constructor(private readonly requirements: RequirementsService) {}

  @Get()
  @ApiRead('projectId')
  @ApiOperation({ operationId: 'listRequirements' })
  @ApiOkResponse({ type: RequirementPageResponse })
  list(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Query() query: RequirementListQuery,
  ) {
    return this.requirements.list(request, requirementUuid(projectId), query);
  }

  @Post()
  @ApiWrite('projectId')
  @ApiOperation({ operationId: 'createRequirement' })
  @ApiCreatedResponse({ type: RequirementResponse })
  create(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Body() input: CreateRequirementInput,
  ) {
    return this.requirements.create(request, requirementUuid(projectId), input);
  }

  @Get('matrix')
  @ApiRead('projectId')
  @ApiOperation({ operationId: 'getProjectTraceabilityMatrix' })
  @ApiOkResponse({ type: RequirementMatrixResponse })
  matrix(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Query() query: RequirementListQuery,
  ) {
    return this.requirements.matrix(request, requirementUuid(projectId), query);
  }

  @Get(':requirementId')
  @ApiRead('projectId', 'requirementId')
  @ApiOperation({ operationId: 'getRequirement' })
  @ApiOkResponse({ type: RequirementResponse })
  get(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') id: string,
  ) {
    return this.requirements.get(
      request,
      requirementUuid(projectId),
      requirementUuid(id),
    );
  }

  @Patch(':requirementId')
  @ApiWrite('projectId', 'requirementId')
  @ApiOperation({ operationId: 'updateRequirement' })
  @ApiOkResponse({ type: RequirementResponse })
  update(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') id: string,
    @Body() input: UpdateRequirementInput,
  ) {
    return this.requirements.update(
      request,
      requirementUuid(projectId),
      requirementUuid(id),
      input,
    );
  }

  @Post(':requirementId/archive')
  @HttpCode(200)
  @ApiWrite('projectId', 'requirementId')
  @ApiOperation({ operationId: 'archiveRequirement' })
  @ApiOkResponse({ type: RequirementResponse })
  archive(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') id: string,
    @Body() input: RequirementRevisionInput,
  ) {
    return this.requirements.changeState(
      request,
      requirementUuid(projectId),
      requirementUuid(id),
      input,
      true,
    );
  }

  @Post(':requirementId/reactivate')
  @HttpCode(200)
  @ApiWrite('projectId', 'requirementId')
  @ApiOperation({ operationId: 'reactivateRequirement' })
  @ApiOkResponse({ type: RequirementResponse })
  reactivate(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') id: string,
    @Body() input: RequirementRevisionInput,
  ) {
    return this.requirements.changeState(
      request,
      requirementUuid(projectId),
      requirementUuid(id),
      input,
      false,
    );
  }

  @Get(':requirementId/history')
  @ApiRead('projectId', 'requirementId')
  @ApiOperation({ operationId: 'listRequirementHistory' })
  @ApiOkResponse({ type: RequirementHistoryPageResponse })
  history(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') id: string,
    @Query() query: RequirementHistoryQuery,
  ) {
    return this.requirements.history(
      request,
      requirementUuid(projectId),
      requirementUuid(id),
      query,
    );
  }
}

abstract class RequirementItemsController {
  protected abstract readonly kind: ItemKind;

  constructor(private readonly items: RequirementItemsService) {}

  @Get()
  @ApiRead('projectId', 'requirementId')
  @ApiOkResponse({ type: RequirementItemsPageResponse })
  list(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Query() query: RequirementItemsQuery,
  ) {
    return this.items.list(
      request,
      requirementUuid(projectId),
      requirementUuid(requirementId),
      this.kind,
      query,
    );
  }

  @Post()
  @ApiWrite('projectId', 'requirementId')
  @ApiCreatedResponse({ type: RequirementItemResponse })
  create(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Body() input: CreateRequirementItemInput,
  ) {
    return this.items.create(
      request,
      requirementUuid(projectId),
      requirementUuid(requirementId),
      this.kind,
      input,
    );
  }

  @Put('order')
  @ApiWrite('projectId', 'requirementId')
  @ApiOkResponse({ type: RequirementOrderResponse })
  reorder(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Body() input: ReorderRequirementItemInput,
  ) {
    return this.items.reorder(
      request,
      requirementUuid(projectId),
      requirementUuid(requirementId),
      this.kind,
      input,
    );
  }

  @Patch(':itemId')
  @ApiWrite('projectId', 'requirementId', 'itemId')
  @ApiOkResponse({ type: RequirementItemResponse })
  update(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Param('itemId') itemId: string,
    @Body() input: UpdateRequirementItemInput,
  ) {
    return this.items.update(
      request,
      requirementUuid(projectId),
      requirementUuid(requirementId),
      this.kind,
      requirementUuid(itemId),
      input,
    );
  }

  @Post(':itemId/archive')
  @HttpCode(200)
  @ApiWrite('projectId', 'requirementId', 'itemId')
  @ApiOkResponse({ type: RequirementItemResponse })
  archive(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Param('itemId') itemId: string,
    @Body() input: ItemRevisionInput,
  ) {
    return this.items.changeState(
      request,
      requirementUuid(projectId),
      requirementUuid(requirementId),
      this.kind,
      requirementUuid(itemId),
      input,
      true,
    );
  }

  @Post(':itemId/reactivate')
  @HttpCode(200)
  @ApiWrite('projectId', 'requirementId', 'itemId')
  @ApiOkResponse({ type: RequirementItemResponse })
  reactivate(
    @Req() request: Request,
    @Param('projectId') projectId: string,
    @Param('requirementId') requirementId: string,
    @Param('itemId') itemId: string,
    @Body() input: ItemRevisionInput,
  ) {
    return this.items.changeState(
      request,
      requirementUuid(projectId),
      requirementUuid(requirementId),
      this.kind,
      requirementUuid(itemId),
      input,
      false,
    );
  }
}

@Controller({
  path: 'projects/:projectId/requirements/:requirementId/business-rules',
  version: '1',
})
@ApiRequirements('BusinessRules')
export class BusinessRulesController extends RequirementItemsController {
  protected readonly kind = 'rule';

  constructor(items: RequirementItemsService) {
    super(items);
  }
}

@Controller({
  path: 'projects/:projectId/requirements/:requirementId/acceptance-criteria',
  version: '1',
})
@ApiRequirements('AcceptanceCriteria')
export class AcceptanceCriteriaController extends RequirementItemsController {
  protected readonly kind = 'criterion';

  constructor(items: RequirementItemsService) {
    super(items);
  }
}
