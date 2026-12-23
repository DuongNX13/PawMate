import { type PrismaClient } from '@prisma/client';

import { loadEnv } from '../config/env';
import { getPrismaClient } from '../infrastructure/prisma';

export const countPendingReports = (prisma: PrismaClient) =>
  prisma.contentReport.count({ where: { status: 'pending' } });

// A failing scheduled run is what makes GitHub email the owner. The log is
// public, so it never says what was reported or how many reports there are.
export const main = async () => {
  const { databaseUrl } = loadEnv();
  if (!databaseUrl) throw new Error('DATABASE_URL is required.');
  const prisma = getPrismaClient(databaseUrl);
  try {
    if ((await countPendingReports(prisma)) > 0) {
      process.stderr.write(
        'Reports are waiting. Open pending_content_reports in Supabase.\n',
      );
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
};

if (require.main === module) {
  main().catch((error: unknown) => {
    const reason = error instanceof Error ? error.name : 'UnknownError';
    process.stderr.write(`Report check failed: ${reason}\n`);
    process.exitCode = 1;
  });
}
