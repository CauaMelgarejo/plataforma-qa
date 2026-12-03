import 'reflect-metadata';
import {
  HttpException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { describeApiError } from './api-exception.filter';

describe('respostas padronizadas da API', () => {
  it('preserva o status conhecido e descarta a mensagem interna da exceção', () => {
    expect(
      describeApiError(new NotFoundException('Identificador interno de teste')),
    ).toEqual({
      status: 404,
      body: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' },
    });
  });

  it('retorna mensagem sanitizada para erro de validação', () => {
    expect(
      describeApiError(
        new UnprocessableEntityException(['Valor privado de teste']),
      ),
    ).toEqual({
      status: 422,
      body: {
        code: 'VALIDATION_FAILED',
        message: 'A requisição contém dados inválidos.',
      },
    });
  });

  it.each([
    new Error('postgresql://user:segredo-de-teste@database.test/qa'),
    new HttpException({ stack: 'pilha de teste' }, 200),
  ])('converte uma falha inesperada em 500 genérico', (error) => {
    expect(describeApiError(error)).toEqual({
      status: 500,
      body: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor.' },
    });
  });

  it.each([
    [400, 'BAD_REQUEST', 'Requisição inválida.'],
    [401, 'UNAUTHORIZED', 'Autenticação necessária.'],
    [403, 'FORBIDDEN', 'Acesso negado.'],
    [405, 'METHOD_NOT_ALLOWED', 'Método não permitido.'],
    [409, 'CONFLICT', 'Conflito ao processar a requisição.'],
    [413, 'PAYLOAD_TOO_LARGE', 'O conteúdo excede o limite permitido.'],
    [415, 'UNSUPPORTED_MEDIA_TYPE', 'Tipo de mídia ou charset não suportado.'],
    [429, 'TOO_MANY_REQUESTS', 'Limite de requisições excedido.'],
    [503, 'SERVICE_UNAVAILABLE', 'Serviço temporariamente indisponível.'],
  ])(
    'preserva HTTP %i de uma exceção Nest reconhecida',
    (status, code, message) => {
      const exception = new HttpException(
        { message: 'privado', stack: 'teste' },
        status,
      );

      expect(describeApiError(exception)).toEqual({
        status,
        body: { code, message },
      });
    },
  );

  it('preserva um status 4xx válido do adaptador fora do catálogo', () => {
    const exception = Object.assign(new Error('Cabeçalhos privados de teste'), {
      status: 431,
      statusCode: 431,
      expose: true,
    });

    expect(describeApiError(exception)).toEqual({
      status: 431,
      body: { code: 'BAD_REQUEST', message: 'Requisição inválida.' },
    });
  });

  it.each([
    ['objeto sem Error', { status: 415, statusCode: 415, expose: true }],
    ['Error com status isolado', Object.assign(new Error(), { status: 415 })],
    [
      'status divergentes',
      Object.assign(new Error(), {
        status: 415,
        statusCode: 400,
        expose: true,
      }),
    ],
    [
      'exposição desabilitada',
      Object.assign(new Error(), {
        status: 415,
        statusCode: 415,
        expose: false,
      }),
    ],
    [
      'status fracionário',
      Object.assign(new Error(), {
        status: 415.5,
        statusCode: 415.5,
        expose: true,
      }),
    ],
    [
      'status 5xx sem confiança',
      Object.assign(new Error(), {
        status: 503,
        statusCode: 503,
        expose: true,
      }),
    ],
    ['status Nest fora do intervalo', new HttpException('privado', 600)],
  ])('retorna 500 genérico para %s', (_description, exception) => {
    expect(describeApiError(exception)).toEqual({
      status: 500,
      body: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor.' },
    });
  });

  it('trata como 500 uma exceção cujo status lança erro ao ser lido', () => {
    const exception = Object.defineProperty(new Error(), 'status', {
      get() {
        throw new Error('Detalhe interno de teste');
      },
    });
    Object.assign(exception, { statusCode: 415, expose: true });

    expect(describeApiError(exception)).toEqual({
      status: 500,
      body: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor.' },
    });
  });
});
