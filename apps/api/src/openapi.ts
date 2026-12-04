import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  return SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Plataforma QA')
      .setVersion('1')
      .addCookieAuth(
        'qa_session',
        { type: 'apiKey', description: 'Sessão opaca da aplicação' },
        'qa_session',
      )
      .addCookieAuth(
        'qa_pre_auth',
        {
          type: 'apiKey',
          description: 'Contexto de desafio anterior à autenticação',
        },
        'qa_pre_auth',
      )
      .addSecurity('qa_csrf', {
        type: 'apiKey',
        in: 'header',
        name: 'X-CSRF-Token',
      })
      .build(),
  );
}
