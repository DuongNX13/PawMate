const fs = require('node:fs');
const path = require('node:path');
const { PrismaClient } = require('../../../backend/node_modules/@prisma/client');

const root = path.resolve(__dirname, '..', '..', '..');
const outputPath = path.join(
  root,
  'output-evidence',
  'day71',
  'day71-device-fixtures.json',
);
const cleanupOutputPath = path.join(
  root,
  'output-evidence',
  'day71',
  'day71-device-fixture-cleanup.json',
);
const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public';
const qaUserId =
  process.env.PAWMATE_DAY71_USER_ID ??
  '2f51a452-bd5d-4764-ac9e-94ba67b8b10c';
const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });

const ids = {
  qaUserId,
  shelterId: '71000000-0000-4000-8000-000000000001',
  mediaId: '71000000-0000-4000-8000-000000000002',
  listingId: '71000000-0000-4000-8000-000000000003',
  petId: '71000000-0000-4000-8000-000000000004',
  notificationId: '71000000-0000-4000-8000-000000000005',
};

const writeRecord = (record, targetPath = outputPath) => {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify(record, null, 2)}\n`);
};

const cleanup = async () => {
  await prisma.notification.deleteMany({
    where: { id: ids.notificationId },
  });
  await prisma.adoptionChatMessage.deleteMany({
    where: { thread: { request: { listingId: ids.listingId } } },
  });
  await prisma.adoptionChatParticipant.deleteMany({
    where: { thread: { request: { listingId: ids.listingId } } },
  });
  await prisma.adoptionChatThread.deleteMany({
    where: { request: { listingId: ids.listingId } },
  });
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
  await prisma.pet.deleteMany({ where: { id: ids.petId } });
  await prisma.user.deleteMany({ where: { id: ids.shelterId } });

  const counts = {
    notification: await prisma.notification.count({
      where: { id: ids.notificationId },
    }),
    listing: await prisma.adoptionListing.count({
      where: { id: ids.listingId },
    }),
    media: await prisma.mediaAsset.count({ where: { id: ids.mediaId } }),
    pet: await prisma.pet.count({ where: { id: ids.petId } }),
    shelter: await prisma.user.count({ where: { id: ids.shelterId } }),
  };
  const reusableQaUserPreserved =
    (await prisma.user.count({ where: { id: ids.qaUserId } })) === 1;
  const clean =
    Object.values(counts).every((count) => count === 0) &&
    reusableQaUserPreserved;
  writeRecord({
    schemaVersion: 1,
    day: 71,
    status: clean ? 'PASS' : 'FAIL',
    synthetic: true,
    ids,
    counts,
    reusableQaUserPreserved,
    tokenStored: false,
    cleanedAt: new Date().toISOString(),
  }, cleanupOutputPath);
  if (!clean) process.exitCode = 1;
};

const seed = async () => {
  const qaUser = await prisma.user.findUnique({
    where: { id: ids.qaUserId },
    select: { id: true, email: true, deletedAt: true },
  });
  if (!qaUser || qaUser.deletedAt) {
    throw new Error('Day 71 QA user is missing or deleted.');
  }

  await prisma.user.upsert({
    where: { id: ids.shelterId },
    update: {
      email: 'day71.shelter@pawmate.test',
      displayName: 'Day 71 Test Shelter',
      emailVerified: true,
      deletedAt: null,
    },
    create: {
      id: ids.shelterId,
      email: 'day71.shelter@pawmate.test',
      displayName: 'Day 71 Test Shelter',
      emailVerified: true,
    },
  });

  await prisma.pet.upsert({
    where: { id: ids.petId },
    update: {
      userId: ids.qaUserId,
      name: 'Kem Day71',
      species: 'dog',
      breed: 'Golden Retriever',
      gender: 'male',
      dob: new Date('2024-07-31T00:00:00.000Z'),
      color: 'Kem',
      healthStatus: 'healthy',
      deletedAt: null,
    },
    create: {
      id: ids.petId,
      userId: ids.qaUserId,
      name: 'Kem Day71',
      species: 'dog',
      breed: 'Golden Retriever',
      gender: 'male',
      dob: new Date('2024-07-31T00:00:00.000Z'),
      color: 'Kem',
      healthStatus: 'healthy',
    },
  });

  await prisma.mediaAsset.upsert({
    where: { id: ids.mediaId },
    update: {
      ownerUserId: ids.shelterId,
      purpose: 'adoption_listing',
      mimeType: 'image/webp',
      sizeBytes: 4096n,
      sha256: '7'.repeat(64),
      status: 'verified',
      storageKey: 'day71/test-only/golden.webp',
      publicUrl: 'https://example.invalid/day71/test-only/golden.webp',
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
      sha256: '7'.repeat(64),
      status: 'verified',
      storageKey: 'day71/test-only/golden.webp',
      publicUrl: 'https://example.invalid/day71/test-only/golden.webp',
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
      petName: 'Mochi Day71',
      species: 'dog',
      breed: 'Golden Retriever',
      ageLabel: '2 tuổi',
      description: 'Fixture thuần test cho Android Day 71.',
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
      petName: 'Mochi Day71',
      species: 'dog',
      breed: 'Golden Retriever',
      ageLabel: '2 tuổi',
      description: 'Fixture thuần test cho Android Day 71.',
      traits: ['Thân thiện', 'Hiền lành'],
      healthBadges: ['Đã tiêm phòng'],
      verificationBadges: ['Trạm đã xác minh'],
      latitude: 10.776889,
      longitude: 106.700806,
      status: 'available',
    },
  });

  await prisma.notification.upsert({
    where: { id: ids.notificationId },
    update: {
      userId: ids.qaUserId,
      petId: null,
      reminderId: null,
      type: 'rescue_update',
      title: 'Cập nhật cứu hộ Day 71',
      body: 'Thông báo synthetic test-only cho unread và deep-link.',
      readAt: null,
      deliveredAt: new Date(),
      dismissedAt: null,
      createdAt: new Date('2026-07-31T05:00:00.000Z'),
    },
    create: {
      id: ids.notificationId,
      userId: ids.qaUserId,
      type: 'rescue_update',
      title: 'Cập nhật cứu hộ Day 71',
      body: 'Thông báo synthetic test-only cho unread và deep-link.',
      deliveredAt: new Date(),
      createdAt: new Date('2026-07-31T05:00:00.000Z'),
    },
  });

  const notificationPreferences =
    await prisma.notificationPreference.findUnique({
      where: { userId: ids.qaUserId },
      select: {
        version: true,
        nearbyLostCases: true,
        chatMessages: true,
        adoptionUpdates: true,
        quietHoursEnabled: true,
        quietHoursStart: true,
        quietHoursEnd: true,
      },
    });

  writeRecord({
    schemaVersion: 1,
    day: 71,
    status: 'CREATED_AND_VERIFIED',
    synthetic: true,
    ids,
    notificationPreferences,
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
