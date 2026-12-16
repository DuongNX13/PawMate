import { type AppConfig } from '../src/config/env';
import { AUTH_ERROR_CODES } from '../src/errors/error-codes';
import { createSupabasePasswordRecoveryGateway } from '../src/integrations/supabase-password-recovery-gateway';
import { createQuotaProtectedPasswordRecoveryGateway } from '../src/security/quota-password-recovery-gateway';
import { type PasswordRecoveryGateway } from '../src/services/auth/auth-service';

const buildConfig = (): AppConfig =>
  ({
    appName: 'PawMate Backend',
    nodeEnv: 'development',
    supabaseUrl: 'https://example.supabase.co/',
    supabaseAnonKey: 'sb_publishable_test',
  }) as AppConfig;

const buildAuthClient = (overrides: Record<string, unknown> = {}) => ({
  resetPasswordForEmail: jest.fn().mockResolvedValue({ data: {}, error: null }),
  verifyOtp: jest.fn().mockResolvedValue({
    data: { user: { id: 'sb-1', email: 'Owner@PawMate.test' } },
    error: null,
  }),
  ...overrides,
});

const buildAdminClient = (
  updateUserById = jest
    .fn()
    .mockResolvedValue({ data: { user: { id: 'sb-1' } }, error: null }),
) => ({ auth: { admin: { updateUserById } } });

describe('Supabase password recovery gateway', () => {
  it('asks Supabase to send a recovery code to the email', async () => {
    const authClient = buildAuthClient();
    const gateway = createSupabasePasswordRecoveryGateway(buildConfig(), {
      authClient: authClient as never,
    });

    await gateway?.sendPasswordReset({ email: 'owner@pawmate.test' });

    expect(authClient.resetPasswordForEmail).toHaveBeenCalledTimes(1);
    expect(authClient.resetPasswordForEmail).toHaveBeenCalledWith(
      'owner@pawmate.test',
    );
  });

  it('reports an unavailable provider when Supabase rejects the send', async () => {
    const gateway = createSupabasePasswordRecoveryGateway(buildConfig(), {
      authClient: buildAuthClient({
        resetPasswordForEmail: jest.fn().mockResolvedValue({
          data: null,
          error: { message: 'smtp down' },
        }),
      }) as never,
    });

    await expect(
      gateway?.sendPasswordReset({ email: 'owner@pawmate.test' }),
    ).rejects.toMatchObject({
      code: AUTH_ERROR_CODES.verificationUnavailable,
      statusCode: 502,
    });
  });

  it('verifies a recovery code and returns the normalized email', async () => {
    const authClient = buildAuthClient();
    const gateway = createSupabasePasswordRecoveryGateway(buildConfig(), {
      authClient: authClient as never,
    });

    await expect(
      gateway?.verifyPasswordResetToken({
        email: 'owner@pawmate.test',
        token: '123456',
      }),
    ).resolves.toEqual({
      email: 'owner@pawmate.test',
      providerUserId: 'sb-1',
    });
    expect(authClient.verifyOtp).toHaveBeenCalledWith({
      email: 'owner@pawmate.test',
      token: '123456',
      type: 'recovery',
    });
  });

  it('maps an expired recovery code to the expired token error', async () => {
    const gateway = createSupabasePasswordRecoveryGateway(buildConfig(), {
      authClient: buildAuthClient({
        verifyOtp: jest.fn().mockResolvedValue({
          data: { user: null },
          error: { message: 'Token has expired or is invalid: otp_expired' },
        }),
      }) as never,
    });

    await expect(
      gateway?.verifyPasswordResetToken({
        email: 'owner@pawmate.test',
        token: '123456',
      }),
    ).rejects.toMatchObject({
      code: AUTH_ERROR_CODES.expiredVerificationToken,
      statusCode: 400,
    });
  });

  it('maps any other rejected code to the invalid token error', async () => {
    const gateway = createSupabasePasswordRecoveryGateway(buildConfig(), {
      authClient: buildAuthClient({
        verifyOtp: jest.fn().mockResolvedValue({
          data: { user: null },
          error: { message: 'Invalid token' },
        }),
      }) as never,
    });

    await expect(
      gateway?.verifyPasswordResetToken({
        email: 'owner@pawmate.test',
        token: '000000',
      }),
    ).rejects.toMatchObject({
      code: AUTH_ERROR_CODES.invalidVerificationToken,
      statusCode: 400,
      field: 'token',
    });
  });

  it.each([
    { name: 'AuthRetryableFetchError', status: 0, message: 'fetch failed' },
    { name: 'AuthApiError', status: 500, message: 'server error' },
    { name: 'AuthApiError', status: 429, message: 'rate limited' },
  ])(
    'does not call the code wrong on provider status $status',
    async (error) => {
      const gateway = createSupabasePasswordRecoveryGateway(buildConfig(), {
        authClient: buildAuthClient({
          verifyOtp: jest
            .fn()
            .mockResolvedValue({ data: { user: null }, error }),
        }) as never,
      });

      await expect(
        gateway?.verifyPasswordResetToken({
          email: 'owner@pawmate.test',
          token: '123456',
        }),
      ).rejects.toMatchObject({
        code: AUTH_ERROR_CODES.verificationUnavailable,
        statusCode: 502,
      });
    },
  );

  it('updates the Supabase password through the admin client', async () => {
    const updateUserById = jest
      .fn()
      .mockResolvedValue({ data: { user: { id: 'sb-1' } }, error: null });
    const gateway = createSupabasePasswordRecoveryGateway(buildConfig(), {
      authClient: buildAuthClient() as never,
      adminClient: buildAdminClient(updateUserById) as never,
    });

    await gateway?.updateProviderPassword({
      providerUserId: 'sb-1',
      password: 'NewPass123',
    });

    expect(updateUserById).toHaveBeenCalledWith('sb-1', {
      password: 'NewPass123',
    });
  });

  it('refuses to update the Supabase password without an admin client', async () => {
    const gateway = createSupabasePasswordRecoveryGateway(
      { ...buildConfig(), supabaseServiceRoleKey: undefined } as AppConfig,
      { authClient: buildAuthClient() as never },
    );

    await expect(
      gateway?.updateProviderPassword({
        providerUserId: 'sb-1',
        password: 'NewPass123',
      }),
    ).rejects.toMatchObject({
      code: AUTH_ERROR_CODES.verificationUnavailable,
    });
  });
});

