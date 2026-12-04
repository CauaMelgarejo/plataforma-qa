import 'reflect-metadata';
import { Module, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { createOpenApiDocument } from '../openapi';
import {
  AcceptanceCriteriaController,
  BusinessRulesController,
  RequirementsController,
} from './requirements.controller';
import { RequirementItemsService } from './requirement-items.service';
import { RequirementsService } from './requirements.service';

@Module({
  controllers: [
    RequirementsController,
    BusinessRulesController,
    AcceptanceCriteriaController,
  ],
  providers: [
    { provide: RequirementsService, useValue: {} },
    { provide: RequirementItemsService, useValue: {} },
  ],
})
class RequirementsContractModule {}

describe('requirements Swagger contract', () => {
  it('describes all 20 fixed operations with unique names and session/CSRF boundaries', async () => {
    const app = await NestFactory.create(RequirementsContractModule, {
      logger: false,
    });
    try {
      app.setGlobalPrefix('api');
      app.enableVersioning({ type: VersioningType.URI });
      const { paths, components } = createOpenApiDocument(app);
      const prefix = '/api/v1/projects/{projectId}/requirements';
      const operations = Object.entries(paths).flatMap(([path, methods]) =>
        (['get', 'post', 'put', 'patch'] as const).flatMap((method) => {
          const endpoint = methods[method];
          return endpoint ? [{ path, method, endpoint }] : [];
        }),
      );
      expect(operations).toHaveLength(20);
      expect(
        new Set(operations.map(({ endpoint }) => endpoint.operationId)).size,
      ).toBe(20);
      expect(paths[prefix + '/matrix']?.get?.operationId).toBe(
        'getProjectTraceabilityMatrix',
      );
      expect(components?.schemas?.RequirementMatrixResponse).toMatchObject({
        required: expect.arrayContaining([
          'activeRequirementCount',
          'coveredRequirementCount',
          'requirementCoverage',
          'validatedCoverage',
        ]),
      });
      expect(components?.schemas?.RequirementCoverageResponse).toMatchObject({
        properties: {
          status: { enum: ['AVAILABLE', 'NOT_AVAILABLE'] },
          value: { type: 'number', nullable: true, minimum: 0, maximum: 100 },
        },
      });
      for (const collection of ['business-rules', 'acceptance-criteria']) {
        expect(
          paths[prefix + '/{requirementId}/' + collection + '/order']?.put,
        ).toBeDefined();
        expect(
          paths[
            prefix + '/{requirementId}/' + collection + '/{itemId}/reactivate'
          ]?.post,
        ).toBeDefined();
      }
      for (const { endpoint, method, path } of operations) {
        expect(path.startsWith(prefix)).toBe(true);
        expect(endpoint.security).toEqual([
          method === 'get'
            ? { qa_session: [] }
            : { qa_session: [], qa_csrf: [] },
        ]);
      }
    } finally {
      await app.close();
    }
  });
});
