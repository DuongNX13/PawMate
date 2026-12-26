import { AppError } from '../../errors/app-error';
import { AUTH_ERROR_CODES } from '../../errors/error-codes';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same text whether or not the email has an account.
const CODE_REQUESTED_MESSAGE =
  'Nếu email có tài khoản PawMate, mã xác nhận xóa tài khoản đã được gửi.';
const DELETED_MESSAGE = 'Tài khoản đã được xóa.';

// Work that cannot share the database transaction: files and the sign-in
// identity at the provider. Holds no personal data, only keys and ids.
export type AccountPurgeJob = {
  id: string;
  // Absent when only late leftovers were erased.
  providerUserId?: string;
  mediaKeys: string[];
  petIds: string[];
  reviewPhotoUrls: string[];
};

export type AccountDeletionStore = {
  findActiveUserIdByEmail: (email: string) => Promise<string | undefined>;
  // Resolves to undefined when another request already erased the account.
  erase: (input: {
    userId: string;
    providerUserId: string;
    now: Date;
  }) => Promise<AccountPurgeJob | undefined>;
  // Clears rows that a request already running during the erase still wrote.
  // Resolves to undefined when that left no files to remove.
  eraseLeftovers: (input: {
    userId: string;
    now: Date;
  }) => Promise<AccountPurgeJob | undefined>;
  listRecentlyDeletedUserIds: (since: Date, limit: number) => Promise<string[]>;
  listPendingPurges: (limit: number) => Promise<AccountPurgeJob[]>;
  completePurge: (jobId: string, now: Date) => Promise<void>;
  failPurge: (jobId: string, reason: string) => Promise<void>;
};

export type AccountDeletionGateway = {
  sendCode: (input: { email: string }) => Promise<void>;
  verifyCode: (input: {
    email: string;
    token: string;
  }) => Promise<{ email: string; providerUserId: string }>;
};

export type AccountPurger = {
  purge: (job: AccountPurgeJob) => Promise<void>;
};

type Dependencies = {
  store?: AccountDeletionStore;
  gateway?: AccountDeletionGateway;
  purger?: AccountPurger;
  revokeAllSessions: (userId: string) => Promise<void>;
  logger?: { warn: (details: object, message: string) => void };
  now?: () => Date;
};

export type PurgeRetryReport = {
  candidates: number;
  completed: number;
  failed: number;
};

export type AccountDeletionService = ReturnType<
  typeof createAccountDeletionService
>;

const parseEmail = (value: string) => {
  const email = value.trim().toLowerCase();
  if (!emailRegex.test(email)) {
    throw new AppError(
      AUTH_ERROR_CODES.invalidEmail,
      'Email không hợp lệ.',
      400,
      'email',
    );
  }
  return email;
};

const wrongCode = () =>
  new AppError(
    AUTH_ERROR_CODES.invalidVerificationToken,
    'Mã xác nhận không đúng.',
    400,
    'token',
  );

export const runAccountPurge = async (
  store: Pick<AccountDeletionStore, 'completePurge' | 'failPurge'>,
  purger: AccountPurger,
  job: AccountPurgeJob,
  now: Date,
) => {
  try {
    await purger.purge(job);
    await store.completePurge(job.id, now);
    return true;
  } catch (error) {
    await store.failPurge(
      job.id,
      error instanceof Error ? error.message : 'Unknown error',
    );
    return false;
  }
};

export const retryAccountPurges = async (
  store: AccountDeletionStore,
  purger: AccountPurger,
  { limit, now }: { limit: number; now: Date },
): Promise<PurgeRetryReport> => {
  const jobs = await store.listPendingPurges(limit);
  const completed = await jobs.reduce(
    async (previous, job) =>
      (await previous) +
      ((await runAccountPurge(store, purger, job, now)) ? 1 : 0),
    Promise.resolve(0),
  );
  return {
    candidates: jobs.length,
    completed,
    failed: jobs.length - completed,
  };
};

export const createAccountDeletionService = ({
  store,
  gateway,
  purger,
  revokeAllSessions,
  logger,
  now = () => new Date(),
}: Dependencies) => {
  const requireDependencies = () => {
    if (!store || !gateway || !purger) {
      throw new AppError(
        AUTH_ERROR_CODES.verificationUnavailable,
        'Xóa tài khoản tạm thời không dùng được.',
        503,
      );
    }
    return { store, gateway, purger };
  };

  return {
    async requestCode(input: { email: string }) {
      const deps = requireDependencies();
      const email = parseEmail(input.email);
      const userId = await deps.store.findActiveUserIdByEmail(email);
      if (userId) {
        // Not awaited: waiting for the provider, or passing on its errors,
        // would reveal which emails have an account.
        deps.gateway.sendCode({ email }).catch((error: unknown) => {
          logger?.warn(
            {
              userId,
              reason: 'account-deletion-code-failed',
              code: error instanceof AppError ? error.code : undefined,
            },
            'Account deletion code was not sent',
          );
        });
      }
      return { message: CODE_REQUESTED_MESSAGE };
    },

    async confirm(input: { email: string; token: string }) {
      const deps = requireDependencies();
      const email = parseEmail(input.email);
      const verified = await deps.gateway.verifyCode({
        email,
        token: input.token.trim(),
      });
      const userId =
        verified.email === email
          ? await deps.store.findActiveUserIdByEmail(email)
          : undefined;
      if (!userId) throw wrongCode();

      // Revoked first so nothing new is written while the data goes, and
      // again for a login that slipped in between.
      await revokeAllSessions(userId);
      const startedAt = now();
      const job = await deps.store.erase({
        userId,
        providerUserId: verified.providerUserId,
        now: startedAt,
      });
      await revokeAllSessions(userId);
      const leftovers = await deps.store
        .eraseLeftovers({ userId, now: now() })
        // The account is already gone; the daily job sweeps it again.
        .catch(() => undefined);
      const jobs = [job, leftovers].filter((item) => item !== undefined);
      const results = await Promise.all(
        jobs.map((item) =>
          runAccountPurge(deps.store, deps.purger, item, now()),
        ),
      );
      if (results.includes(false)) {
        logger?.warn(
          { userId, reason: 'account-purge-deferred' },
          'Account files will be removed by the daily job',
        );
      }
      return { message: DELETED_MESSAGE };
    },
  };
};
