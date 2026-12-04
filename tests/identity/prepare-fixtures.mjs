import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { isAbsolute, join } from 'node:path';

const databaseUrl = process.env.QA_IDENTITY_TEST_DATABASE_URL;
const root = process.env.QA_IDENTITY_FIXTURE_DIR;
const target =
  databaseUrl && URL.canParse(databaseUrl) ? new URL(databaseUrl) : null;
if (
  !target ||
  target.protocol !== 'postgresql:' ||
  target.hostname !== '127.0.0.1' ||
  !/^\/qa_identity_[0-9a-f]{12}$/.test(target.pathname) ||
  !root ||
  !isAbsolute(root)
) {
  throw new Error(
    'Fixtures exigem diretório absoluto e banco local descartável nomeado.',
  );
}

const require = createRequire(import.meta.url);
const {
  createPostgresClient,
} = require('../../apps/api/dist/database/postgres.js');
const {
  createInitialAdministrator,
} = require('../../apps/api/dist/administration/initial-administrator.js');
const {
  AccountSecurity,
} = require('../../apps/api/dist/auth/account-security.js');
const { digest } = require('../../apps/api/dist/auth/auth-settings.js');
const corpus = join(root, 'corpus');
await mkdir(corpus);
await mkdir(join(root, 'delivery'), { mode: 0o700 });

const blocked = createHash('sha1').update('FixtureComprometida!74').digest();
const blockedPrefix = blocked.toString('hex').slice(0, 3);
const shards = {};
for (let value = 0; value < 4096; value++) {
  const prefix = value.toString(16).padStart(3, '0');
  const buffer = prefix === blockedPrefix ? blocked : Buffer.alloc(0);
  shards[prefix] = {
    records: buffer.byteLength / 20,
    sha256: createHash('sha256').update(buffer).digest('hex'),
  };
  await writeFile(join(corpus, prefix + '.bin'), buffer, { flag: 'wx' });
}
const manifest = Buffer.from(
  JSON.stringify({ version: 'fixture-qa', format: 'qa-sha1-pack-v1', shards }),
);
process.env.AUTH_CORPUS_MANIFEST = join(corpus, 'manifest.json');
process.env.AUTH_CORPUS_MANIFEST_SHA256 = createHash('sha256')
  .update(manifest)
  .digest('hex');
await writeFile(process.env.AUTH_CORPUS_MANIFEST, manifest, { flag: 'wx' });

const db = createPostgresClient(databaseUrl);
try {
  const security = new AccountSecurity();
  const email = 'qa-admin@example.invalid';
  await createInitialAdministrator(db, {
    email,
    emailNormalized: email,
    displayName: 'Administrador sintético',
    passwordHash: await security.hashNewPassword('Amostra-Adm!42'),
    operatorId: 'fixture-e2e-local',
  });
  const passwordHash = await security.hashNewPassword('CargaSintetica!56');
  await db.user.createMany({
    data: Array.from({ length: 20 }, (_, index) => {
      const email = 'carga-qa-' + index + '@example.invalid';
      return {
        email,
        emailNormalized: email,
        displayName: 'Conta sintética de carga',
        passwordHash,
      };
    }),
  });
  const delegateEmail = 'delegado-qa@example.invalid';
  const delegate = await db.user.create({
    data: {
      email: delegateEmail,
      emailNormalized: delegateEmail,
      displayName: 'Emissor sintético',
      passwordHash: await security.hashNewPassword('DelegadoSintetico!56'),
    },
  });
  const administrator = await db.user.findUniqueOrThrow({
    where: { emailNormalized: email },
  });
  const issue = await db.permission.findUniqueOrThrow({
    where: { code: 'admin.invitations.issue' },
  });
  await db.userPermission.create({
    data: {
      userId: delegate.id,
      permissionId: issue.id,
      effect: 'ALLOW',
      setById: administrator.id,
    },
  });
  if (process.env.QA_IDENTITY_COMPLEMENTARY === '1') {
    const expiredAt = new Date(Date.now() - 60_000);
    await db.invitation.create({
      data: {
        email: 'expirado-auditoria@example.invalid',
        emailNormalized: 'expirado-auditoria@example.invalid',
        issuedById: administrator.id,
        tokenDigest: digest(
          'invitation',
          Buffer.alloc(32, 71).toString('base64url'),
        ),
        keyVersion: 1,
        createdAt: new Date(expiredAt.getTime() - 72 * 60 * 60 * 1000),
        expiresAt: expiredAt,
      },
    });
    const recoveryUser = await db.user.findUniqueOrThrow({
      where: { emailNormalized: 'carga-qa-19@example.invalid' },
    });
    await db.passwordResetToken.create({
      data: {
        userId: recoveryUser.id,
        tokenDigest: digest(
          'recovery',
          Buffer.alloc(32, 72).toString('base64url'),
        ),
        keyVersion: 1,
        createdAt: new Date(expiredAt.getTime() - 30 * 60 * 1000),
        expiresAt: expiredAt,
      },
    });
  }
} finally {
  await db.$disconnect();
}
