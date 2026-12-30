import { loadEnv } from '../config/env';
import { PrismaAccountDeletionStore } from '../features/account/persistence/prisma-account-deletion-store';
import { createPetPhotoRemover } from '../infrastructure/account-photo-removal';
import { getPrismaClient } from '../infrastructure/prisma';
import { createSupabaseRescueMediaStorage } from '../infrastructure/rescue-media-storage';
import { createSupabaseAccountPurger } from '../infrastructure/supabase-account-purger';
import { createSupabaseAdminClient } from '../infrastructure/supabase-admin-client';
import {
  type AccountDeletionStore,
  type AccountPurger,
  type PurgeRetryReport,
  retryAccountPurges,
} from '../services/account/account-deletion-service';
import {
  DEFAULT_RETENTION_LIMIT,
  type RetentionObjectStorage,
  runDataRetention,
} from './data-retention-job';
import {
  createPrismaRetentionStore,
  createRetentionObjectStorage,
} from './prisma-retention-store';

const MAX_LIMIT = 1000;

// Dry run is the default: deleting needs an explicit --execute after the
// operator has read the dry-run counts (DEC-04).
export const parseRetentionArgs = (args: string[]) => {
  const limitArg = args.find((arg) => arg.startsWith('--limit='));
  const limit = limitArg
    ? Number(limitArg.slice('--limit='.length))
    : DEFAULT_RETENTION_LIMIT;
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new Error(`--limit must be an integer from 1 to ${MAX_LIMIT}.`);
  }
  return { dryRun: !args.includes('--execute'), limit };
};

const unavailableStorage: RetentionObjectStorage = {
  async deleteObject() {
    throw new Error('Media storage is not configured.');
  },
  async deletePetPhotos() {
    throw new Error('Pet photo storage is not configured.');
  },
};

const LEFTOVER_SWEEP_MS = 3 * 24 * 60 * 60 * 1000;

const unavailablePurger: AccountPurger = {
  async purge() {
    throw new Error('Account storage is not configured.');
  },
};

// Finishes account deletions whose files or sign-in identity could not be
// removed at the time, and sweeps recent ones once more.
export const runPendingAccountPurges = async (
  store: AccountDeletionStore,
  purger: AccountPurger | undefined,
  { dryRun, limit, now }: { dryRun: boolean; limit: number; now: Date },
): Promise<PurgeRetryReport> => {
  if (dryRun) {
    const { length: candidates } = await store.listPendingPurges(limit);
    return { candidates, completed: 0, failed: 0 };
  }
  const userIds = await store.listRecentlyDeletedUserIds(
    new Date(now.getTime() - LEFTOVER_SWEEP_MS),
    limit,
  );
  await userIds.reduce(async (previous, userId) => {
    await previous;
    await store.eraseLeftovers({ userId, now });
  }, Promise.resolve());
  return retryAccountPurges(store, purger ?? unavailablePurger, { limit, now });
};

const main = async () => {
  const options = parseRetentionArgs(process.argv.slice(2));
  const config = loadEnv();
  const prisma = getPrismaClient();
  const mediaStorage = createSupabaseRescueMediaStorage(config, undefined, {
    bucketSetupMode: 'verify_existing',
  });
  const adminClient = createSupabaseAdminClient(config);
  try {
    const now = new Date();
    const report = await runDataRetention({
      store: createPrismaRetentionStore(prisma),
      storage: {
        ...unavailableStorage,
        ...(mediaStorage && createRetentionObjectStorage(mediaStorage)),
        ...(adminClient && {
          deletePetPhotos: createPetPhotoRemover(config, adminClient),
        }),
      },
      now,
      ...options,
    });
    const accountStore = new PrismaAccountDeletionStore(prisma);
    const accountPurges = await runPendingAccountPurges(
      accountStore,
      createSupabaseAccountPurger(config, accountStore, mediaStorage),
      { ...options, now },
    );
    process.stdout.write(
      `${JSON.stringify({ data: { ...report, accountPurges } })}\n`,
    );
  } finally {
    await prisma.$disconnect();
  }
};

if (require.main === module) {
  main().catch((error) => {
    process.stderr.write(
      `${JSON.stringify({
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      })}\n`,
    );
    process.exit(1);
  });
}
