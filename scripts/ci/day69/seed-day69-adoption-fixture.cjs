const fs = require('node:fs');
const path = require('node:path');
const { PrismaClient } = require('../../../backend/node_modules/@prisma/client');

const root = path.resolve(__dirname, '..', '..', '..');
const outputPath = path.join(
  root,
  'output-evidence',
  'day69',
  'day69-synthetic-adoption-fixture.json',
);
const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public';
const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });

const ids = {
  shelterId: '69000000-0000-4000-8000-000000000001',
  mediaId: '69000000-0000-4000-8000-000000000002',
  listingId: '69000000-0000-4000-8000-000000000003',
};

const writeRecord = (record) => {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify(record, null, 2)}\n`);
};

const cleanup = async () => {
  await prisma.adoptionRequest.deleteMany({
    where: { listingId: ids.listingId },
  });
  await prisma.adoptionDecisionRecord.deleteMany({
    where: { listingId: ids.listingId },
  });
  await prisma.adoptionListing.deleteMany({
    where: { id: ids.listingId },
  });
  await prisma.mediaAsset.deleteMany({ where: { id: ids.mediaId } });
  await prisma.user.deleteMany({ where: { id: ids.shelterId } });
  writeRecord({
    schemaVersion: 1,
    day: 69,
    status: 'CLEANED',
    synthetic: true,
    ids,
    tokenStored: false,
    cleanedAt: new Date().toISOString(),
  });
};

const seed = async () => {
  await prisma.user.upsert({
    where: { id: ids.shelterId },
    update: {
      email: 'day69.shelter@pawmate.test',
      displayName: 'Day 69 Test Shelter',
      emailVerified: true,
      deletedAt: null,
    },
    create: {
      id: ids.shelterId,
      email: 'day69.shelter@pawmate.test',
      displayName: 'Day 69 Test Shelter',
      emailVerified: true,
    },
  });
  await prisma.mediaAsset.upsert({
    where: { id: ids.mediaId },
    update: {
      ownerUserId: ids.shelterId,
      purpose: 'adoption_listing',
      mimeType: 'image/webp',
      sizeBytes: 4096n,
      sha256: '6'.repeat(64),
      status: 'verified',
      storageKey: 'day69/test-only/golden.webp',
      publicUrl: 'https://example.invalid/day69/test-only/golden.webp',
      width: 1200,
      height: 900,
      verificationVersion: 1,
      verifiedAt: new Date(),
      deletedAt: null,
    },
    create: {
      id: ids.mediaId,
      ownerUserId: ids.shelterId,
      purpose: 'adoption_listing',
      mimeType: 'image/webp',
      sizeBytes: 4096n,
      sha256: '6'.repeat(64),
      status: 'verified',
      storageKey: 'day69/test-only/golden.webp',
      publicUrl: 'https://example.invalid/day69/test-only/golden.webp',
      width: 1200,
      height: 900,
      verificationVersion: 1,
      verifiedAt: new Date(),
    },
  });
  await prisma.adoptionListing.upsert({
    where: { id: ids.listingId },
    update: {
      shelterId: ids.shelterId,
      heroMediaId: ids.mediaId,
      petName: 'Mochi Day69',
      species: 'dog',
      breed: 'Golden Retriever',
      ageLabel: '2 tuổi',
      description: 'Fixture thuần test cho Android Day 69.',
      traits: ['Thân thiện', 'Hiền lành'],
      healthBadges: ['Đã tiêm phòng'],
      verificationBadges: ['Trạm đã xác minh'],
      latitude: 10.776889,
      longitude: 106.700806,
      status: 'available',
      deletedAt: null,
    },
    create: {
      id: ids.listingId,
      shelterId: ids.shelterId,
      heroMediaId: ids.mediaId,
      petName: 'Mochi Day69',
      species: 'dog',
      breed: 'Golden Retriever',
      ageLabel: '2 tuổi',
      description: 'Fixture thuần test cho Android Day 69.',
      traits: ['Thân thiện', 'Hiền lành'],
      healthBadges: ['Đã tiêm phòng'],
      verificationBadges: ['Trạm đã xác minh'],
      latitude: 10.776889,
      longitude: 106.700806,
      status: 'available',
    },
  });
  writeRecord({
    schemaVersion: 1,
    day: 69,
    status: 'CREATED_AND_VERIFIED',
    synthetic: true,
    ids,
    tokenStored: false,
    cleanupRequired: true,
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
