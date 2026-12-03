import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';

const mode = process.argv[2];
if (!['--write', '--check'].includes(mode)) {
  throw new Error('Use --write ou --check para sincronizar os contratos.');
}

const tempDirectory = await mkdtemp(join(tmpdir(), 'qa-openapi-'));
const exportedPath = join(tempDirectory, 'openapi.json');
try {
  const exporter = fileURLToPath(
    new URL('../apps/api/dist/export-openapi.js', import.meta.url),
  );
  execFileSync(process.execPath, [exporter, exportedPath], {
    stdio: 'inherit',
    cwd: tempDirectory,
  });
  const document = JSON.parse(await readFile(exportedPath, 'utf8'));
  const spec = JSON.stringify(document, null, 2) + '\n';
  const types = astToString(await openapiTS(document));
  const artifacts = [
    [new URL('../packages/contracts/openapi.json', import.meta.url), spec],
    [
      new URL(
        '../packages/contracts/src/openapi.generated.ts',
        import.meta.url,
      ),
      types,
    ],
  ];
  for (const [path, contents] of artifacts) {
    if (mode === '--write') {
      await writeFile(path, contents, 'utf8');
    } else {
      const existing = await readFile(path, 'utf8');
      if (existing.replaceAll('\r\n', '\n') !== contents) {
        throw new Error(
          'Contrato desatualizado. Execute pnpm contracts:generate.',
        );
      }
    }
  }
} finally {
  await rm(exportedPath, { force: true });
  await rm(tempDirectory, { recursive: true });
}
