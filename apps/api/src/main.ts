import { config as loadDotenv } from 'dotenv';
import { createApiApp } from './create-api-app';
import { InvalidApiConfigurationError, loadApiConfig } from './environment';

async function bootstrap(): Promise<void> {
  loadDotenv({ quiet: true });
  const config = loadApiConfig(process.env);
  const app = await createApiApp(config);
  app.enableShutdownHooks();

  try {
    await app.listen(config.port, config.host);
  } catch (error: unknown) {
    await app.close();
    throw error;
  }
}

void bootstrap().catch((error: unknown) => {
  const message =
    error instanceof InvalidApiConfigurationError
      ? error.message
      : 'Não foi possível iniciar a API. Confira a configuração e a porta de escuta.';
  process.stderr.write(`${JSON.stringify({ level: 'error', message })}\n`);
  process.exitCode = 1;
});
