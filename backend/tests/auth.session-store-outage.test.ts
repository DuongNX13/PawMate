import type Redis from 'ioredis';

import { RedisAuthSessionStore } from '../src/repositories/redis-auth-session-store';
import { createAuthService } from '../src/services/auth/auth-service';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const EMAIL = 'outage@pawmate.test';
const PASSWORD = 'Password1!';
const OUTAGE = { code: 'AUTH_021', statusCode: 503, retryAfterSeconds: 2 };

// Holds one session record, like Redis does, and can lose its connection.
const createFakeRedis = () => {
  const values = new Map<string, string>();
  let online = true;
  const guard = () => {
    if (!online) throw new Error('connect ECONNREFUSED');
  };
  const redis = {
    get: async (key: string) => {
      guard();
      return values.get(key) ?? null;
    },
    zrange: async () => {
      guard();
      return [];
    },
    eval: async (_script: string, keyCount: number, ...args: string[]) => {
      guard();
      const sessionJson = args
        .slice(keyCount)
        .find((value) => value.startsWith('{'));
      if (sessionJson) values.set(args[0], sessionJson);
      return 1;
    },
  };
  return {
    redis: redis as unknown as Redis,
    setOnline: (value: boolean) => {
      online = value;
    },
    loseData: () => values.clear(),
  };
};

const signIn = async () => {
  const fake = createFakeRedis();
  const service = createAuthService({
    config: buildTestConfig(),
    sessionStore: new RedisAuthSessionStore(fake.redis),
  });
  const registered = await service.register({
    email: EMAIL,
    password: PASSWORD,
  });
  await service.markEmailVerified(registered.userId);
  const session = await service.login({ email: EMAIL, password: PASSWORD });
  return { fake, service, session };
};

describe('session store outage', () => {
  it('reports a temporary failure instead of a rejected session', async () => {
    const { fake, service, session } = await signIn();
    fake.setOnline(false);

    await expect(
      service.verifyAccessToken(session.accessToken),
    ).rejects.toMatchObject(OUTAGE);
    await expect(
      service.refresh({ refreshToken: session.refreshToken }),
    ).rejects.toMatchObject(OUTAGE);
    await expect(
      service.login({ email: EMAIL, password: PASSWORD }),
    ).rejects.toMatchObject(OUTAGE);
    await expect(
      service.logout({ refreshToken: session.refreshToken }),
    ).rejects.toMatchObject(OUTAGE);
  });

  it('accepts the same session once the store is back', async () => {
    const { fake, service, session } = await signIn();
    fake.setOnline(false);
    await service.verifyAccessToken(session.accessToken).catch(() => undefined);
    fake.setOnline(true);

    await expect(
      service.verifyAccessToken(session.accessToken),
    ).resolves.toMatchObject({ email: EMAIL });
    await expect(
      service.refresh({ refreshToken: session.refreshToken }),
    ).resolves.toHaveProperty('accessToken');
  });

  it('still rejects a session the store no longer knows', async () => {
    const { fake, service, session } = await signIn();
    fake.loseData();

    await expect(
      service.verifyAccessToken(session.accessToken),
    ).rejects.toMatchObject({ code: 'AUTH_013', statusCode: 401 });
  });
});
