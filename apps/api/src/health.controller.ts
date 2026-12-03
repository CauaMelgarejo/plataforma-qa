import { Controller, Get, Version } from '@nestjs/common';
import {
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
} from '@nestjs/swagger';
import { ApiErrorResponse } from './api-exception.filter';

class HealthResponse {
  @ApiProperty({ enum: ['ok'], example: 'ok' })
  status!: 'ok';
}

@Controller('health')
export class HealthController {
  @Get()
  @Version('1')
  @ApiOperation({
    operationId: 'getHealth',
    summary: 'Consultar a disponibilidade HTTP da API',
  })
  @ApiOkResponse({
    description: 'Processo HTTP disponível.',
    type: HealthResponse,
  })
  @ApiInternalServerErrorResponse({
    description: 'Falha interna da API.',
    type: ApiErrorResponse,
  })
  getHealth(): HealthResponse {
    return { status: 'ok' };
  }
}
