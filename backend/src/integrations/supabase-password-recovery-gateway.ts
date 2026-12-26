import { type AppConfig } from '../config/env';
import { AppError } from '../errors/app-error';
import { AUTH_ERROR_CODES } from '../errors/error-codes';
import { createSupabaseAdminClient } from '../infrastructure/supabase-admin-client';
import { createSupabaseAuthClient } from '../infrastructure/supabase-auth-client';
import { type PasswordRecoveryGateway } from '../services/auth/auth-service';

type SupabaseAuthClient = NonNullable<
  ReturnType<typeof createSupabaseAuthClient>
>;

type RecoveryAuthClient = Pick<
  SupabaseAuthClient,
  'resetPasswordForEmail' | 'verifyOtp'
>;

type RecoveryAdminClient = {
  auth: {
    admin: {
      updateUserById: (
        userId: string,
        attributes: { password: string },
      ) => Promise<{ error: { message: string } | null }>;
    };
  };
};

type GatewayDependencies = {
  authClient?: RecoveryAuthClient;
  adminClient?: RecoveryAdminClient;
};

const EXPIRED_CODE_PATTERN = /expired|otp_expired/i;

const providerUnavailable = (message: string) =>
  new AppError(AUTH_ERROR_CODES.verificationUnavailable, message, 502, 'email');

const isProviderFailure = (error: { name?: string; status?: number }) =>
  error.name === 'AuthRetryableFetchError' ||
  error.status === 429 ||
  (error.status ?? 0) >= 500;

const rejectedCode = (providerMessage: string) =>
  EXPIRED_CODE_PATTERN.test(providerMessage)
    ? new AppError(
        AUTH_ERROR_CODES.expiredVerificationToken,
        'Mã đặt lại không đúng hoặc đã hết hạn. Vui lòng thử lại hoặc gửi lại mã.',
        400,
        'token',
      )
    : new AppError(
        AUTH_ERROR_CODES.invalidVerificationToken,
        'Mã đặt lại không đúng.',
        400,
        'token',
      );

export const createSupabasePasswordRecoveryGateway = (
  config: AppConfig,
  dependencies: GatewayDependencies = {},
): PasswordRecoveryGateway | undefined => {
  const authClient =
    dependencies.authClient ?? createSupabaseAuthClient(config);
  const adminClient =
    dependencies.adminClient ?? createSupabaseAdminClient(config);

  if (!authClient) {
    return undefined;
  }

  return {
    async sendPasswordReset({ email }) {
      const response = await authClient.resetPasswordForEmail(email);
      if (response.error) {
        throw providerUnavailable(response.error.message);
      }
    },

    async verifyPasswordResetToken({ email, token }) {
      const response = await authClient.verifyOtp({
        email,
        token,
        type: 'recovery',
      });
      if (response.error && isProviderFailure(response.error)) {
        throw providerUnavailable('Dịch vụ đặt lại mật khẩu đang tạm lỗi.');
      }
      if (response.error) {
        throw rejectedCode(response.error.message);
      }

      const { user } = response.data;
      const verifiedEmail = user?.email?.trim().toLowerCase();
      if (!user || !verifiedEmail) {
        throw rejectedCode('missing user');
      }

      return { email: verifiedEmail, providerUserId: user.id };
    },

    async updateProviderPassword({ providerUserId, password }) {
      if (!adminClient) {
        throw providerUnavailable('Dịch vụ quản lý tài khoản chưa được cấu hình.');
      }
      const response = await adminClient.auth.admin.updateUserById(
        providerUserId,
        { password },
      );
      if (response.error) {
        throw providerUnavailable(response.error.message);
      }
    },
  };
};
