import bcrypt from 'bcryptjs';

import { AppError } from '../src/errors/app-error';
import {
  AUTH_ERROR_CODES,
  SECURITY_ERROR_CODES,
} from '../src/errors/error-codes';
import {
  createAuthService,
  type AuthUserStore,
  type PasswordRecoveryGateway,
  type UserRecord,
} from '../src/services/auth/auth-service';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const OWNER_EMAIL = 'owner@pawmate.test';
const OLD_PASSWORD = 'OldPass123';
const NEW_PASSWORD = 'NewPass123';

const buildRecoveryGateway = (): jest.Mocked<PasswordRecoveryGateway> => ({
  sendPasswordReset: jest.fn().mockResolvedValue(undefined),
  verifyPasswordResetToken: jest
    .fn()
    .mockResolvedValue({ email: OWNER_EMAIL, providerUserId: 'sb-1' }),
  updateProviderPassword: jest.fn().mockResolvedValue(undefined),
});

const buildRecordingUserStore = () => {
  const users = new Map<string, UserRecord>();
  const store: AuthUserStore = {
    findUserByEmail: async (email) =>
      [...users.values()].find((user) => user.email === email),
    findUserById: async (userId) => users.get(userId),
    findUserByProviderAccount: async (provider, providerUserId) =>
      [...users.values()].find(
        (user) => user.providerAccounts[provider] === providerUserId,
      ),
    saveUser: async (user) => {
      // Same contract as Prisma: saving never replaces an existing hash.
      const passwordHash =
        users.get(user.id)?.passwordHash ?? user.passwordHash;
      users.set(user.id, { ...user, passwordHash });
    },
    replacePassword: async (userId, passwordHash) => {
      const user = users.get(userId);
      if (user)
        users.set(userId, {
          ...user,
          passwordHash,
          emailVerified: true,
          failedLoginAttempts: 0,
          lockedUntil: undefined,
        });
    },
    acceptTerms: async () => undefined,
    deleteUserById: async (userId) => {
      users.delete(userId);
    },
  };
  return { store, users };
};

const buildService = (
  passwordRecoveryGateway: PasswordRecoveryGateway | undefined,
  extras: Partial<Parameters<typeof createAuthService>[0]> = {},
) =>
  createAuthService({
    config: {
      ...buildTestConfig(),
      auth: { ...buildTestConfig().auth, socialLoginEnabled: true },
    },
    emailVerificationGateway: {
      sendEmailVerification: async () => ({
        status: 'verification-email-sent' as const,
      }),
      verifyEmailToken: async () => ({ email: OWNER_EMAIL }),
      resendEmailVerification: async () => undefined,
    },
    passwordRecoveryGateway,
    ...extras,
  });

const registerOwner = async (service: ReturnType<typeof buildService>) =>
  service.register({ email: OWNER_EMAIL, password: OLD_PASSWORD });

