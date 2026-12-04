import { ConflictException } from '@nestjs/common';
import { config as loadDotenv } from 'dotenv';
import { createHash } from 'node:crypto';
import { hostname, userInfo } from 'node:os';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { z } from 'zod';
import { AccountSecurity, normalizeEmail } from '../auth/account-security';
import { createPostgresClient } from '../database/postgres';
import { createInitialAdministrator } from './initial-administrator';

function readLocalContext(environment: NodeJS.ProcessEnv) {
  const operator = userInfo().username.normalize('NFC');
  const normalizeOperator = (name: string) =>
    process.platform === 'win32' ? name.toLowerCase() : name;
  const allowed = environment.AUTH_BOOTSTRAP_OPERATORS?.split(',').map((name) =>
    normalizeOperator(name.trim().normalize('NFC')),
  );
  const url = URL.parse(environment.DATABASE_URL ?? '');
  if (
    !process.stdin.isTTY ||
    !process.stdout.isTTY ||
    process.argv.length !== 2 ||
    !['development', 'test'].includes(environment.NODE_ENV ?? '') ||
    !allowed?.includes(normalizeOperator(operator)) ||
    !url ||
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !['127.0.0.1', '[::1]'].includes(url.hostname) ||
    !url.username ||
    !/^\/[a-z][a-z0-9_]*$/.test(url.pathname) ||
    url.search ||
    url.hash ||
    environment.AUTH_BOOTSTRAP_DATABASE !== url.pathname.slice(1)
  ) {
    throw new Error('Contexto local não autorizado.');
  }

  const operatorId = createHash('sha256')
    .update(hostname())
    .update('\0')
    .update(normalizeOperator(operator))
    .digest('hex');
  return { connection: url.toString(), operatorId };
}

async function readIdentity() {
  let muted = false;
  const output = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      if (!muted) process.stdout.write(chunk);
      callback();
    },
  });
  const terminal = createInterface({
    input: process.stdin,
    output,
    terminal: true,
    historySize: 0,
  });
  const controller = new AbortController();
  terminal.on('SIGINT', () => controller.abort());
  const read = (message: string) =>
    terminal.question(message, { signal: controller.signal });
  const readSecret = async (prompt: string) => {
    process.stdout.write(prompt);
    muted = true;
    try {
      return await read('');
    } finally {
      muted = false;
      process.stdout.write('\n');
    }
  };

  try {
    const email = z
      .email()
      .max(254)
      .parse((await read('E-mail: ')).trim());
    const displayName = z
      .string()
      .trim()
      .min(1)
      .max(120)
      .parse(await read('Nome de exibição: '));
    const password = await readSecret('Senha: ');
    if (password !== (await readSecret('Confirmação da senha: '))) {
      throw new Error('Credencial não confirmada.');
    }
    return { email, displayName, password };
  } finally {
    terminal.close();
    output.end();
  }
}

async function run() {
  loadDotenv({ quiet: true });
  const { connection, operatorId } = readLocalContext(process.env);
  const { email, displayName, password } = await readIdentity();
  const passwordHash = await new AccountSecurity().hashNewPassword(password);
  const database = createPostgresClient(connection);
  try {
    await createInitialAdministrator(database, {
      email,
      emailNormalized: normalizeEmail(email),
      displayName,
      passwordHash,
      operatorId,
    });
    process.stdout.write('Administrador inicial criado.\n');
  } finally {
    await database.$disconnect();
  }
}

void run().catch((error: unknown) => {
  process.stderr.write(
    error instanceof ConflictException
      ? 'Inicialização recusada: administrador já registrado ou conta indisponível.\n'
      : 'A inicialização local não pôde ser confirmada. Confira ambiente, entrada e política de senha.\n',
  );
  process.exitCode = 1;
});
