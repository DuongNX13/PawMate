import { AppError } from '../errors/app-error';
import { AUTH_ERROR_CODES } from '../errors/error-codes';
import { type AccountDeletionGateway } from '../services/account/account-deletion-service';
import {
  EXTERNAL_PROVIDER_TIMEOUT_MS,
  withProviderDeadline,
} from './bounded-provider-operation';
import { type ActionQuotaGuard } from './distributed-action-quota';

const providerTimedOut = () =>
  new AppError(
    AUTH_ERROR_CODES.verificationUnavailable,
    'Dich vu gui ma dang tam thoi khong phan hoi.',
    503,
  );

export const createQuotaProtectedAccountDeletionGateway = (
  gateway: AccountDeletionGateway,
  quota: ActionQuotaGuard,
  providerTimeoutMs = EXTERNAL_PROVIDER_TIMEOUT_MS,
): AccountDeletionGateway => ({
  async sendCode(input) {
    await quota.enforce({
      action: 'provider.email',
      dimensions: { account: input.email },
    });
    await withProviderDeadline(
      gateway.sendCode(input),
      providerTimeoutMs,
      providerTimedOut,
    );
  },
  verifyCode: (input) =>
    withProviderDeadline(
      gateway.verifyCode(input),
      providerTimeoutMs,
      providerTimedOut,
    ),
});
