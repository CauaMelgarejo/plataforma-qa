import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import type { Response } from 'express';
import { IdentityRateExceeded } from './auth/auth-settings';

export class ApiErrorResponse {
  @ApiProperty({ type: String, example: 'NOT_FOUND' })
  code!: string;

  @ApiProperty({ type: String, example: 'Recurso não encontrado.' })
  message!: string;
}

const internalError = {
  code: 'INTERNAL_ERROR',
  message: 'Erro interno do servidor.',
};
const requestError = { code: 'BAD_REQUEST', message: 'Requisição inválida.' };

const knownErrors = new Map<number, ApiErrorResponse>([
  [HttpStatus.BAD_REQUEST, requestError],
  [
    HttpStatus.UNAUTHORIZED,
    { code: 'UNAUTHORIZED', message: 'Autenticação necessária.' },
  ],
  [HttpStatus.FORBIDDEN, { code: 'FORBIDDEN', message: 'Acesso negado.' }],
  [
    HttpStatus.NOT_FOUND,
    { code: 'NOT_FOUND', message: 'Recurso não encontrado.' },
  ],
  [
    HttpStatus.METHOD_NOT_ALLOWED,
    { code: 'METHOD_NOT_ALLOWED', message: 'Método não permitido.' },
  ],
  [
    HttpStatus.CONFLICT,
    { code: 'CONFLICT', message: 'Conflito ao processar a requisição.' },
  ],
  [
    HttpStatus.PAYLOAD_TOO_LARGE,
    {
      code: 'PAYLOAD_TOO_LARGE',
      message: 'O conteúdo excede o limite permitido.',
    },
  ],
  [
    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
    {
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Tipo de mídia ou charset não suportado.',
    },
  ],
  [
    HttpStatus.UNPROCESSABLE_ENTITY,
    {
      code: 'VALIDATION_FAILED',
      message: 'A requisição contém dados inválidos.',
    },
  ],
  [
    HttpStatus.TOO_MANY_REQUESTS,
    { code: 'TOO_MANY_REQUESTS', message: 'Limite de requisições excedido.' },
  ],
  [
    HttpStatus.SERVICE_UNAVAILABLE,
    {
      code: 'SERVICE_UNAVAILABLE',
      message: 'Serviço temporariamente indisponível.',
    },
  ],
]);

function readHttpStatus(exception: unknown): number {
  try {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      if (Number.isInteger(status) && status >= 400 && status <= 599) {
        return status;
      }
    } else if (
      exception instanceof Error &&
      'status' in exception &&
      'statusCode' in exception &&
      'expose' in exception
    ) {
      // Express client errors carry both status fields and an explicit exposure marker.
      const { status } = exception;
      if (
        typeof status === 'number' &&
        Number.isInteger(status) &&
        status >= 400 &&
        status < 500 &&
        exception.statusCode === status &&
        exception.expose === true
      ) {
        return status;
      }
    }
  } catch {
    // An unexpected exception may have properties that cannot be read safely.
  }

  return HttpStatus.INTERNAL_SERVER_ERROR;
}

export function describeApiError(exception: unknown): {
  status: number;
  body: ApiErrorResponse;
} {
  const status = readHttpStatus(exception);
  const body =
    knownErrors.get(status) ?? (status >= 500 ? internalError : requestError);
  return { status, body };
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (response.headersSent) {
      response.end();
      return;
    }

    const { status, body } = describeApiError(exception);
    if (
      status === HttpStatus.TOO_MANY_REQUESTS &&
      exception instanceof IdentityRateExceeded
    ) {
      response.setHeader('Retry-After', exception.retryAfterSeconds);
    }
    response.status(status).json(body);
  }
}
