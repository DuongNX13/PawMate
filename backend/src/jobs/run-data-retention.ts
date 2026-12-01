import { loadEnv } from '../config/env';
import { getPrismaClient } from '../infrastructure/prisma';
import { createSupabaseRescueMediaStorage } from '../infrastructure/rescue-media-storage';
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
};

const main = async () => {
  const options = parseRetentionArgs(process.argv.slice(2));
  const config = loadEnv();
  const prisma = getPrismaClient();
  const mediaStorage = createSupabaseRescueMediaStorage(config, undefined, {
    bucketSetupMode: 'verify_existing',
  });
  try {
    const report = await runDataRetention({
      store: createPrismaRetentionStore(prisma),
      storage: mediaStorage
        ? createRetentionObjectStorage(mediaStorage)
        : unavailableStorage,
      now: new Date(),
      ...options,
    });
    process.stdout.write(`${JSON.stringify({ data: report })}\n`);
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
