import {
  applyDecorators,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiSecurity,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { ApiErrorResponse } from '../api-exception.filter';
import { AuthService } from '../auth/auth.service';
import {
  CreateTeamInput,
  PageQuery,
  ReasonInput,
  ReplaceUserProfileInput,
  TeamMembersPageResponse,
  TeamQuery,
  TeamResponse,
  TeamsPageResponse,
  UpdateTeamInput,
  UpdateUserInput,
  UserQuery,
  UserSummaryResponse,
  UsersPageResponse,
  uuid,
} from './administration.dto';
import { AdministrationService } from './administration.service';

function asUuid(value: string): string {
  const result = uuid.safeParse(value);
  if (!result.success) throw new UnprocessableEntityException();
  return result.data.toLowerCase();
}

function ApiAdministration(tag: string) {
  return applyDecorators(
    ApiTags(tag),
    ApiUnauthorizedResponse({ type: ApiErrorResponse }),
    ApiForbiddenResponse({ type: ApiErrorResponse }),
    ApiUnprocessableEntityResponse({ type: ApiErrorResponse }),
  );
}

function ApiMutation() {
  return applyDecorators(
    ApiSecurity({ qa_session: [], qa_csrf: [] }),
    ApiHeader({ name: 'X-CSRF-Token', required: true }),
    ApiConflictResponse({ type: ApiErrorResponse }),
  );
}

function ApiResource(name: string, format?: 'uuid') {
  return applyDecorators(
    ApiParam({ name, schema: { type: 'string', format } }),
    ApiNotFoundResponse({ type: ApiErrorResponse }),
  );
}

@Controller({ path: 'users', version: '1' })
@ApiAdministration('Users')
export class UsersAdministrationController {
  constructor(
    private readonly administration: AdministrationService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  @ApiCookieAuth('qa_session')
  @ApiOperation({ operationId: 'listUsers' })
  @ApiOkResponse({ type: UsersPageResponse })
  list(@Req() request: Request, @Query() query: UserQuery) {
    return this.administration.listUsers(request, query);
  }

  @Get(':userId')
  @ApiCookieAuth('qa_session')
  @ApiOperation({ operationId: 'getUser' })
  @ApiResource('userId', 'uuid')
  @ApiOkResponse({ type: UserSummaryResponse })
  get(@Req() request: Request, @Param('userId') userId: string) {
    return this.administration.getUser(request, asUuid(userId));
  }

  @Patch(':userId')
  @ApiOperation({ operationId: 'updateUser' })
  @ApiResource('userId', 'uuid')
  @ApiMutation()
  @ApiOkResponse({ type: UserSummaryResponse })
  update(
    @Req() request: Request,
    @Param('userId') userId: string,
    @Body() input: UpdateUserInput,
  ) {
    return this.administration.updateUser(
      request,
      asUuid(userId),
      input.displayName,
    );
  }

  @Post(':userId/deactivate')
  @HttpCode(204)
  @ApiOperation({ operationId: 'deactivateUser' })
  @ApiResource('userId', 'uuid')
  @ApiMutation()
  @ApiNoContentResponse()
  async deactivate(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('userId') userId: string,
    @Body() input: ReasonInput,
  ) {
    if (
      await this.administration.changeStatus(
        request,
        asUuid(userId),
        true,
        input.reason,
      )
    ) {
      this.auth.clearSession(response);
    }
  }

  @Post(':userId/reactivate')
  @HttpCode(204)
  @ApiOperation({ operationId: 'reactivateUser' })
  @ApiResource('userId', 'uuid')
  @ApiMutation()
  @ApiNoContentResponse()
  async reactivate(
    @Req() request: Request,
    @Param('userId') userId: string,
    @Body() input: ReasonInput,
  ) {
    await this.administration.changeStatus(
      request,
      asUuid(userId),
      false,
      input.reason,
    );
  }

  @Post(':userId/sessions/revoke-all')
  @HttpCode(204)
  @ApiOperation({ operationId: 'revokeAllUserSessions' })
  @ApiResource('userId', 'uuid')
  @ApiMutation()
  @ApiNoContentResponse()
  async revokeSessions(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param('userId') userId: string,
    @Body() input: ReasonInput,
  ) {
    if (
      await this.administration.revokeSessions(
        request,
        asUuid(userId),
        input.reason,
      )
    ) {
      this.auth.clearSession(response);
    }
  }

  @Put(':userId/profile')
  @HttpCode(204)
  @ApiOperation({ operationId: 'replaceUserProfile' })
  @ApiResource('userId', 'uuid')
  @ApiMutation()
  @ApiNoContentResponse()
  async replaceProfile(
    @Req() request: Request,
    @Param('userId') userId: string,
    @Body() input: ReplaceUserProfileInput,
  ) {
    await this.administration.replaceProfile(request, asUuid(userId), input);
  }
}

@Controller({ path: 'teams', version: '1' })
@ApiAdministration('Teams')
export class TeamsAdministrationController {
  constructor(private readonly administration: AdministrationService) {}

  @Get()
  @ApiCookieAuth('qa_session')
  @ApiOperation({ operationId: 'listTeams' })
  @ApiOkResponse({ type: TeamsPageResponse })
  list(@Req() request: Request, @Query() query: TeamQuery) {
    return this.administration.listTeams(request, query);
  }

  @Get(':teamId')
  @ApiCookieAuth('qa_session')
  @ApiOperation({ operationId: 'getTeam' })
  @ApiResource('teamId', 'uuid')
  @ApiOkResponse({ type: TeamResponse })
  get(@Req() request: Request, @Param('teamId') teamId: string) {
    return this.administration.getTeam(request, asUuid(teamId));
  }

  @Post()
  @ApiOperation({ operationId: 'createTeam' })
  @ApiMutation()
  @ApiCreatedResponse({ type: TeamResponse })
  create(@Req() request: Request, @Body() input: CreateTeamInput) {
    return this.administration.createTeam(request, input);
  }

  @Patch(':teamId')
  @ApiOperation({ operationId: 'updateTeam' })
  @ApiResource('teamId', 'uuid')
  @ApiMutation()
  @ApiOkResponse({ type: TeamResponse })
  update(
    @Req() request: Request,
    @Param('teamId') teamId: string,
    @Body() input: UpdateTeamInput,
  ) {
    return this.administration.updateTeam(request, asUuid(teamId), input);
  }

  @Post(':teamId/archive')
  @HttpCode(204)
  @ApiOperation({ operationId: 'archiveTeam' })
  @ApiResource('teamId', 'uuid')
  @ApiMutation()
  @ApiNoContentResponse()
  async archive(
    @Req() request: Request,
    @Param('teamId') teamId: string,
    @Body() input: ReasonInput,
  ) {
    await this.administration.archiveTeam(
      request,
      asUuid(teamId),
      input.reason,
    );
  }

  @Get(':teamId/members')
  @ApiCookieAuth('qa_session')
  @ApiOperation({ operationId: 'listTeamMembers' })
  @ApiResource('teamId', 'uuid')
  @ApiOkResponse({ type: TeamMembersPageResponse })
  members(
    @Req() request: Request,
    @Param('teamId') teamId: string,
    @Query() query: PageQuery,
  ) {
    return this.administration.listMembers(request, asUuid(teamId), query);
  }

  @Put(':teamId/members/:userId')
  @HttpCode(204)
  @ApiOperation({ operationId: 'addTeamMember' })
  @ApiResource('teamId', 'uuid')
  @ApiParam({ name: 'userId', schema: { type: 'string', format: 'uuid' } })
  @ApiMutation()
  @ApiNoContentResponse()
  async addMember(
    @Req() request: Request,
    @Param('teamId') teamId: string,
    @Param('userId') userId: string,
  ) {
    await this.administration.changeMember(
      request,
      asUuid(teamId),
      asUuid(userId),
      true,
    );
  }

  @Delete(':teamId/members/:userId')
  @HttpCode(204)
  @ApiOperation({ operationId: 'removeTeamMember' })
  @ApiResource('teamId', 'uuid')
  @ApiParam({ name: 'userId', schema: { type: 'string', format: 'uuid' } })
  @ApiMutation()
  @ApiNoContentResponse()
  async removeMember(
    @Req() request: Request,
    @Param('teamId') teamId: string,
    @Param('userId') userId: string,
  ) {
    await this.administration.changeMember(
      request,
      asUuid(teamId),
      asUuid(userId),
      false,
    );
  }
}
