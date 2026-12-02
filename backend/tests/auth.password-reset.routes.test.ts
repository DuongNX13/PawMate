import { buildApp } from '../src/app';
import { AppError } from '../src/errors/app-error';
import {
  AUTH_ERROR_CODES,
  SECURITY_ERROR_CODES,
} from '../src/errors/error-codes';
import { type ActionQuotaGuard } from '../src/security/distributed-action-quota';
import { type PasswordRecoveryGateway } from '../src/services/auth/auth-service';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const OWNER_EMAIL = 'owner@example.test';

const leaseMethods = {
  bindLease: async () => undefined,
  cancelLease: async () => undefined,
  releaseLease: async () => undefined,
};

const allowAll = (): ActionQuotaGuard => ({
  ...leaseMethods,
  enforce: jest.fn().mockResolvedValue({
    allowed: true,
    remaining: 10,
    retryAfterSeconds: 60,
  }),
});

const buildRecoveryGateway = (): jest.Mocked<PasswordRecoveryGateway> => ({
  sendPasswordReset: jest.fn().mockResolvedValue(undefined),
  verifyPasswordResetToken: jest
    .fn()
    .mockResolvedValue({ email: OWNER_EMAIL, providerUserId: 'sb-1' }),
  updateProviderPassword: jest.fn().mockResolvedValue(undefined),
});

const buildResetApp = (
  guard: ActionQuotaGuard,
  passwordRecoveryGateway: PasswordRecoveryGateway,
) =>
  buildApp(
    { logger: false },
    {
      config: buildTestConfig(),
      actionQuotaGuard: guard,
      passwordRecoveryGateway,
      emailVerificationGateway: {
        sendEmailVerification: async () => ({
          status: 'verification-email-sent' as const,
        }),
        verifyEmailToken: async () => ({ email: OWNER_EMAIL }),
        resendEmailVerification: async () => undefined,
      },
    },
  );

const registerOwner = (app: ReturnType<typeof buildApp>) =>
  app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email: OWNER_EMAIL, password: 'OldPass123' },
  });

describe('Password reset routes', () => {
  it('answers forgot-password with the generic message under its own quota', async () => {
    const guard = allowAll();
    const gateway = buildRecoveryGateway();
    const app = buildResetApp(guard, gateway);
    await registerOwner(app);

    const response = await app.inject({
      method: 'POST',
      url: '/auth/forgot-password',
      payload: { email: OWNER_EMAIL },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      message:
        'Neu email co tai khoan PawMate, ma dat lai mat khau da duoc gui.',
      resendAvailableAt: expect.any(String),
    });
    expect(guard.enforce).toHaveBeenCalledWith({
      action: 'auth.forgot',
      dimensions: { ip: '127.0.0.1', account: OWNER_EMAIL },
    });
    expect(guard.enforce).toHaveBeenCalledWith({
      action: 'provider.email',
      dimensions: { account: OWNER_EMAIL },
    });
    expect(gateway.sendPasswordReset).toHaveBeenCalledTimes(1);
    await app.close();
  });

  it('resets the password with a valid code under its own quota', async () => {
    const guard = allowAll();
    const app = buildResetApp(guard, buildRecoveryGateway());
    await registerOwner(app);

    const response = await app.inject({
      method: 'POST',
      url: '/auth/reset-password',
      payload: { email: OWNER_EMAIL, token: '123456', password: 'NewPass123' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      message: 'Da dat lai mat khau. Hay dang nhap bang mat khau moi.',
    });
    expect(guard.enforce).toHaveBeenCalledWith({
      action: 'auth.reset',
      dimensions: { ip: '127.0.0.1', account: OWNER_EMAIL },
    });

    const login = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: OWNER_EMAIL, password: 'NewPass123' },
    });
    expect(login.statusCode).toBe(200);
    await app.close();
  });

  it('returns 400 with the token error for a wrong code', async () => {
    const gateway = buildRecoveryGateway();
    gateway.verifyPasswordResetToken.mockRejectedValue(
      new AppError(
        AUTH_ERROR_CODES.invalidVerificationToken,
        'Ma dat lai khong dung.',
        400,
        'token',
      ),
    );
    const app = buildResetApp(allowAll(), gateway);
    await registerOwner(app);

    const response = await app.inject({
      method: 'POST',
      url: '/auth/reset-password',
      payload: { email: OWNER_EMAIL, token: '000000', password: 'NewPass123' },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      success: false,
      error: { code: AUTH_ERROR_CODES.invalidVerificationToken },
    });
    await app.close();
  });

  it('rejects bodies with missing or non-string fields before any side effect', async () => {
    const guard = allowAll();
    const gateway = buildRecoveryGateway();
    const app = buildResetApp(guard, gateway);

    const forgot = await app.inject({
      method: 'POST',
      url: '/auth/forgot-password',
      payload: {},
    });
    const reset = await app.inject({
      method: 'POST',
      url: '/auth/reset-password',
      payload: { email: OWNER_EMAIL, token: 123456 },
    });

    expect(forgot.statusCode).toBe(400);
    expect(reset.statusCode).toBe(400);
    expect(guard.enforce).not.toHaveBeenCalled();
    expect(gateway.sendPasswordReset).not.toHaveBeenCalled();
    expect(gateway.verifyPasswordResetToken).not.toHaveBeenCalled();
    await app.close();
  });

  it('returns 429 with Retry-After when the forgot-password quota is spent', async () => {
    const gateway = buildRecoveryGateway();
    const guard: ActionQuotaGuard = {
      ...leaseMethods,
      enforce: jest
        .fn()
        .mockRejectedValue(
          new AppError(
            SECURITY_ERROR_CODES.rateLimited,
            'Ban da thao tac qua nhanh. Vui long thu lai sau.',
            429,
            undefined,
            45,
          ),
        ),
    };
    const app = buildResetApp(guard, gateway);

    const response = await app.inject({
      method: 'POST',
      url: '/auth/forgot-password',
      payload: { email: OWNER_EMAIL },
    });

    expect(response.statusCode).toBe(429);
    expect(response.headers['retry-after']).toBe('45');
    expect(response.body).not.toContain(OWNER_EMAIL);
    expect(gateway.sendPasswordReset).not.toHaveBeenCalled();
    await app.close();
  });
});
