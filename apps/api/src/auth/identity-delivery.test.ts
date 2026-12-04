import { mkdtemp, readFile, readdir, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { IdentityDelivery } from './identity-delivery';

it('isola a captura local de convites fictícios e recusa destinatário real', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'qa-auth-capture-'));
  vi.stubEnv('AUTH_CAPTURE_DIR', directory);
  vi.stubEnv('AUTH_ORIGIN', 'http://127.0.0.1:12345');
  vi.stubEnv('NODE_ENV', 'test');
  try {
    const delivery = new IdentityDelivery();
    const message = { kind: 'invitation' as const, token: 'token-ficticio' };
    await expect(
      delivery.capture({ ...message, recipient: 'qa@example.com' }),
    ).resolves.toBe('FAILED');
    await expect(
      delivery.capture({ ...message, recipient: 'qa@example.invalid' }),
    ).resolves.toBe('SENT');
    const entries = await readdir(directory);
    expect(entries).toHaveLength(1);
    const name = entries[0];
    if (!name) throw new Error('Captura local ausente.');
    const record = JSON.parse(await readFile(join(directory, name), 'utf8'));
    expect(record).toEqual({
      kind: 'invitation',
      recipient: 'qa@example.invalid',
      link: 'http://127.0.0.1:12345/convite#token=token-ficticio',
    });
  } finally {
    vi.unstubAllEnvs();
    const records = await readdir(directory);
    for (const record of records) await unlink(join(directory, record));
    await rmdir(directory);
  }
});
