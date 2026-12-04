import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { createPostgresClient } from './postgres';

function connectToDisposableDatabase() {
  const value = process.env.QA_IDENTITY_TEST_DATABASE_URL;
  if (!value) throw new Error('Banco descartável da Etapa 03 não informado.');
  const url = new URL(value);
  if (
    url.protocol !== 'postgresql:' ||
    url.hostname !== '127.0.0.1' ||
    !/^\/qa_identity_[0-9a-f]{12}$/.test(url.pathname)
  ) {
    throw new Error('Banco descartável da Etapa 03 inválido.');
  }
  return createPostgresClient(value);
}

describe('Migration de identidade em PostgreSQL descartável', () => {
  const database = connectToDisposableDatabase();
  afterAll(() => database.$disconnect());

  it('provisiona seis perfis e as oito capacidades essenciais em ADM', async () => {
    const [connection] = await database.$queryRaw<Array<{ timezone: string }>>`
      SELECT current_setting('TimeZone') AS timezone
    `;
    expect(connection?.timezone).toBe('UTC');
    const roles = await database.role.findMany({
      include: { permissions: { include: { permission: true } } },
    });
    expect(roles.map(({ code }) => code).sort()).toEqual([
      'ADM',
      'DEV',
      'LD',
      'LQA',
      'QA',
      'VIS',
    ]);
    const administrative = roles
      .find(({ code }) => code === 'ADM')
      ?.permissions.map(({ permission }) => permission.code);
    expect(administrative).toHaveLength(20);
    expect(administrative).toEqual(
      expect.arrayContaining([
        'admin.users.read',
        'admin.users.reactivate',
        'admin.roles.read',
        'admin.permissions.read',
        'admin.user-roles.read',
        'admin.user-roles.update',
        'admin.user-permissions.read',
        'admin.user-permissions.update',
      ]),
    );
    expect(
      roles
        .filter(({ code }) => code !== 'ADM')
        .every((role) => role.permissions.length === 0),
    ).toBe(true);
  });

  it('permite reutilizar nome arquivado e arbitra duas criações ativas concorrentes', async () => {
    const marker = randomUUID();
    const creator = await database.user.create({
      data: {
        email: marker + '@example.invalid',
        emailNormalized: marker + '@example.invalid',
        displayName: 'Fixture sintética',
        passwordHash: 'fixture-inutilizavel',
      },
    });
    const team = {
      name: 'Equipe sintética ' + marker,
      nameNormalized: 'equipe sintética ' + marker,
      createdById: creator.id,
    };

    const concurrent = await Promise.allSettled([
      database.team.create({ data: team }),
      database.team.create({ data: team }),
    ]);
    const winner = concurrent.find((result) => result.status === 'fulfilled');
    const loser = concurrent.find((result) => result.status === 'rejected');
    expect(winner).toBeDefined();
    expect(loser?.reason).toMatchObject({ code: 'P2002' });
    if (winner?.status !== 'fulfilled') throw new Error('Equipe não criada.');

    await database.team.update({
      where: { id: winner.value.id },
      data: { archivedAt: new Date(), archivedById: creator.id },
    });
    await database.team.create({ data: team });
    expect(
      await database.team.count({
        where: { nameNormalized: team.nameNormalized },
      }),
    ).toBe(2);
  });

  it('reverte alterações parciais de identidade quando a transação falha', async () => {
    const email = randomUUID() + '@example.invalid';
    await expect(
      database.$transaction(async (tx) => {
        await tx.user.create({
          data: {
            email,
            emailNormalized: email,
            displayName: 'Fixture para rollback',
            passwordHash: 'fixture-inutilizavel',
          },
        });
        throw new Error('Rollback sintético');
      }),
    ).rejects.toThrow('Rollback sintético');
    expect(
      await database.user.findUnique({ where: { emailNormalized: email } }),
    ).toBeNull();
  });
});
