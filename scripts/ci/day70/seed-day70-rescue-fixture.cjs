const fs = require('node:fs');
const path = require('node:path');
const {
  Prisma,
  PrismaClient,
} = require('../../../backend/node_modules/@prisma/client');

const root = path.resolve(__dirname, '..', '..', '..');
const outputPath = path.join(
  root,
  'output-evidence',
  'day70',
  'day70-synthetic-rescue-fixture.json',
);
const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public';
const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
const ids = {
  ownerId: '70000000-0000-4000-8000-000000000001',
  draftId: '70000000-0000-4000-8000-000000000002',
  caseId: '70000000-0000-4000-8000-000000000003',
  mediaId: '70000000-0000-4000-8000-000000000004',
};

const writeRecord = (record) => {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify(record, null, 2)}\n`);
};

const cleanup = async () => {
  await prisma.mediaAsset.deleteMany({ where: { id: ids.mediaId } });
  await prisma.rescueCase.deleteMany({ where: { id: ids.caseId } });
  await prisma.rescueCaseDraft.deleteMany({ where: { id: ids.draftId } });
  await prisma.user.deleteMany({ where: { id: ids.ownerId } });
  writeRecord({
    schemaVersion: 1,
    day: 70,
    status: 'CLEANED',
    synthetic: true,
    ids,
    cleanedAt: new Date().toISOString(),
  });
};

const seed = async () => {
  const lostAt = new Date(Date.now() - 2 * 60 * 60 * 1_000);
  await cleanup();
  await prisma.user.create({
    data: {
      id: ids.ownerId,
      email: 'day70.rescue.owner@pawmate.test',
      displayName: 'Day 70 Rescue Owner',
      emailVerified: true,
    },
  });
  await prisma.rescueCaseDraft.create({
    data: {
      id: ids.draftId,
      ownerUserId: ids.ownerId,
      source: 'rescue_home',
      petName: 'Kem Day 70',
      species: 'dog',
      breedOrColor: 'Golden Retriever mau kem',
      lostAt,
      exactLatitude: new Prisma.Decimal('10.776889'),
      exactLongitude: new Prisma.Decimal('106.700806'),
      formattedAddress: 'Synthetic private location',
      areaLabel: 'Quan 1, TP.HCM',
      privacyRadiusMeters: 500,
      identifyingFeatures: 'Vong co mau xanh.',
      behaviorHint: 'Than thien nhung co the lo lang.',
      contactPreference: 'in_app',
      publishedAt: new Date(),
    },
  });
  await prisma.rescueCase.create({
    data: {
      id: ids.caseId,
      sourceDraftId: ids.draftId,
      ownerUserId: ids.ownerId,
      petName: 'Kem Day 70',
      species: 'dog',
      breedOrColor: 'Golden Retriever mau kem',
      ageLabel: '2 tuoi',
      lostAt,
      areaLabel: 'Quan 1, TP.HCM',
      approximateLatitude: new Prisma.Decimal('10.777000'),
      approximateLongitude: new Prisma.Decimal('106.701000'),
      privacyRadiusMeters: 500,
      identifyingFeatures: 'Vong co mau xanh.',
      behaviorHint: 'Than thien nhung co the lo lang.',
      contactPreference: 'in_app',
      status: 'missing',
      version: 1,
      commentCount: 0,
    },
  });
  await prisma.mediaAsset.create({
    data: {
      id: ids.mediaId,
      ownerUserId: ids.ownerId,
      purpose: 'rescue_case',
      mimeType: 'image/webp',
      sizeBytes: 4_096n,
      sha256: '7'.repeat(64),
      status: 'attached',
      storageKey: 'day70/test-only/kem-rescue.webp',
      publicUrl: 'https://example.invalid/day70/test-only/kem-rescue.webp',
      width: 1_200,
      height: 900,
      caseId: ids.caseId,
      position: 0,
      verificationVersion: 1,
      verifiedAt: new Date(),
    },
  });
  writeRecord({
    schemaVersion: 1,
    day: 70,
    status: 'CREATED_AND_VERIFIED',
    synthetic: true,
    ids,
    cleanupRequired: true,
    lostAt: lostAt.toISOString(),
    createdAt: new Date().toISOString(),
  });
};

(process.argv.includes('--cleanup') ? cleanup() : seed())
  .catch((error) => {
    process.stderr.write(`${error.stack ?? error}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
