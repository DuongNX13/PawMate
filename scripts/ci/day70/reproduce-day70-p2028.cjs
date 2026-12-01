const { performance } = require('node:perf_hooks');
const { Prisma, PrismaClient } = require('../../../backend/node_modules/@prisma/client');

const databaseUrl =
  process.env.PAWMATE_DAY70_DATABASE_URL ??
  'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public';
const mode = process.argv[2] ?? 'matrix';
const prisma = new PrismaClient({
  datasources: { db: { url: databaseUrl } },
});

const run = async (label, operation) => {
  const startedAt = performance.now();
  try {
    const value = await operation();
    return {
      label,
      status: 'PASS',
      elapsedMs: Math.round(performance.now() - startedAt),
      value: Array.isArray(value) ? value.length : value,
    };
  } catch (error) {
    return {
      label,
      status: 'FAIL',
      elapsedMs: Math.round(performance.now() - startedAt),
      error: {
        name: error?.name,
        code: error?.code,
        message: error?.message,
        meta: error?.meta,
      },
    };
  }
};

const main = async () => {
  const results = [];
  if (mode === 'cold-default') {
    results.push(
      await run('cold-interactive-default', () =>
        prisma.$transaction(async (tx) =>
          tx.$queryRaw`SELECT 1::integer AS value`,
        ),
      ),
    );
  } else if (mode === 'cold-maxwait-10s') {
    results.push(
      await run('cold-interactive-maxwait-10s', () =>
        prisma.$transaction(
          async (tx) => tx.$queryRaw`SELECT 1::integer AS value`,
          { maxWait: 10_000, timeout: 10_000 },
        ),
      ),
    );
  } else {
  results.push(
    await run('plain-query', () =>
      prisma.$queryRaw`SELECT 1::integer AS value`,
    ),
  );
  results.push(
    await run('interactive-default', () =>
      prisma.$transaction(async (tx) =>
        tx.$queryRaw`SELECT 1::integer AS value`,
      ),
    ),
  );
  results.push(
    await run('interactive-repeatable-read-default', () =>
      prisma.$transaction(
        async (tx) => tx.$queryRaw`SELECT 1::integer AS value`,
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
      ),
    ),
  );
  results.push(
    await run('interactive-maxwait-10s', () =>
      prisma.$transaction(
        async (tx) => tx.$queryRaw`SELECT 1::integer AS value`,
        { maxWait: 10_000, timeout: 10_000 },
      ),
    ),
  );
  results.push(
    await run('interactive-repeatable-read-maxwait-10s', () =>
      prisma.$transaction(
        async (tx) => tx.$queryRaw`SELECT 1::integer AS value`,
        {
          isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
          maxWait: 10_000,
          timeout: 10_000,
        },
      ),
    ),
  );
  }
  return {
    schemaVersion: 1,
    day: 70,
    generatedAt: new Date().toISOString(),
    databaseUrlRedacted: databaseUrl.replace(/:\/\/[^@]*@/u, '://<redacted>@'),
    mode,
    results,
  };
};

main()
  .then((result) => {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  })
  .catch((error) => {
    process.stderr.write(`${error.stack ?? error}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
