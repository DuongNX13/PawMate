import { type SupabaseClient } from '@supabase/supabase-js';

import { type AppConfig } from '../config/env';
import { AppError } from '../errors/app-error';
import { AUTH_ERROR_CODES } from '../errors/error-codes';
import { createSupabaseAuthClient } from '../infrastructure/supabase-auth-client';
import { type AccountDeletionGateway } from '../services/account/account-deletion-service';

type AuthClient = Pick<
  NonNullable<ReturnType<typeof createSupabaseAuthClient>>,
  'signInWithOtp' | 'verifyOtp'
>;
type ProviderError = { name?: string; message?: string; status?: number };

const EXPIRED_CODE_PATTERN = /expired/i;
const NOT_FOUND = 404;

const unavailable = () =>
  new AppError(
    AUTH_ERROR_CODES.verificationUnavailable,
    'Dịch vụ gửi mã đang tạm lỗi.',
    502,
  );

const isProviderFailure = (error: ProviderError) =>
  error.name === 'AuthRetryableFetchError' ||
  error.status === 429 ||
  (error.status ?? 0) >= 500;

const rejectedCode = (message = '') =>
  EXPIRED_CODE_PATTERN.test(message)
    ? new AppError(
        AUTH_ERROR_CODES.expiredVerificationToken,
        'Mã xác nhận không đúng hoặc đã hết hạn.',
        400,
        'token',
      )
    : new AppError(
        AUTH_ERROR_CODES.invalidVerificationToken,
        'Mã xác nhận không đúng.',
        400,
        'token',
      );

// Uses the provider's one-time-code email ("Magic Link" template), which no
// other PawMate flow sends, so its text can speak about account deletion.
export const createAccountDeletionGateway = (
  config: AppConfig,
  authClient: AuthClient | undefined = createSupabaseAuthClient(config),
): AccountDeletionGateway | undefined => {
  if (!authClient) return undefined;

  return {
    async sendCode({ email }) {
      const { error } = await authClient.signInWithOtp({
        email,
        options: { shouldCreateUser: false },
      });
      if (error) throw unavailable();
    },

    async verifyCode({ email, token }) {
      const { data, error } = await authClient.verifyOtp({
        email,
        token,
        type: 'email',
      });
      if (error && isProviderFailure(error)) throw unavailable();
      if (error) throw rejectedCode(error.message);
      const verifiedEmail = data.user?.email?.trim().toLowerCase();
      if (!data.user || !verifiedEmail) throw rejectedCode();
      return { email: verifiedEmail, providerUserId: data.user.id };
    },
  };
};

export const createProviderIdentityAdmin = (client: SupabaseClient) => ({
  async getProviderEmail(providerUserId: string) {
    const { data, error } = await client.auth.admin.getUserById(providerUserId);
    if (error?.status === NOT_FOUND) return undefined;
    if (error) throw new Error('Provider identity could not be read.');
    return data.user?.email?.trim().toLowerCase();
  },

  async deleteProviderUser(providerUserId: string) {
    const { error } = await client.auth.admin.deleteUser(providerUserId);
    if (error && error.status !== NOT_FOUND) {
      throw new Error('Provider identity could not be deleted.');
    }
  },
});
