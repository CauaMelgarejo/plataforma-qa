import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { createPostgresClient } from './postgres';

function connectToDisposableDatabase() {
  const value = process.env.QA_PROJECTS_TEST_DATABASE_URL;
  if (!value) throw new Error('Banco descartável da Etapa 04 não informado.');
  const url = new URL(value);
  if (
    url.protocol !== 'postgresql:' ||
    url.hostname !== '127.0.0.1' ||
    !/^\/qa_projects_[0-9a-f]{12}$/.test(url.pathname)
  ) {
    throw new Error('Banco descartável da Etapa 04 inválido.');
  }
  return createPostgresClient(value);
}

describe('Esquema de projetos e requisitos em PostgreSQL descartável', () => {
  const database = connectToDisposableDatabase();
  afterAll(() => database.$disconnect());

  async function actor() {
    const email = randomUUID() + '@example.invalid';
    return database.user.create({
      data: {
        email,
        emailNormalized: email,
        displayName: 'Pessoa sintética',
        passwordHash: 'fixture-inutilizavel',
      },
    });
  }

  function projectData(ownerId: string, name = 'Projeto ' + randomUUID()) {
    return {
      code: 'P' + randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase(),
      name,
      nameKey: name.trim().toLowerCase(),
      primaryOwnerId: ownerId,
      createdById: ownerId,
    };
  }

  it('mantém o catálogo global e deixa estruturas excepcionais fora do banco', async () => {
    const adm = await database.role.findUniqueOrThrow({
      where: { code: 'ADM' },
      include: { permissions: true },
    });
    expect(adm.permissions).toHaveLength(20);
    const tables = await database.$queryRaw<Array<{ name: string }>>`
      SELECT tablename AS name FROM pg_tables
      WHERE schemaname = 'public' AND tablename LIKE 'Project%'
    `;
    expect(tables.map(({ name }) => name).sort()).toEqual([
      'Project',
      'ProjectMember',
      'ProjectModule',
      'ProjectSequence',
      'ProjectTeam',
    ]);
  });

  it('arbitra nomes ativos em concorrência, permite reutilização em arquivo e preserva o código', async () => {
    const owner = await actor();
    const first = projectData(owner.id);
    const second = projectData(owner.id, first.name.toLowerCase());
    const creates = await Promise.allSettled([
      database.project.create({ data: first }),
      database.project.create({ data: second }),
    ]);
    const winner = creates.find((job) => job.status === 'fulfilled');
    const loser = creates.find((job) => job.status === 'rejected');
    expect(loser?.reason).toMatchObject({ code: 'P2002' });
    if (winner?.status !== 'fulfilled')
      throw new Error('Criação não confirmada.');
    await expect(
      database.project.update({
        where: { id: winner.value.id },
        data: { code: projectData(owner.id).code },
      }),
    ).rejects.toThrow();
    await database.project.update({
      where: { id: winner.value.id },
      data: { archivedAt: new Date(), archivedById: owner.id },
    });
    await expect(
      database.project.create({ data: projectData(owner.id, first.name) }),
    ).resolves.toMatchObject({ nameKey: first.nameKey });
  });

  it('rejeita irmãos raiz duplicados e relações de módulo/requisito entre projetos', async () => {
    const owner = await actor();
    const [left, right] = await Promise.all([
      database.project.create({ data: projectData(owner.id) }),
      database.project.create({ data: projectData(owner.id) }),
    ]);
    const first = await database.projectModule.create({
      data: {
        projectId: left.id,
        name: 'Raiz',
        nameKey: 'raiz',
        position: 1,
        serial: 1n,
        createdById: owner.id,
      },
    });
    await expect(
      database.projectModule.create({
        data: {
          projectId: left.id,
          name: 'RAIZ',
          nameKey: 'raiz',
          position: 2,
          serial: 2n,
          createdById: owner.id,
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
    await expect(
      database.projectModule.create({
        data: {
          projectId: right.id,
          parentId: first.id,
          name: 'Filho',
          nameKey: 'filho',
          position: 1,
          serial: 1n,
          createdById: owner.id,
        },
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
    const requirement = {
      projectId: right.id,
      title: 'Requisito sintético',
      description: 'Verificar associação e valor padrão.',
      serial: 1n,
      createdById: owner.id,
    };
    await expect(
      database.requirement.create({
        data: { ...requirement, moduleId: first.id },
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
    await expect(
      database.requirement.create({ data: requirement }),
    ).resolves.toMatchObject({ priority: 'MEDIA' });
  });

  it('protege o histórico contra alteração e exclusão', async () => {
    const owner = await actor();
    const project = await database.project.create({
      data: projectData(owner.id),
    });
    const requirement = await database.requirement.create({
      data: {
        projectId: project.id,
        title: 'Proteção do histórico',
        description: 'Registro criado somente para teste.',
        serial: 1n,
        createdById: owner.id,
      },
    });
    const record = await database.requirementHistory.create({
      data: {
        requirementId: requirement.id,
        revision: 1,
        actorId: owner.id,
        event: 'CREATED',
        changes: { title: { before: null, after: requirement.title } },
        correlationId: randomUUID(),
      },
    });
    await expect(
      database.requirementHistory.update({
        where: { id: record.id },
        data: { changes: {} },
      }),
    ).rejects.toThrow();
    await expect(
      database.requirementHistory.delete({
        where: { id: record.id },
      }),
    ).rejects.toThrow();
    expect(
      await database.requirementHistory.findUnique({
        where: { id: record.id },
      }),
    ).toEqual(record);
  });

  it('limita itens planejados a um por cenário e ciclo, com referências do mesmo projeto', async () => {
    const owner = await actor();
    const project = await database.project.create({
      data: projectData(owner.id),
    });
    const other = await database.project.create({
      data: projectData(owner.id),
    });
    const plan = await database.testPlan.create({
      data: {
        projectId: project.id,
        name: 'Plano de integridade',
        cycles: { create: {} },
      },
      include: { cycles: true },
    });
    const foreignPlan = await database.testPlan.create({
      data: { projectId: other.id, name: 'Plano fora do escopo' },
    });
    const foreignSuite = await database.testSuite.create({
      data: {
        projectId: other.id,
        planId: foreignPlan.id,
        name: 'Suíte externa',
        position: 0,
      },
    });
    const suite = await database.testSuite.create({
      data: {
        projectId: project.id,
        planId: plan.id,
        name: 'Suíte local',
        position: 0,
      },
    });
    await expect(
      database.testSuite.update({
        where: { id: suite.id },
        data: { parentId: foreignSuite.id },
      }),
    ).rejects.toThrow();

    const fixture = {
      serial: 1n,
      title: 'Cenário sintético',
      description: 'Verificação de escopo',
      format: 'TRADITIONAL' as const,
      classificationCode: 'FUNCTIONAL',
      classificationLabel: 'Funcional',
      createdById: owner.id,
    };
    const scenario = await database.testCase.create({
      data: { ...fixture, projectId: project.id },
    });
    const foreign = await database.testCase.create({
      data: { ...fixture, projectId: other.id },
    });
    const data = {
      projectId: project.id,
      planId: plan.id,
      cycleId: plan.cycles[0]!.id,
      caseId: scenario.id,
    };
    const item = await database.testPlanItem.create({ data });
    await expect(database.testPlanItem.create({ data })).rejects.toMatchObject({
      code: 'P2002',
    });
    await expect(
      database.testPlanItem.create({ data: { ...data, caseId: foreign.id } }),
    ).rejects.toThrow();
    await expect(
      database.testSuiteItem.create({
        data: {
          projectId: other.id,
          planId: foreignPlan.id,
          suiteId: foreignSuite.id,
          itemId: item.id,
        },
      }),
    ).rejects.toThrow();
    await expect(
      database.testSuiteItem.create({
        data: {
          projectId: project.id,
          planId: plan.id,
          suiteId: suite.id,
          itemId: item.id,
        },
      }),
    ).resolves.toMatchObject({ itemId: item.id });
  });
});
