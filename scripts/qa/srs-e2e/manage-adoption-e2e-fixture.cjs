const fs = require('node:fs');
const path = require('node:path');

process.env.DATABASE_URL ??=
  'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public';

const root = path.resolve(__dirname, '../../..');
const { PrismaClient } = require(
  path.join(root, 'backend', 'node_modules', '@prisma', 'client'),
);
const prisma = new PrismaClient();
const action = process.argv[2];
const output = path.join(
  root,
  'output-evidence',
  'srs-e2e-android-20260803',
  'runtime',
);
const ids = {
  shelterId: '83000000-0000-4000-8000-000000000001',
  mediaId: '83000000-0000-4000-8000-000000000002',
  listingId: '83000000-0000-4000-8000-000000000003',
};

function writeResult(name, value) {
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(
    path.join(output, name),
    `${JSON.stringify(value, null, 2)}\n`,
    'utf8',
  );
  process.stdout.write(`${JSON.stringify(value)}\n`);
}

async function cleanup() {
  const requests = await prisma.adoptionRequest.findMany({
    where: { listingId: ids.listingId },
    select: { id: true, adopterUserId: true },
  });
  const requestIds = requests.map((item) => item.id);
  const adopterIds = [...new Set(requests.map((item) => item.adopterUserId))];

  await prisma.$transaction(async (tx) => {
    if (requestIds.length > 0) {
      await tx.outboxEvent.deleteMany({
        where: { aggregateId: { in: requestIds } },
      });
    }
    if (adopterIds.length > 0) {
      await tx.idempotencyRecord.deleteMany({
        where: {
          userId: { in: adopterIds },
          normalizedPath: { contains: ids.listingId },
        },
      });
    }
    await tx.adoptionRequest.deleteMany({
      where: { listingId: ids.listingId },
    });
    await tx.adoptionDecisionRecord.deleteMany({
      where: { listingId: ids.listingId },
    });
    await tx.adoptionListing.deleteMany({ where: { id: ids.listingId } });
    await tx.mediaAsset.deleteMany({ where: { id: ids.mediaId } });
    await tx.user.deleteMany({ where: { id: ids.shelterId } });
  });

  const remaining = {
    listing: await prisma.adoptionListing.count({
      where: { id: ids.listingId },
    }),
    requests: await prisma.adoptionRequest.count({
      where: { listingId: ids.listingId },
    }),
    decisions: await prisma.adoptionDecisionRecord.count({
      where: { listingId: ids.listingId },
    }),
  };
  const status = Object.values(remaining).every((count) => count === 0)
    ? 'PASS'
    : 'FAIL';
  writeResult('adoption-fixture-cleanup.json', {
    schemaVersion: 1,
    status,
    action: 'cleanup',
    ids,
    remaining,
    cleanedAt: new Date().toISOString(),
  });
  if (status !== 'PASS') process.exitCode = 1;
}

async function seed() {
  await cleanup();
  await prisma.user.upsert({
    where: { id: ids.shelterId },
    update: {
      email: 'srs.e2e.shelter@pawmate.test',
      displayName: 'SRS E2E Test Shelter',
      emailVerified: true,
      deletedAt: null,
    },
    create: {
      id: ids.shelterId,
      email: 'srs.e2e.shelter@pawmate.test',
      displayName: 'SRS E2E Test Shelter',
      emailVerified: true,
    },
  });
  await prisma.mediaAsset.create({
    data: {
      id: ids.mediaId,
      ownerUserId: ids.shelterId,
      purpose: 'adoption_listing',
      mimeType: 'image/webp',
      sizeBytes: 4096n,
      sha256: '8'.repeat(64),
      status: 'verified',
      storageKey: 'srs-e2e/test-only/golden.webp',
      publicUrl: 'https://example.invalid/srs-e2e/golden.webp',
      width: 1200,
      height: 900,
      verificationVersion: 1,
      verifiedAt: new Date(),
    },
  });
  await prisma.adoptionListing.create({
    data: {
      id: ids.listingId,
      shelterId: ids.shelterId,
      heroMediaId: ids.mediaId,
      petName: 'Mint SRS E2E',
      species: 'dog',
      breed: 'Golden Retriever',
      ageLabel: '2 tuổi',
      description: 'Fixture synthetic cho Android SRS E2E, không có PII.',
      traits: ['Hiền lành', 'Thân thiện'],
      healthBadges: ['Đã tiêm phòng'],
      verificationBadges: ['Mái ấm đã xác minh'],
      latitude: 10.776889,
      longitude: 106.700806,
      status: 'available',
    },
  });
  writeResult('adoption-fixture-seed.json', {
    schemaVersion: 1,
    status: 'PASS',
    action: 'seed',
    synthetic: true,
    containsTestDataOnly: true,
    ids,
    createdAt: new Date().toISOString(),
  });
}

(action === 'seed' ? seed() : action === 'cleanup' ? cleanup() : null)
  ?.catch((error) => {
    process.stderr.write(`${error.stack ?? error}\n`);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());

if (!['seed', 'cleanup'].includes(action)) {
  process.stderr.write(
    'Usage: node manage-adoption-e2e-fixture.cjs seed|cleanup\n',
  );
  process.exitCode = 2;
}
