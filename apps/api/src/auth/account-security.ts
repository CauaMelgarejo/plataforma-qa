import { argon2, createHash, randomBytes } from 'node:crypto';
import { open } from 'node:fs/promises';
import { dirname, isAbsolute, join } from 'node:path';
import {
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { z } from 'zod';
import { canonicalBase64, secureEqual } from './auth-settings';

const memory = 65536;
const passes = 3;
const parallelism = 4;
const digestSize = 20;
const maximumShardSize = 32 * 1024 * 1024;
const shardDefinition = z.strictObject({
  records: z
    .number()
    .int()
    .min(0)
    .max(Math.floor(maximumShardSize / digestSize)),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
const corpusSchema = z.strictObject({
  version: z.string().min(1).max(128),
  format: z.literal('qa-sha1-pack-v1'),
  shards: z
    .record(z.string().regex(/^[a-f0-9]{3}$/), shardDefinition)
    .refine((shards) => Object.keys(shards).length === 4096),
});

export const emailSchema = z
  .string()
  .max(254)
  .trim()
  .normalize()
  .pipe(z.email().max(254));
export function normalizeEmail(email: string) {
  const result = emailSchema.safeParse(email);
  if (!result.success) throw new UnprocessableEntityException();
  return result.data.toLowerCase().normalize();
}

function normalizedPassword(value: string) {
  if (Buffer.byteLength(value) > 1024 || /[\p{Cc}\uD800-\uDFFF]/u.test(value))
    return undefined;
  return value.normalize();
}

export function acceptsPassword(value: string): boolean {
  const normalized = normalizedPassword(value);
  if (normalized === undefined) return false;
  const length = Array.from(normalized).length;
  return (
    length >= 8 &&
    length <= 128 &&
    /\p{Lu}/u.test(normalized) &&
    /\p{Nd}/u.test(normalized) &&
    /[\p{P}\p{S}]/u.test(normalized)
  );
}

async function readBounded(path: string, max: number) {
  const file = await open(path, 'r');
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > max)
      throw new ServiceUnavailableException();
    const buffer = Buffer.alloc(stat.size + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const { bytesRead } = await file.read(
        buffer,
        offset,
        buffer.length - offset,
        null,
      );
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    if (offset !== stat.size) throw new ServiceUnavailableException();
    return buffer.subarray(0, stat.size);
  } finally {
    await file.close();
  }
}

async function compromised(password: string) {
  const path = process.env.AUTH_CORPUS_MANIFEST ?? '';
  const expected = process.env.AUTH_CORPUS_MANIFEST_SHA256 ?? '';
  if (!isAbsolute(path) || !/^[a-f0-9]{64}$/.test(expected))
    throw new ServiceUnavailableException();
  try {
    const manifestBytes = await readBounded(path, 1024 * 1024);
    if (createHash('sha256').update(manifestBytes).digest('hex') !== expected) {
      throw new ServiceUnavailableException();
    }
    const corpus = corpusSchema.parse(
      JSON.parse(manifestBytes.toString('utf8')),
    );
    const hash = createHash('sha1').update(password).digest();
    const prefix = hash.toString('hex').slice(0, 3);
    const shard = corpus.shards[prefix];
    if (!shard) throw new ServiceUnavailableException();
    const payload = await readBounded(
      join(dirname(path), prefix + '.bin'),
      shard.records * digestSize,
    );
    if (
      payload.length !== shard.records * digestSize ||
      createHash('sha256').update(payload).digest('hex') !== shard.sha256
    ) {
      throw new ServiceUnavailableException();
    }

    const expectedPrefix = Number.parseInt(prefix, 16);
    for (let start = 0; start < payload.length; start += digestSize) {
      const actualPrefix = payload.readUInt16BE(start) >>> 4;
      const current = payload.subarray(start, start + digestSize);
      if (
        actualPrefix !== expectedPrefix ||
        (start > 0 &&
          Buffer.compare(
            payload.subarray(start - digestSize, start),
            current,
          ) >= 0)
      ) {
        throw new ServiceUnavailableException();
      }
    }

    let left = 0;
    let right = shard.records;
    while (left < right) {
      const middle = left + Math.floor((right - left) / 2);
      const start = middle * digestSize;
      const compare = Buffer.compare(
        payload.subarray(start, start + digestSize),
        hash,
      );
      if (compare === 0) return true;
      if (compare < 0) left = middle + 1;
      else right = middle;
    }
    return false;
  } catch {
    throw new ServiceUnavailableException();
  }
}

function parsePhc(value: string) {
  const match =
    /^\$argon2id\$v=19\$m=(\d{1,6}),t=(\d{1,2}),p=(\d{1,2})\$([A-Za-z0-9+/]{22})\$([A-Za-z0-9+/]{43})$/.exec(
      value,
    );
  if (!match) return undefined;
  const [, rawMemory, rawPasses, rawParallelism, nonceText = '', tagText = ''] =
    match;
  const nonce = canonicalBase64(nonceText, 16, false);
  const tag = canonicalBase64(tagText, 32, false);
  const mem = Number(rawMemory);
  const count = Number(rawPasses);
  const lanes = Number(rawParallelism);
  if (
    !nonce ||
    !tag ||
    mem < 19456 ||
    mem > memory ||
    count < 2 ||
    count > passes ||
    lanes < 1 ||
    lanes > parallelism
  ) {
    return undefined;
  }
  return { nonce, tag, memory: mem, passes: count, parallelism: lanes };
}

@Injectable()
export class AccountSecurity {
  private active = 0;
  private readonly waiting: Array<() => void> = [];

  private async derive(
    message: string,
    nonce: Buffer,
    options = { memory, passes, parallelism },
  ) {
    if (this.active >= 4) {
      if (this.waiting.length >= 20) throw new ServiceUnavailableException();
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    } else this.active++;
    try {
      return await new Promise<Buffer>((resolve, reject) => {
        argon2(
          'argon2id',
          { message: Buffer.from(message), nonce, tagLength: 32, ...options },
          (error, result) =>
            error ? reject(new ServiceUnavailableException()) : resolve(result),
        );
      });
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.active--;
    }
  }

  async hashNewPassword(password: string) {
    if (!acceptsPassword(password)) throw new UnprocessableEntityException();
    const normalized = password.normalize();
    if (await compromised(normalized)) throw new UnprocessableEntityException();
    return this.hashEstablishedPassword(normalized);
  }

  async hashEstablishedPassword(normalized: string) {
    const nonce = randomBytes(16);
    const tag = await this.derive(normalized, nonce);
    const encode = (value: Buffer) =>
      value.toString('base64').replace(/=+$/, '');
    return ['$argon2id$v=19$m=65536,t=3,p=4', encode(nonce), encode(tag)].join(
      '$',
    );
  }

  async verifyPassword(password: string, stored?: string) {
    const normalized = normalizedPassword(password);
    const parsed = stored ? parsePhc(stored) : undefined;
    if (!parsed || normalized === undefined) {
      await this.derive(
        normalized ?? 'entrada não utilizável',
        Buffer.from('qa-dummy-salt-v1'),
      );
      return { valid: false, upgradedHash: undefined };
    }
    const tag = await this.derive(normalized, parsed.nonce, {
      memory: parsed.memory,
      passes: parsed.passes,
      parallelism: parsed.parallelism,
    });
    const valid = secureEqual(tag, parsed.tag);
    const needsRehash =
      parsed.memory !== memory ||
      parsed.passes !== passes ||
      parsed.parallelism !== parallelism;
    return {
      valid,
      upgradedHash:
        valid && needsRehash
          ? await this.hashEstablishedPassword(normalized)
          : undefined,
    };
  }
}
