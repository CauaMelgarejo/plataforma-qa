import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import { afterAll, describe, expect, it, vi } from 'vitest';
import type { AuthService } from '../auth/auth.service';
import type { CaseState } from '../database/generated/client.js';
import type { IdentityDatabase } from '../database/identity-database';
import { createPostgresClient } from '../database/postgres';
import { ProjectAuthorizationService } from '../projects/project-authorization.service';
import { RequirementListQuery } from './requirements.dto';
import { RequirementsService } from './requirements.service';

function disposableDatabase() {
  const connection = process.env.QA_PROJECTS_TEST_DATABASE_URL;
  if (!connection) throw new Error('Banco descartável de projetos ausente.');
  const url = new URL(connection);
  if (
    url.protocol !== 'postgresql:' ||
    url.hostname !== '127.0.0.1' ||
    !/^\/qa_projects_[0-9a-f]{12}$/.test(url.pathname)
  ) {
    throw new Error('Banco descartável de projetos inválido.');
  }
  return createPostgresClient(connection);
}

describe('Cobertura de requisitos com cenários persistidos', () => {
  const db = disposableDatabase();
  afterAll(() => db.$disconnect());

  it('conta requisitos distintos, filtra antes da agregação e exclui vínculos históricos, rascunhos e arquivados', async () => {
    const email = randomUUID() + '@example.invalid';
    const user = await db.user.create({
      data: {
        email,
        emailNormalized: email,
        displayName: 'Conta sintética de cobertura',
        passwordHash: 'fixture-inutilizavel',
      },
    });
    const adm = await db.role.findUniqueOrThrow({ where: { code: 'ADM' } });
    await db.userRole.create({
      data: { userId: user.id, roleId: adm.id, grantedById: user.id },
    });
    const project = await db.project.create({
      data: {
        code: 'M' + randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase(),
        name: 'Projeto sintético de cobertura',
        nameKey: 'cobertura-' + randomUUID(),
        primaryOwnerId: user.id,
        createdById: user.id,
      },
    });
    const module = await db.projectModule.create({
      data: {
        projectId: project.id,
        createdById: user.id,
        name: 'Módulo coberto',
        nameKey: 'modulo coberto',
        position: 1,
        serial: 1n,
      },
    });
    const [covered, uncovered, archived] = await Promise.all(
      [
        { title: 'Requisito coberto', serial: 1n, moduleId: module.id },
        { title: 'Requisito sem cobertura', serial: 2n },
        {
          title: 'Requisito arquivado',
          serial: 3n,
          archivedAt: new Date(),
          archivedById: user.id,
        },
      ].map((requirement) =>
        db.requirement.create({
          data: {
            projectId: project.id,
            createdById: user.id,
            description: 'Dados sintéticos para validar a matriz.',
            ...requirement,
          },
        }),
      ),
    );
    const states: CaseState[] = ['APPROVED', 'APPROVED', 'DRAFT', 'ARCHIVED'];
    const [approved, alsoApproved, draft, archivedCase] = await Promise.all(
      states.map((state, index) =>
        db.testCase.create({
          data: {
            projectId: project.id,
            createdById: user.id,
            serial: BigInt(index + 1),
            title: 'Cenário sintético ' + index,
            description: 'Cenário para validar a cobertura.',
            format: 'TRADITIONAL',
            classificationCode: 'FUNCTIONAL',
            classificationLabel: 'Funcional',
            state,
          },
        }),
      ),
    );
    if (
      !covered ||
      !uncovered ||
      !archived ||
      !approved ||
      !alsoApproved ||
      !draft ||
      !archivedCase
    ) {
      throw new Error('Massa de cobertura incompleta.');
    }
    const links = [
      { testCaseId: approved.id, requirementId: covered.id },
      { testCaseId: alsoApproved.id, requirementId: covered.id },
      { testCaseId: draft.id, requirementId: uncovered.id },
      { testCaseId: archivedCase.id, requirementId: uncovered.id },
      {
        testCaseId: approved.id,
        requirementId: uncovered.id,
        linkedAt: new Date(0),
        unlinkedAt: new Date(),
        unlinkedById: user.id,
      },
      { testCaseId: approved.id, requirementId: archived.id },
    ];
    await db.testCaseRequirement.createMany({
      data: links.map((link) => ({
        projectId: project.id,
        linkedById: user.id,
        ...link,
      })),
    });

    const auth = {
      requireSession: vi.fn().mockResolvedValue({ userId: user.id }),
    } as unknown as AuthService;
    const access = new ProjectAuthorizationService(
      db as IdentityDatabase,
      auth,
    );
    const service = new RequirementsService(access);
    const request = {} as Request;
    const matrix = (filters: Record<string, string> = {}) =>
      service.matrix(
        request,
        project.id,
        RequirementListQuery.schema.parse(filters),
      );
    const summary = {
      activeRequirementCount: 2,
      coveredRequirementCount: 1,
      requirementCoverage: { status: 'AVAILABLE', value: 50 },
      validatedCoverage: { status: 'NOT_AVAILABLE', value: null },
    };

    const first = await matrix({ limit: '1' });
    expect(first).toMatchObject({
      ...summary,
      items: [
        {
          requirementId: covered.id,
          coverage: { status: 'AVAILABLE', value: 100 },
        },
      ],
    });
    expect(first.nextCursor).toBeTruthy();
    expect(
      await matrix({ limit: '1', cursor: first.nextCursor! }),
    ).toMatchObject({
      ...summary,
      items: [
        {
          requirementId: uncovered.id,
          coverage: { status: 'AVAILABLE', value: 0 },
        },
      ],
    });
    expect(await matrix({ moduleId: module.id })).toMatchObject({
      activeRequirementCount: 1,
      coveredRequirementCount: 1,
      requirementCoverage: { status: 'AVAILABLE', value: 100 },
    });
    expect(await matrix({ s: 'título inexistente' })).toMatchObject({
      activeRequirementCount: 0,
      coveredRequirementCount: 0,
      requirementCoverage: { status: 'NOT_AVAILABLE', value: null },
      items: [],
    });
    expect(await matrix({ state: 'ARCHIVED' })).toMatchObject({
      ...summary,
      items: [
        {
          requirementId: archived.id,
          coverage: { status: 'NOT_AVAILABLE', value: null },
        },
      ],
    });
  });
});