describe('Password reset request', () => {
  it('sends a code to an email-password account', async () => {
    const gateway = buildRecoveryGateway();
    const service = buildService(gateway);
    await registerOwner(service);

    const result = await service.requestPasswordReset({
      email: ' Owner@PawMate.test ',
    });

    expect(gateway.sendPasswordReset).toHaveBeenCalledTimes(1);
    expect(gateway.sendPasswordReset).toHaveBeenCalledWith({
      email: OWNER_EMAIL,
    });
    expect(result.message).toBe(
      'Neu email co tai khoan PawMate, ma dat lai mat khau da duoc gui.',
    );
    expect(result.resendAvailableAt).toEqual(expect.any(String));
  });

  it('sends nothing for unknown or OAuth-only accounts and answers the same', async () => {
    const gateway = buildRecoveryGateway();
    const service = buildService(gateway, {
      now: () => new Date('2026-12-02T08:00:00.000Z'),
      oauthVerifier: {
        verify: jest.fn().mockResolvedValue({
          email: 'oauth@pawmate.test',
          providerUserId: 'google-1',
        }),
      },
    });
    await registerOwner(service);
    await service.oauth({ provider: 'google', credential: 'google-token' });

    const ownerResult = await service.requestPasswordReset({
      email: OWNER_EMAIL,
    });
    gateway.sendPasswordReset.mockClear();
    const oauthResult = await service.requestPasswordReset({
      email: 'oauth@pawmate.test',
    });
    const unknownResult = await service.requestPasswordReset({
      email: 'nobody@pawmate.test',
    });

    expect(gateway.sendPasswordReset).not.toHaveBeenCalled();
    expect(oauthResult).toEqual(ownerResult);
    expect(unknownResult).toEqual(ownerResult);
  });

  it('keeps the generic answer when the provider fails to send', async () => {
    const gateway = buildRecoveryGateway();
    gateway.sendPasswordReset.mockRejectedValue(new Error('smtp down'));
    const service = buildService(gateway);
    await registerOwner(service);

    await expect(
      service.requestPasswordReset({ email: OWNER_EMAIL }),
    ).resolves.toMatchObject({
      message:
        'Neu email co tai khoan PawMate, ma dat lai mat khau da duoc gui.',
    });
  });

  it('hides a spent send quota, which only real accounts can reach', async () => {
    const gateway = buildRecoveryGateway();
    gateway.sendPasswordReset.mockRejectedValue(
      new AppError(SECURITY_ERROR_CODES.rateLimited, 'Too many', 429),
    );
    const service = buildService(gateway);
    await registerOwner(service);

    await expect(
      service.requestPasswordReset({ email: OWNER_EMAIL }),
    ).resolves.toMatchObject({
      message:
        'Neu email co tai khoan PawMate, ma dat lai mat khau da duoc gui.',
    });
  });

  it('reports the feature as unavailable without a recovery gateway', async () => {
    const service = buildService(undefined);

    await expect(
      service.requestPasswordReset({ email: OWNER_EMAIL }),
    ).rejects.toMatchObject({
      code: AUTH_ERROR_CODES.verificationUnavailable,
      statusCode: 501,
    });
  });
});