describe('Quota-protected password recovery gateway', () => {
  const buildInner = (): jest.Mocked<PasswordRecoveryGateway> => ({
    sendPasswordReset: jest.fn().mockResolvedValue(undefined),
    verifyPasswordResetToken: jest.fn().mockResolvedValue({
      email: 'owner@pawmate.test',
      providerUserId: 'sb-1',
    }),
    updateProviderPassword: jest.fn().mockResolvedValue(undefined),
  });

  it('charges the provider email quota before sending a code', async () => {
    const inner = buildInner();
    const quota = { enforce: jest.fn().mockResolvedValue(undefined) };
    const gateway = createQuotaProtectedPasswordRecoveryGateway(
      inner,
      quota as never,
      jest.fn(),
    );

    await gateway.sendPasswordReset({ email: 'owner@pawmate.test' });
    await new Promise((resolve) => {
      setImmediate(resolve);
    });

    expect(quota.enforce).toHaveBeenCalledWith({
      action: 'provider.email',
      dimensions: { account: 'owner@pawmate.test' },
    });
    expect(inner.sendPasswordReset).toHaveBeenCalledTimes(1);
  });

  it('turns a slow provider into an unavailable error', async () => {
    const inner = buildInner();
    inner.verifyPasswordResetToken.mockReturnValue(new Promise(() => {}));
    const gateway = createQuotaProtectedPasswordRecoveryGateway(
      inner,
      { enforce: jest.fn() } as never,
      jest.fn(),
      5,
    );

    await expect(
      gateway.verifyPasswordResetToken({
        email: 'owner@pawmate.test',
        token: '123456',
      }),
    ).rejects.toMatchObject({
      code: AUTH_ERROR_CODES.verificationUnavailable,
      statusCode: 503,
    });
  });
  it('answers before the provider finishes sending, so timing hides accounts', async () => {
    const inner = buildInner();
    inner.sendPasswordReset.mockReturnValue(new Promise(() => {}));
    const gateway = createQuotaProtectedPasswordRecoveryGateway(
      inner,
      // A slow quota store must not show either: only real accounts reach it.
      { enforce: jest.fn().mockReturnValue(new Promise(() => {})) } as never,
      jest.fn(),
    );

    const outcome = await Promise.race([
      gateway
        .sendPasswordReset({ email: 'owner@pawmate.test' })
        .then(() => 'answered'),
      new Promise((resolve) => {
        setTimeout(() => resolve('waiting'), 50);
      }),
    ]);

    expect(outcome).toBe('answered');
  });

  it('reports a spent provider quota without telling the caller', async () => {
    const inner = buildInner();
    const quotaStop = new Error('quota');
    const onSendError = jest.fn();
    const gateway = createQuotaProtectedPasswordRecoveryGateway(
      inner,
      { enforce: jest.fn().mockRejectedValue(quotaStop) } as never,
      onSendError,
    );

    await expect(
      gateway.sendPasswordReset({ email: 'owner@pawmate.test' }),
    ).resolves.toBeUndefined();
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
    expect(onSendError).toHaveBeenCalledWith(quotaStop);
    expect(inner.sendPasswordReset).not.toHaveBeenCalled();
  });

  it('reports a failed background send', async () => {
    const inner = buildInner();
    const failure = new Error('smtp down');
    inner.sendPasswordReset.mockRejectedValue(failure);
    const onSendError = jest.fn();
    const gateway = createQuotaProtectedPasswordRecoveryGateway(
      inner,
      { enforce: jest.fn().mockResolvedValue(undefined) } as never,
      onSendError,
    );

    await gateway.sendPasswordReset({ email: 'owner@pawmate.test' });
    await new Promise((resolve) => {
      setImmediate(resolve);
    });

    expect(onSendError).toHaveBeenCalledWith(failure);
  });
});
