import { writeFile } from 'node:fs/promises';
import { createApiApp } from './create-api-app';
import { loadApiConfig } from './environment';
import { createOpenApiDocument } from './openapi';

async function exportOpenApi(): Promise<void> {
  const [path] = process.argv.slice(2);

  if (!path || process.argv.length !== 3) {
    throw new Error('Informe o caminho de saída do documento OpenAPI.');
  }

  const app = await createApiApp(loadApiConfig({ NODE_ENV: 'test' }));

  try {
    await app.init();
    const document = createOpenApiDocument(app);
    await writeFile(path, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  } finally {
    await app.close();
  }
}

void exportOpenApi().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : 'Falha na exportação OpenAPI.'}\n`,
  );
  process.exitCode = 1;
});
