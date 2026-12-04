import 'reflect-metadata';
import { ConsoleLogger, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { ApiExceptionFilter } from './api-exception.filter';
import { AppModule } from './app.module';
import type { ApiConfig } from './environment';
import { createOpenApiDocument } from './openapi';
import { ZodValidationPipe } from './zod-validation.pipe';
import { IdentityBoundary } from './security/identity-boundary';
import {
  currentRequestCorrelation,
  runWithRequestCorrelation,
} from './security/request-correlation';

export async function createApiApp(
  config: ApiConfig,
): Promise<NestExpressApplication> {
  const logger = new ConsoleLogger({ json: true });
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    abortOnError: false,
    logger,
    rawBody: true,
  });

  app.disable('x-powered-by');
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalGuards(new IdentityBoundary());

  app.use(
    helmet({
      ...(config.production
        ? {}
        : {
            strictTransportSecurity: false,
            contentSecurityPolicy: {
              directives: { upgradeInsecureRequests: null },
            },
          }),
    }),
  );

  app.use((request: Request, response: Response, next: NextFunction) => {
    const start = performance.now();
    const identityRoute =
      /^\/api\/v1\/(?:auth|users|teams|roles|permissions)(?:\/|$)/i.test(
        request.path,
      );
    const capture = () => {
      const correlationId = currentRequestCorrelation();

      response.once('finish', () => {
        const route: unknown = request.route;
        const path =
          route && typeof route === 'object' && 'path' in route
            ? route.path
            : undefined;
        const entry = {
          method: request.method,
          route: typeof path === 'string' ? path : 'unmatched',
          status: response.statusCode,
          durationMs: Math.round(performance.now() - start),
          ...(correlationId ? { correlationId } : {}),
        };

        if (response.statusCode >= 500) {
          logger.error(entry);
        } else {
          logger.log(entry);
        }
      });

      next();
    };
    if (identityRoute) runWithRequestCorrelation(capture);
    else capture();
  });

  if (config.corsOrigins.length > 0) {
    app.enableCors({ origin: [...config.corsOrigins], credentials: false });
  }

  if (config.openApiEnabled) {
    SwaggerModule.setup('api/docs', app, () => createOpenApiDocument(app), {
      jsonDocumentUrl: '/api/openapi.json',
      raw: ['json'],
      swaggerOptions: { validatorUrl: null },
    });
  }

  return app;
}
