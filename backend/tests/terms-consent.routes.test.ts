import { buildApp } from '../src/app';
import {
  ACTION_QUOTA_POLICIES,
  type ActionQuotaGuard,
} from '../src/security/distributed-action-quota';
import { CURRENT_TERMS_VERSION } from '../src/services/auth/terms';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const EMAIL = 'owner@example.test';
const PASSWORD = 'OldPass123';

const buildTermsApp = (actionQuotaGuard?: ActionQuotaGuard) =>
  buildApp(
    { logger: false },
    {
      config: buildTestConfig(),
      actionQuotaGuard,
      emailVerificationGateway: {
        sendEmailVerification: async () => ({
          status: 'auto-verified' as const,
        }),
        verifyEmailToken: async () => ({ email: EMAIL }),
        resendEmailVerification: async () => undefined,
      },
    },
  );

type App = ReturnType<typeof buildApp>;

const register = (app: App, extra: Record<string, unknown> = {}) =>
  app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email: EMAIL, password: PASSWORD, ...extra },
  });

const login = async (app: App) => {
  const response = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email: EMAIL, password: PASSWORD },
  });
  return (response.json().data ?? response.json()) as {
    accessToken: string;
    refreshToken: string;
    user: { pendingTermsVersion?: string };
  };
};

const accept = (app: App, version: unknown, accessToken?: string) =>
  app.inject({
    method: 'POST',
    url: '/me/terms',
    headers: accessToken ? { authorization: `Bearer ${accessToken}` } : {},
    payload: { version } as Record<string, unknown>,
  });

describe('Terms consent', () => {
  let app: App;

  beforeEach(() => {
    app = buildTermsApp();
  });

  afterEach(() => app.close());

  it('does not ask again when the terms were accepted at registration', async () => {
    const response = await register(app, {
      termsVersion: CURRENT_TERMS_VERSION,
    });

    expect(response.statusCode).toBe(201);
    expect((await login(app)).user.pendingTermsVersion).toBeUndefined();
  });

  it.each([undefined, '2020-01-01', 7])(
    'lets an app that sends %p register and asks for consent after login',
    async (termsVersion) => {
      const response = await register(app, { termsVersion });

      expect(response.statusCode).toBe(201);
      expect((await login(app)).user.pendingTermsVersion).toBe(
        CURRENT_TERMS_VERSION,
      );
    },
  );

  it('records consent and stops asking from the next refresh', async () => {
    await register(app);
    const session = await login(app);

    const accepted = await accept(
      app,
      CURRENT_TERMS_VERSION,
      session.accessToken,
    );
    const refreshed = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken: session.refreshToken },
    });

    expect(accepted.statusCode).toBe(204);
    const body = refreshed.json().data ?? refreshed.json();
    expect(body.user.pendingTermsVersion).toBeUndefined();
    expect((await login(app)).user.pendingTermsVersion).toBeUndefined();
  });

  it('refuses consent to terms that are not the current ones', async () => {
    await register(app);
    const { accessToken } = await login(app);

    const response = await accept(app, '2020-01-01', accessToken);

    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe('AUTH_019');
    expect((await login(app)).user.pendingTermsVersion).toBe(
      CURRENT_TERMS_VERSION,
    );
  });

  it('limits how often one account can send consent', async () => {
    const enforce = jest.fn().mockResolvedValue({
      allowed: true,
      remaining: 10,
      retryAfterSeconds: 60,
    });
    const limitedApp = buildTermsApp({
      enforce,
      bindLease: async () => undefined,
      cancelLease: async () => undefined,
      releaseLease: async () => undefined,
    });
    await register(limitedApp);
    const { accessToken } = await login(limitedApp);

    await accept(limitedApp, CURRENT_TERMS_VERSION, accessToken);
    await limitedApp.close();

    expect(enforce).toHaveBeenCalledWith({
      action: 'account.accept-terms',
      dimensions: { ip: '127.0.0.1', account: expect.any(String) },
    });
    expect(Object.keys(ACTION_QUOTA_POLICIES)).toContain(
      'account.accept-terms',
    );
  });

  it('refuses consent without a session or a version', async () => {
    await register(app);
    const { accessToken } = await login(app);

    expect((await accept(app, CURRENT_TERMS_VERSION)).statusCode).toBe(401);
    expect((await accept(app, undefined, accessToken)).statusCode).toBe(400);
  });
});
