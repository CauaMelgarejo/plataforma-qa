import { createHash } from 'node:crypto';
import { mkdtemp, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  acceptsPassword,
  AccountSecurity,
  normalizeEmail,
} from './account-security';

const allFixtures = new Set<string>();
const fixtureFiles = new Set<string>();
const synthetic = 'Ficticio-Validacao47!';
const hash = (value: string | Buffer, algorithm = 'sha256') =>
  createHash(algorithm).update(value).digest('hex');

async function corpusFixture(
  password: string,
  entries: Buffer,
  pinnedEntries = entries,
) {
  const base = await mkdtemp(join(tmpdir(), 'qa-security-corpus-'));
  allFixtures.add(base);
  const prefix = hash(password, 'sha1').slice(0, 3);
  const shards = Object.fromEntries(
    Array.from({ length: 4096 }, (_, index) => [
      index.toString(16).padStart(3, '0'),
      { records: 0, sha256: hash('') },
    ]),
  );
  shards[prefix] = {
    records: pinnedEntries.length / 20,
    sha256: hash(pinnedEntries),
  };
  const manifest = JSON.stringify({
    version: 'ficticia-01',
    format: 'qa-sha1-pack-v1',
    shards,
  });
  const manifestPath = join(base, 'manifest.json');
  const shardPath = join(base, prefix + '.bin');
  fixtureFiles.add(manifestPath);
  fixtureFiles.add(shardPath);
  await writeFile(manifestPath, manifest);
  await writeFile(shardPath, entries);
  vi.stubEnv('AUTH_CORPUS_MANIFEST', manifestPath);
  vi.stubEnv('AUTH_CORPUS_MANIFEST_SHA256', hash(manifest));
  return shardPath;
}

afterEach(async () => {
  vi.unstubAllEnvs();
  for (const file of fixtureFiles) await unlink(file).catch(() => undefined);
  for (const directory of allFixtures) await rmdir(directory);
  fixtureFiles.clear();
  allFixtures.clear();
});

describe('política de senha e base offline', () => {
  it('preserva a senha com espaços e aceita composição Unicode; recusa caracteres de controle e surrogates soltos', () => {
    expect(acceptsPassword('Árvores1❄')).toBe(true);
    expect(acceptsPassword(' Xxxxxx1! ')).toBe(true);
    expect(acceptsPassword('Árvore1\u0000!')).toBe(false);
    expect(acceptsPassword('Árvore1\uD800!')).toBe(false);
    expect(acceptsPassword('Abcde1!')).toBe(false);
    expect(acceptsPassword('A' + 'a'.repeat(125) + '1!')).toBe(true);
    expect(acceptsPassword('A' + 'a'.repeat(126) + '1!')).toBe(false);
    expect(normalizeEmail(' PESSOA@EXAMPLE.TEST ')).toBe('pessoa@example.test');
  });

  it('recusa senha presente no shard fictício verificado', async () => {
    await corpusFixture(synthetic, Buffer.from(hash(synthetic, 'sha1'), 'hex'));
    await expect(
      new AccountSecurity().hashNewPassword(synthetic),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('não cria uma credencial quando o shard foi modificado ou removido', async () => {
    const validRecord = Buffer.from(hash(synthetic, 'sha1'), 'hex');
    const alteredRecord = Buffer.from(validRecord);
    alteredRecord[19] = alteredRecord[19]! ^ 1;
    const path = await corpusFixture(synthetic, alteredRecord, validRecord);
    const security = new AccountSecurity();
    await expect(security.hashNewPassword(synthetic)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    await unlink(path);
    await expect(security.hashNewPassword(synthetic)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('recusa arquivo com ordenação ou prefixo incorreto mesmo quando seu digest confere', async () => {
    const record = Buffer.from(hash(synthetic, 'sha1'), 'hex');
    const larger = Buffer.from(record);
    larger.fill(255, 2);
    expect(Buffer.compare(larger, record)).toBeGreaterThan(0);
    await corpusFixture(synthetic, Buffer.concat([larger, record]));
    await expect(
      new AccountSecurity().hashNewPassword(synthetic),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('Argon2id autentica senha existente mesmo sem base, com salt aleatório e sem SHA-1 no registro', async () => {
    await corpusFixture(synthetic, Buffer.alloc(0));
    const service = new AccountSecurity();
    const established = await service.hashNewPassword(synthetic);
    vi.stubEnv('AUTH_CORPUS_MANIFEST', '');
    expect(established).toMatch(/^\$argon2id\$v=19\$m=65536,t=3,p=4\$/);
    expect(established).not.toContain(synthetic);
    expect((await service.verifyPassword(synthetic, established)).valid).toBe(
      true,
    );
    expect(
      (await service.verifyPassword('Diferente$56', established)).valid,
    ).toBe(false);
    await expect(service.hashNewPassword(synthetic)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