describe('Password reset with a code', () => {
  it('rejects a weak new password before spending the code', async () => {
    const gateway = buildRecoveryGateway();
    const service = buildService(gateway);
    await registerOwner(service);

    await expect(
      service.resetPassword({
        email: OWNER_EMAIL,
        token: '123456',
        password: 'short1',
      }),
    ).rejects.toMatchObject({ code: AUTH_ERROR_CODES.weakPassword });
    expect(gateway.verifyPasswordResetToken).not.toHaveBeenCalled();
  });

  it('rejects a code that belongs to another email', async () => {
    const gateway = buildRecoveryGateway();
    gateway.verifyPasswordResetToken.mockResolvedValue({
      email: 'someone-else@pawmate.test',
      providerUserId: 'sb-2',
    });
    const { store, users } = buildRecordingUserStore();
    const service = buildService(gateway, { userStore: store });
    const { userId } = await registerOwner(service);
    const hashBefore = users.get(userId)?.passwordHash;

    await expect(
      service.resetPassword({
        email: OWNER_EMAIL,
        token: '123456',
        password: NEW_PASSWORD,
      }),
    ).rejects.toMatchObject({
      code: AUTH_ERROR_CODES.invalidVerificationToken,
    });
    expect(users.get(userId)?.passwordHash).toBe(hashBefore);
  });

  it('replaces the password, verifies the email, and signs out every device', async () => {
    const gateway = buildRecoveryGateway();
    const { store, users } = buildRecordingUserStore();
    const service = buildService(gateway, { userStore: store });
    const { userId } = await registerOwner(service);
    const oldSession = await service.verifyEmail({ tokenHash: 'signup-hash' });
    users.set(userId, {
      ...(users.get(userId) as UserRecord),
      emailVerified: false,
      failedLoginAttempts: 4,
      lockedUntil: new Date('2099-01-01T00:00:00.000Z'),
    });

    await expect(
      service.resetPassword({
        email: OWNER_EMAIL,
        token: ' 123456 ',
        password: NEW_PASSWORD,
      }),
    ).resolves.toEqual({
      message: 'Da dat lai mat khau. Hay dang nhap bang mat khau moi.',
    });

    const saved = users.get(userId) as UserRecord;
    expect(await bcrypt.compare(NEW_PASSWORD, saved.passwordHash ?? '')).toBe(
      true,
    );
    expect(saved.failedLoginAttempts).toBe(0);
    expect(saved.lockedUntil).toBeUndefined();
    expect(saved.emailVerified).toBe(true);
    expect(gateway.verifyPasswordResetToken).toHaveBeenCalledWith({
      email: OWNER_EMAIL,
      token: '123456',
    });
    expect(gateway.updateProviderPassword).toHaveBeenCalledWith({
      providerUserId: 'sb-1',
      password: NEW_PASSWORD,
    });
    await expect(
      service.refresh({ refreshToken: oldSession.refreshToken }),
    ).rejects.toBeInstanceOf(AppError);
    await expect(
      service.login({ email: OWNER_EMAIL, password: OLD_PASSWORD }),
    ).rejects.toMatchObject({ code: AUTH_ERROR_CODES.invalidCredentials });
    await expect(
      service.login({ email: OWNER_EMAIL, password: NEW_PASSWORD }),
    ).resolves.toHaveProperty('accessToken');
  });

  it('keeps the old password when old sessions cannot be revoked', async () => {
    const gateway = buildRecoveryGateway();
    const { store, users } = buildRecordingUserStore();
    const service = buildService(gateway, {
      userStore: store,
      sessionStore: {
        revokeAllSessionsForUser: jest
          .fn()
          .mockRejectedValue(new Error('redis down')),
      } as never,
    });
    const { userId } = await registerOwner(service);
    const hashBefore = users.get(userId)?.passwordHash;

    await expect(
      service.resetPassword({
        email: OWNER_EMAIL,
        token: '123456',
        password: NEW_PASSWORD,
      }),
    ).rejects.toThrow('redis down');
    expect(users.get(userId)?.passwordHash).toBe(hashBefore);
  });

  it.each(['updating the account', 'creating the session'])(
    'refuses an old-password login when a reset lands before %s',
    async (moment) => {
      const gateway = buildRecoveryGateway();
      const { store } = buildRecordingUserStore();
      const service = buildService(gateway, { userStore: store });
      await registerOwner(service);
      await service.verifyEmail({ tokenHash: 'signup-hash' });

      const resetNow = () =>
        service.resetPassword({
          email: OWNER_EMAIL,
          token: '123456',
          password: NEW_PASSWORD,
        });
      const save = store.saveUser;
      let raced = false;
      store.saveUser = async (user) => {
        const before = moment === 'updating the account';
        if (!before) await save(user);
        if (!raced) {
          raced = true;
          await resetNow();
        }
        if (before) await save(user);
      };

      await expect(
        service.login({ email: OWNER_EMAIL, password: OLD_PASSWORD }),
      ).rejects.toMatchObject({ code: AUTH_ERROR_CODES.invalidCredentials });
      await expect(
        service.login({ email: OWNER_EMAIL, password: NEW_PASSWORD }),
      ).resolves.toHaveProperty('accessToken');
    },
  );

  it('rejects a valid code for an account without a password', async () => {
    const gateway = buildRecoveryGateway();
    gateway.verifyPasswordResetToken.mockResolvedValue({
      email: 'oauth@pawmate.test',
      providerUserId: 'sb-3',
    });
    const service = buildService(gateway, {
      oauthVerifier: {
        verify: jest.fn().mockResolvedValue({
          email: 'oauth@pawmate.test',
          providerUserId: 'google-1',
        }),
      },
    });
    await service.oauth({ provider: 'google', credential: 'google-token' });

    await expect(
      service.resetPassword({
        email: 'oauth@pawmate.test',
        token: '123456',
        password: NEW_PASSWORD,
      }),
    ).rejects.toMatchObject({
      code: AUTH_ERROR_CODES.invalidVerificationToken,
    });
  });

  it('still succeeds when the provider password copy cannot be updated', async () => {
    const gateway = buildRecoveryGateway();
    gateway.updateProviderPassword.mockRejectedValue(new Error('admin down'));
    const warn = jest.fn();
    const service = buildService(gateway, { logger: { warn } });
    await registerOwner(service);

    await expect(
      service.resetPassword({
        email: OWNER_EMAIL,
        token: '123456',
        password: NEW_PASSWORD,
      }),
    ).resolves.toHaveProperty('message');
    expect(warn).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(warn.mock.calls[0]);
    expect(logged).not.toContain(OWNER_EMAIL);
    expect(logged).not.toContain(NEW_PASSWORD);
    expect(logged).not.toContain('123456');
  });
});
