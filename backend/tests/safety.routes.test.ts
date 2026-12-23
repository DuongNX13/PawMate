import { randomUUID } from 'node:crypto';

import { buildApp } from '../src/app';
import {
  type SafetyRepository,
  type SafetyTarget,
} from '../src/features/safety/persistence/safety-repository';
import { createSafetyService } from '../src/services/safety/safety-service';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const EMAIL = 'owner@example.test';
const PASSWORD = 'OldPass123';
const OTHER_USER = randomUUID();
const TARGET: SafetyTarget = { type: 'rescue_comment', id: randomUUID() };

const setup = async (owner: 'other' | 'self' | 'missing' = 'other') => {
  let viewerId = '';
  const calls: Array<[string, unknown]> = [];
  const repository: SafetyRepository = {
    findTargetOwner: async () =>
      ({ other: OTHER_USER, self: viewerId, missing: undefined })[owner],
    addReport: async (report) => {
      calls.push(['report', report]);
    },
    addBlock: async (blocker, blocked) => {
      calls.push(['block', [blocker, blocked]]);
    },
    removeBlock: async (blocker, blocked) => {
      calls.push(['unblock', [blocker, blocked]]);
    },
    listBlocks: async () => [
      {
        userId: OTHER_USER,
        displayName: 'Nam',
        blockedAt: '2026-12-23T00:00:00.000Z',
      },
    ],
  };
  const app = buildApp(
    { logger: false },
    {
      config: buildTestConfig(),
      safetyService: createSafetyService({ repository }),
      emailVerificationGateway: {
        sendEmailVerification: async () => ({
          status: 'auto-verified' as const,
        }),
        verifyEmailToken: async () => ({ email: EMAIL }),
        resendEmailVerification: async () => undefined,
      },
    },
  );
  const payload = { email: EMAIL, password: PASSWORD };
  await app.inject({ method: 'POST', url: '/auth/register', payload });
  const login = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload,
  });
  const session = login.json().data ?? login.json();
  viewerId = session.user.id;
  const send = (
    method: 'GET' | 'POST' | 'DELETE',
    url: string,
    body?: Record<string, unknown>,
    signedIn = true,
  ) =>
    app.inject({
      method,
      url,
      headers: signedIn
        ? { authorization: `Bearer ${session.accessToken}` }
        : {},
      ...(body ? { payload: body } : {}),
    });
  return { app, send, calls, viewerId };
};

const report = (extra: Record<string, unknown> = {}) => ({
  targetType: TARGET.type,
  targetId: TARGET.id,
  reason: 'harassment',
  ...extra,
});

describe('Reporting content', () => {
  it('stores who reported whom, why and the trimmed note', async () => {
    const { app, send, calls, viewerId } = await setup();

    const response = await send('POST', '/reports', report({ note: '  xấu ' }));

    expect(response.statusCode).toBe(204);
    expect(calls).toEqual([
      [
        'report',
        {
          reporterUserId: viewerId,
          reportedUserId: OTHER_USER,
          target: TARGET,
          reason: 'harassment',
          note: 'xấu',
        },
      ],
    ]);
    await app.close();
  });

  it.each([
    ['unknown type', { targetType: 'pet' }],
    ['bad id', { targetId: 'x' }],
    ['unknown reason', { reason: 'boring' }],
    ['long note', { note: 'x'.repeat(501) }],
    ['non-text note', { note: 7 }],
  ])('rejects %s', async (_, extra) => {
    const { app, send, calls } = await setup();

    expect((await send('POST', '/reports', report(extra))).statusCode).toBe(
      400,
    );
    expect(calls).toEqual([]);
    await app.close();
  });

  it('answers 404 for content the viewer cannot see', async () => {
    const { app, send } = await setup('missing');

    const response = await send('POST', '/reports', report());

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('SAFETY_002');
    await app.close();
  });

  it('refuses to report your own content', async () => {
    const { app, send, calls } = await setup('self');

    expect((await send('POST', '/reports', report())).statusCode).toBe(409);
    expect(calls).toEqual([]);
    await app.close();
  });
});

describe('Blocking people', () => {
  const target = { targetType: TARGET.type, targetId: TARGET.id };

  it('blocks the author, lists them and unblocks', async () => {
    const { app, send, calls, viewerId } = await setup();

    expect((await send('POST', '/me/blocks', target)).statusCode).toBe(204);
    const list = await send('GET', '/me/blocks');
    expect(list.json().data).toEqual([
      {
        userId: OTHER_USER,
        displayName: 'Nam',
        blockedAt: '2026-12-23T00:00:00.000Z',
      },
    ]);
    const removed = await send('DELETE', `/me/blocks/${OTHER_USER}`);
    expect(removed.statusCode).toBe(204);
    expect(calls).toEqual([
      ['block', [viewerId, OTHER_USER]],
      ['unblock', [viewerId, OTHER_USER]],
    ]);
    await app.close();
  });

  it('refuses to block yourself or a malformed id', async () => {
    const { app, send, calls } = await setup('self');

    expect((await send('POST', '/me/blocks', target)).statusCode).toBe(409);
    expect((await send('DELETE', '/me/blocks/abc')).statusCode).toBe(400);
    expect(calls).toEqual([]);
    await app.close();
  });

  it.each([
    ['POST', '/reports'],
    ['POST', '/me/blocks'],
    ['GET', '/me/blocks'],
    ['DELETE', `/me/blocks/${OTHER_USER}`],
  ] as const)('needs a session for %s %s', async (method, url) => {
    const { app, send, calls } = await setup();

    const response = await send(
      method,
      url,
      method === 'POST' ? report() : undefined,
      false,
    );

    expect(response.statusCode).toBe(401);
    expect(calls).toEqual([]);
    await app.close();
  });
});
