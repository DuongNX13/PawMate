import { AppError } from '../errors/app-error';
import { AUTH_ERROR_CODES } from '../errors/error-codes';
import { type PasswordRecoveryGateway } from '../services/auth/auth-service';
import {
  EXTERNAL_PROVIDER_TIMEOUT_MS,
  withProviderDeadline,
} from './bounded-provider-operation';
import { type ActionQuotaGuard } from './distributed-action-quota';

const providerTimedOut = () =>
  new AppError(
    AUTH_ERROR_CODES.verificationUnavailable,
    'Dich vu dat lai mat khau dang tam thoi khong phan hoi.',
    503,
  );

export const createQuotaProtectedPasswordRecoveryGateway = (
  gateway: PasswordRecoveryGateway,
  quota: ActionQuotaGuard,
  onSendError: (error: unknown) => void,
  providerTimeoutMs = EXTERNAL_PROVIDER_TIMEOUT_MS,
): PasswordRecoveryGateway => ({
  sendPasswordReset: async (input) => {
    const send = async () => {
      await quota.enforce({
        action: 'provider.email',
        dimensions: { account: input.email },
      });
      await withProviderDeadline(
        gateway.sendPasswordReset(input),
        providerTimeoutMs,
        providerTimedOut,
      );
    };
    // Unknown and OAuth-only emails never reach this call, so waiting for the
    // quota or the provider, or passing on their errors, would reveal which
    // emails have an account.
    send().catch(onSendError);
  },
  verifyPasswordResetToken: (input) =>
    withProviderDeadline(
      gateway.verifyPasswordResetToken(input),
      providerTimeoutMs,
      providerTimedOut,
    ),
  updateProviderPassword: (input) =>
    withProviderDeadline(
      gateway.updateProviderPassword(input),
      providerTimeoutMs,
      providerTimedOut,
    ),
});
