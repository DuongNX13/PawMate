import net from 'node:net';
import type { AddressInfo } from 'node:net';
import {
  blockOutboundConnections,
  createLocalApp,
  prepareLocalEnv,
} from '../scripts/dev-local-server';

const originalEnv = { ...process.env };

const connectError = (host: string) =>
  new Promise<string>((resolve) => {
    const socket = net.connect({ host, port: 9 });
    socket.on('error', (error) => resolve(error.message));
    socket.on('connect', () => {
      socket.destroy();
      resolve('connected');
    });
  });

describe('dev-local-server', () => {
  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('refuses to start in production', () => {
    expect(() => prepareLocalEnv({ NODE_ENV: 'production' }, [])).toThrow(
      /production/,
    );
  });

  it('blanks real values from the shell and from the env files', () => {
    const env: NodeJS.ProcessEnv = {
      NODE_ENV: 'development',
      HOST: '0.0.0.0',
      PORT: '3100',
      DATABASE_URL: 'postgres://real',
      SUPABASE_SERVICE_ROLE_KEY: 'real',
      PATH: 'keep',
    };

    prepareLocalEnv(env, ['REDIS_URL', 'SOME_NEW_PROVIDER_KEY']);

    expect(env).toMatchObject({
      HOST: '127.0.0.1',
      PORT: '3100',
      DATABASE_URL: '',
      REDIS_URL: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      SOME_NEW_PROVIDER_KEY: '',
      PATH: 'keep',
    });
    expect(env.AUTH_ACCESS_TOKEN_SECRET).toHaveLength(96);
    expect(env.AUTH_ACCESS_TOKEN_SECRET).not.toBe(
      env.AUTH_REFRESH_TOKEN_SECRET,
    );
  });

  it('blocks outside hosts, counts them and leaves this machine reachable', async () => {
    const guard = blockOutboundConnections();
    try {
      expect(await connectError('203.0.113.1')).toMatch(/blocked/);
      expect(await connectError('example.com')).toMatch(/blocked/);
      expect(await connectError('127.0.0.1')).not.toMatch(/blocked/);
      await expect(fetch('https://example.com')).rejects.toThrow();
      expect(guard.blockedHosts()).toEqual([
        '203.0.113.1',
        'example.com',
        'example.com',
      ]);
    } finally {
      guard.restore();
    }
  });

  it('registers, signs in and lists pets over a real local port', async () => {
    const guard = blockOutboundConnections();
    prepareLocalEnv(process.env, []);
    const app = await createLocalApp();
    try {
      await app.listen({ host: '127.0.0.1', port: 0 });
      const { address, port } = app.server.address() as AddressInfo;
      expect(address).toBe('127.0.0.1');
      const call = (path: string, body?: object, token?: string) =>
        fetch(`http://127.0.0.1:${port}${path}`, {
          method: body ? 'POST' : 'GET',
          headers: {
            ...(body ? { 'content-type': 'application/json' } : {}),
            ...(token ? { authorization: `Bearer ${token}` } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
      const account = {
        email: 'local-dev@pawmate.test',
        password: `Aa1!${process.pid}local`,
      };

      const registered = await call('/auth/register', {
        ...account,
        displayName: 'Local',
      });
      const signedIn = await call('/auth/login', account);
      const body = JSON.stringify(await signedIn.json());
      const token = /"accessToken":"([^"]+)"/.exec(body)?.[1];
      const pets = await call('/pets', undefined, token);

      const preferences = await call(
        '/me/notification-preferences',
        undefined,
        token,
      );

      expect([
        registered.status,
        signedIn.status,
        pets.status,
        preferences.status,
      ]).toEqual([201, 200, 200, 200]);
      expect(guard.blockedHosts()).toEqual([]);
    } finally {
      await app.close();
      guard.restore();
    }
  });
});
