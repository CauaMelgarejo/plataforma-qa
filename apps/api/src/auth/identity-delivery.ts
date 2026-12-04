import { setImmediate } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';
import { lstat, readdir, realpath, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, sep } from 'node:path';
import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { authOrigin, configuredNumber } from './auth-settings';

export type IdentityMessage = {
  kind: 'invitation' | 'password-reset';
  recipient: string;
  token: string;
};

@Injectable()
export class IdentityDelivery implements OnModuleDestroy {
  private readonly pending = new Set<Promise<void>>();
  private tail = Promise.resolve();

  enqueue(action: () => Promise<void>) {
    if (
      this.pending.size >= configuredNumber('AUTH_DELIVERY_QUEUE_MAX', 32, 256)
    )
      return false;
    const task = this.tail
      .then(async () => {
        await setImmediate();
        await action();
      })
      .catch(() => {
        // Response has already been accepted. Persisted deliveries track failures separately.
      });
    this.tail = task;
    this.pending.add(task);
    void task.then(() => this.pending.delete(task));
    return true;
  }

  async capture({ kind, recipient, token }: IdentityMessage) {
    try {
      if (process.env.NODE_ENV === 'production') return 'FAILED' as const;
      if (!/@[^@]+\.(?:invalid|test)$/i.test(recipient))
        return 'FAILED' as const;
      const configured = process.env.AUTH_CAPTURE_DIR ?? '';
      if (!isAbsolute(configured)) return 'FAILED' as const;
      const stat = await lstat(configured);
      const directory = await realpath(configured);
      const relation = relative(await realpath(tmpdir()), directory);
      if (
        !stat.isDirectory() ||
        !relation ||
        relation === '..' ||
        relation.startsWith('..' + sep) ||
        isAbsolute(relation) ||
        (process.platform !== 'win32' && (stat.mode & 0o077) !== 0)
      ) {
        return 'FAILED' as const;
      }
      const entries = await readdir(directory);
      if (
        entries.filter((entry) => /^qa-identity-[a-f0-9-]+\.json$/.test(entry))
          .length >= 100
      ) {
        return 'FAILED' as const;
      }
      const link = new URL(
        kind === 'invitation' ? '/convite' : '/redefinir-senha',
        authOrigin(),
      );
      link.hash = new URLSearchParams({ token }).toString();
      // This adapter writes only to the operator-provided private local mailbox. No SMTP.
      await writeFile(
        join(directory, 'qa-identity-' + randomUUID() + '.json'),
        JSON.stringify({ kind, recipient, link: link.toString() }),
        { flag: 'wx', mode: 0o600 },
      );
      return 'SENT' as const;
    } catch {
      return 'FAILED' as const;
    }
  }

  async onModuleDestroy() {
    await this.tail;
  }
}
