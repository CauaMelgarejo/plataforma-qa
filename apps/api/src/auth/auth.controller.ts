import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  Res,
  Version,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiSecurity,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { ApiErrorResponse } from '../api-exception.filter';
import { AuthService } from './auth.service';
import {
  AcceptInvitationInput,
  ChallengeResponse,
  ChangePasswordInput,
  CompleteRecoveryInput,
  CurrentUserResponse,
  EmailInput,
  InvitationListInput,
  InvitationPageResponse,
  InvitationResponse,
  LoginInput,
  NoticeResponse,
  PageInput,
  ResourceId,
  SessionPageResponse,
  SessionResponse,
  TokenInput,
} from './auth.dto';
import { IdentityTokens } from './identity-tokens';

@ApiTags('Identidade')
@ApiResponse({ status: 401, type: ApiErrorResponse })
@ApiResponse({ status: 403, type: ApiErrorResponse })
@ApiResponse({ status: 404, type: ApiErrorResponse })
@ApiResponse({ status: 409, type: ApiErrorResponse })
@ApiResponse({ status: 422, type: ApiErrorResponse })
@ApiResponse({ status: 429, type: ApiErrorResponse })
@ApiResponse({ status: 503, type: ApiErrorResponse })
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: IdentityTokens,
  ) {}

  @Get('csrf')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'getIdentityCsrf',
    summary: 'Obter desafio CSRF vinculado ao navegador',
  })
  @ApiResponse({ status: 200, type: ChallengeResponse })
  getIdentityCsrf(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.auth.csrf(request, response);
  }

  @Post('sessions')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(201)
  @ApiOperation({
    operationId: 'loginIdentity',
    summary: 'Autenticar por e-mail e senha',
  })
  @ApiResponse({ status: 201, type: SessionResponse })
  @ApiSecurity({ qa_pre_auth: [], qa_csrf: [] })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  loginIdentity(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() input: LoginInput,
  ) {
    return this.auth.login(request, response, input.email, input.password);
  }

  @Get('me')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'getCurrentIdentity',
    summary: 'Consultar a identidade atual',
  })
  @ApiResponse({ status: 200, type: CurrentUserResponse })
  @ApiCookieAuth('qa_session')
  getCurrentIdentity(@Req() request: Request) {
    return this.auth.profile(request);
  }

  @Get('sessions/current')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'getCurrentIdentitySession',
    summary: 'Consultar a sessão atual',
  })
  @ApiResponse({ status: 200, type: SessionResponse })
  @ApiCookieAuth('qa_session')
  getCurrentIdentitySession(@Req() request: Request) {
    return this.auth.current(request);
  }

  @Get('sessions')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'listIdentitySessions',
    summary: 'Consultar as próprias sessões vigentes',
  })
  @ApiResponse({ status: 200, type: SessionPageResponse })
  @ApiCookieAuth('qa_session')
  listIdentitySessions(@Req() request: Request, @Query() query: PageInput) {
    return this.auth.list(request, query);
  }

  @Post('sessions/current/activity')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'recordIdentitySessionActivity',
    summary: 'Registrar atividade explícita na sessão atual',
  })
  @ApiResponse({ status: 204 })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async recordIdentitySessionActivity(@Req() request: Request) {
    await this.auth.recordActivity(request);
  }

  @Delete('sessions/current')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'logoutIdentity',
    summary: 'Encerrar a sessão atual',
  })
  @ApiResponse({ status: 204 })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async logoutIdentity(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.end(request, response);
  }

  @Delete('sessions/:id')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'revokeOwnIdentitySession',
    summary: 'Encerrar uma sessão do próprio usuário',
  })
  @ApiResponse({ status: 204 })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async revokeOwnIdentitySession(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Param() params: ResourceId,
  ) {
    await this.auth.end(request, response, params.id);
  }

  @Post('password/change')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'changeIdentityPassword',
    summary: 'Alterar a própria senha',
  })
  @ApiResponse({ status: 204 })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async changeIdentityPassword(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() input: ChangePasswordInput,
  ) {
    await this.auth.changePassword(
      request,
      response,
      input.currentPassword,
      input.newPassword,
    );
  }

  @Post('password-reset/requests')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(202)
  @ApiOperation({
    operationId: 'requestIdentityPasswordReset',
    summary: 'Receber solicitação de recuperação',
  })
  @ApiResponse({ status: 202, type: NoticeResponse })
  @ApiSecurity({ qa_pre_auth: [], qa_csrf: [] })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  requestIdentityPasswordReset(
    @Req() request: Request,
    @Body() input: EmailInput,
  ) {
    return this.tokens.requestReset(request, input.email);
  }

  @Post('password-reset/validate')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'validateIdentityPasswordReset',
    summary: 'Verificar disponibilidade do token de recuperação',
  })
  @ApiResponse({ status: 204 })
  @ApiSecurity({ qa_pre_auth: [], qa_csrf: [] })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async validateIdentityPasswordReset(
    @Req() request: Request,
    @Body() input: TokenInput,
  ) {
    await this.tokens.validateReset(request, input.token);
  }

  @Post('password-reset/complete')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'completeIdentityPasswordReset',
    summary: 'Redefinir senha e revogar sessões',
  })
  @ApiResponse({ status: 204 })
  @ApiSecurity({ qa_pre_auth: [], qa_csrf: [] })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async completeIdentityPasswordReset(
    @Req() request: Request,
    @Body() input: CompleteRecoveryInput,
  ) {
    await this.tokens.completeReset(request, input.token, input.newPassword);
  }

  @Get('invitations')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'listIdentityInvitations',
    summary: 'Consultar convites conforme permissão de leitura',
  })
  @ApiResponse({ status: 200, type: InvitationPageResponse })
  @ApiCookieAuth('qa_session')
  listIdentityInvitations(
    @Req() request: Request,
    @Query() query: InvitationListInput,
  ) {
    return this.tokens.list(request, query);
  }

  @Get('invitations/:id')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'getIdentityInvitation',
    summary: 'Consultar convite conforme permissão de leitura',
  })
  @ApiResponse({ status: 200, type: InvitationResponse })
  @ApiCookieAuth('qa_session')
  getIdentityInvitation(@Req() request: Request, @Param() params: ResourceId) {
    return this.tokens.get(request, params.id);
  }

  @Post('invitations')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(201)
  @ApiOperation({
    operationId: 'issueIdentityInvitation',
    summary: 'Emitir ou receber solicitação delegada de convite',
  })
  @ApiResponse({ status: 201, type: InvitationResponse })
  @ApiResponse({
    status: 202,
    type: NoticeResponse,
    description:
      'Recebimento uniforme para emissor delegado sem consulta de usuários.',
  })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async issueIdentityInvitation(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() input: EmailInput,
  ) {
    const result = await this.tokens.issue(request, input.email);
    response.status(result.status);
    return result.body;
  }

  @Post('invitations/:id/resend')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(201)
  @ApiOperation({
    operationId: 'resendIdentityInvitation',
    summary: 'Reenviar convite e invalidar a versão anterior',
  })
  @ApiResponse({ status: 201, type: InvitationResponse })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  resendIdentityInvitation(
    @Req() request: Request,
    @Param() params: ResourceId,
  ) {
    return this.tokens.resend(request, params.id);
  }

  @Post('invitations/:id/revoke')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'revokeIdentityInvitation',
    summary: 'Revogar convite',
  })
  @ApiResponse({ status: 204 })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async revokeIdentityInvitation(
    @Req() request: Request,
    @Param() params: ResourceId,
  ) {
    await this.tokens.revoke(request, params.id);
  }

  @Post('invitations/validate')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'validateIdentityInvitation',
    summary: 'Verificar a disponibilidade de convite',
  })
  @ApiResponse({ status: 204 })
  @ApiSecurity({ qa_pre_auth: [], qa_csrf: [] })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async validateIdentityInvitation(
    @Req() request: Request,
    @Body() input: TokenInput,
  ) {
    await this.tokens.validateInvitation(request, input.token);
  }

  @Post('invitations/accept')
  @Version('1')
  @Header('Cache-Control', 'no-store')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'acceptIdentityInvitation',
    summary: 'Cadastrar mediante convite válido',
  })
  @ApiResponse({ status: 204 })
  @ApiSecurity({ qa_pre_auth: [], qa_csrf: [] })
  @ApiSecurity({ qa_session: [], qa_csrf: [] })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async acceptIdentityInvitation(
    @Req() request: Request,
    @Body() input: AcceptInvitationInput,
  ) {
    await this.tokens.accept(
      request,
      input.token,
      input.displayName,
      input.password,
    );
  }
}
