import { buildApp } from './app';
import { ConfigError, loadEnv } from './config/env';
import { createLoggerOptions } from './infrastructure/logger-options';

const start = async () => {
  let app: ReturnType<typeof buildApp> | undefined;

  try {
    const config = loadEnv();
    app = buildApp(createLoggerOptions(config.logLevel), { config });
    await app.listen({ port: config.port, host: config.host });
    // The host runtime, not the repo Dockerfile, decides uid and Node version
    // on Render, so record what actually runs.
    app.log.info(
      { runtimeUid: process.getuid?.() ?? null, nodeVersion: process.version },
      'runtime identity',
    );
  } catch (error) {
    const code =
      error instanceof ConfigError ? error.code : 'STARTUP_FAILED';
    process.stderr.write(
      `${JSON.stringify({ level: 'fatal', code, message: 'PawMate backend startup failed.' })}\n`,
    );
    if (app) await app.close().catch(() => undefined);
    process.exitCode = 1;
  }
};

start();
