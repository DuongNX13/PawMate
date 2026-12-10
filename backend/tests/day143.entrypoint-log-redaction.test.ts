import type { FastifyServerOptions } from 'fastify';

// D143 drill found exact GPS in container logs: index.ts built its own logger
// and skipped the Day 140 redacting serializer that only the tests used.
const buildApp = jest.fn();

jest.mock('../src/app', () => ({ buildApp }));
jest.mock('../src/config/env', () => ({
  ConfigError: class ConfigError extends Error {},
  loadEnv: () => ({ logLevel: 'info', port: 0, host: '127.0.0.1' }),
}));

type ReqSerializer = (request: { method: string; url: string }) => { url: string };

describe('Day 143 production entrypoint logger', () => {
  it('starts the server with the redacting request serializer', async () => {
    buildApp.mockReturnValue({
      listen: jest.fn().mockResolvedValue(undefined),
      close: jest.fn(),
      log: { info: jest.fn() },
    });

    await jest.isolateModulesAsync(async () => {
      await import('../src/index');
    });
    await new Promise((resolve) => {
      setImmediate(resolve);
    });

    const options = buildApp.mock.calls[0][0] as FastifyServerOptions;
    const logger = options.logger as { serializers?: { req?: ReqSerializer } };
    const serialized = logger.serializers?.req?.({
      method: 'GET',
      url: '/vets/nearby?lat=10.7769123&lng=106.7009123&limit=5',
    });

    expect(serialized?.url).toContain('limit=5');
    expect(serialized?.url).not.toContain('10.7769123');
    expect(serialized?.url).not.toContain('106.7009123');
  });
});

describe('Day 143 runtime identity log', () => {
  it('logs the process uid and node version once the server listens', async () => {
    const info = jest.fn();
    buildApp.mockReset();
    buildApp.mockReturnValue({
      listen: jest.fn().mockResolvedValue(undefined),
      close: jest.fn(),
      log: { info },
    });

    await jest.isolateModulesAsync(async () => {
      await import('../src/index');
    });
    await new Promise((resolve) => {
      setImmediate(resolve);
    });

    expect(info).toHaveBeenCalledWith(
      { runtimeUid: process.getuid?.() ?? null, nodeVersion: process.version },
      'runtime identity',
    );
  });
});
