import { buildApp } from '../src/app';
import { type ActionQuotaGuard } from '../src/security/distributed-action-quota';
import { createQuotaProtectedAccountDeletionGateway } from '../src/security/quota-account-deletion-gateway';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const EMAIL = 'owner@example.test';

const allowAll = (): ActionQuotaGuard => ({
  bindLease: async () => undefined,
  cancelLease: async () => undefined,
  releaseLease: async () => undefined,
  enforce: jest.fn().mockResolvedValue({
    allowed: true,
    remaining: 10,
    retryAfterSeconds: 60,
  }),
});

const setup = () => {
  const guard = allowAll();
  const service = {
    requestCode: jest.fn().mockResolvedValue({ message: 'sent' }),
    confirm: jest.fn().mockResolvedValue({ message: 'deleted' }),
  };
  const app = buildApp(
    { logger: false },
    {
      config: buildTestConfig(),
      actionQuotaGuard: guard,
      accountDeletionService: service,
    },
  );
  return { app, guard, service };
};

describe('Account deletion routes', () => {
  it('requests a code under its own quota', async () => {
    const { app, guard, service } = setup();
    const response = await app.inject({
      method: 'POST',
      url: '/account/deletion/code',
      payload: { email: EMAIL },
    });
    await app.close();
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ message: 'sent' });
    expect(guard.enforce).toHaveBeenCalledWith({
      action: 'account.delete-code',
      dimensions: { ip: '127.0.0.1', account: EMAIL },
    });
    expect(service.requestCode).toHaveBeenCalledWith({ email: EMAIL });
  });

  it('confirms with the code under its own quota', async () => {
    const { app, guard, service } = setup();
    const payload = { email: EMAIL, token: '123456' };
    const response = await app.inject({
      method: 'POST',
      url: '/account/deletion/confirm',
      payload,
    });
    await app.close();
    expect(response.statusCode).toBe(200);
    expect(guard.enforce).toHaveBeenCalledWith({
      action: 'account.delete-confirm',
      dimensions: { ip: '127.0.0.1', account: EMAIL },
    });
    expect(service.confirm).toHaveBeenCalledWith(payload);
  });

  it.each([
    ['/account/deletion/code', {}],
    ['/account/deletion/code', { email: 'x'.repeat(321) }],
    ['/account/deletion/confirm', { email: EMAIL }],
    ['/account/deletion/confirm', { email: EMAIL, token: '1'.repeat(33) }],
  ])('rejects a bad body on %s', async (url, payload) => {
    const { app, service } = setup();
    const response = await app.inject({ method: 'POST', url, payload });
    await app.close();
    expect(response.statusCode).toBe(400);
    expect(service.requestCode).not.toHaveBeenCalled();
    expect(service.confirm).not.toHaveBeenCalled();
  });

  it('answers 503 when accounts are not stored in a database', async () => {
    const app = buildApp({ logger: false }, { config: buildTestConfig() });
    const response = await app.inject({
      method: 'POST',
      url: '/account/deletion/code',
      payload: { email: EMAIL },
    });
    await app.close();
    expect(response.statusCode).toBe(503);
  });
});

describe('Account deletion email quota', () => {
  it('counts a code against the shared email budget before sending', async () => {
    const guard = allowAll();
    const gateway = { sendCode: jest.fn(), verifyCode: jest.fn() };
    (guard.enforce as jest.Mock).mockRejectedValue(new Error('over quota'));
    await expect(
      createQuotaProtectedAccountDeletionGateway(gateway, guard).sendCode({
        email: EMAIL,
      }),
    ).rejects.toThrow('over quota');
    expect(guard.enforce).toHaveBeenCalledWith({
      action: 'provider.email',
      dimensions: { account: EMAIL },
    });
    expect(gateway.sendCode).not.toHaveBeenCalled();
  });

  it('stops waiting for a provider that never answers', async () => {
    const never = () => new Promise<never>(() => {});
    const gateway = createQuotaProtectedAccountDeletionGateway(
      { sendCode: never, verifyCode: never },
      allowAll(),
      10,
    );
    await expect(gateway.sendCode({ email: EMAIL })).rejects.toMatchObject({
      statusCode: 503,
    });
    await expect(
      gateway.verifyCode({ email: EMAIL, token: '1' }),
    ).rejects.toMatchObject({ statusCode: 503 });
  });
});
