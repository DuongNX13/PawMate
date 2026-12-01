const fs = require('node:fs');
const path = require('node:path');
const {
  PrismaClient,
} = require('../../../backend/node_modules/@prisma/client');

const root = path.resolve(__dirname, '..', '..', '..');
const outputPath = path.join(
  root,
  'output-evidence',
  'day70',
  'day70-fixture-cleanup.json',
);
const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public';
const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
const ids = {
  adoptionShelterId: '69000000-0000-4000-8000-000000000001',
  adoptionMediaId: '69000000-0000-4000-8000-000000000002',
  adoptionListingId: '69000000-0000-4000-8000-000000000003',
  rescueOwnerId: '70000000-0000-4000-8000-000000000001',
  rescueDraftId: '70000000-0000-4000-8000-000000000002',
  rescueCaseId: '70000000-0000-4000-8000-000000000003',
  rescueMediaId: '70000000-0000-4000-8000-000000000004',
  homePetId: '70000000-0000-4000-8000-000000000010',
};

const counts = async () => {
  const qaUser = await prisma.user.findUnique({
    where: { email: 'qa.owner.01@pawmate.test' },
    select: { id: true },
  });
  return {
    adoptionRequests: await prisma.adoptionRequest.count({
      where: { listingId: ids.adoptionListingId },
    }),
    adoptionListings: await prisma.adoptionListing.count({
      where: { id: ids.adoptionListingId },
    }),
    adoptionShelters: await prisma.user.count({
      where: { id: ids.adoptionShelterId },
    }),
    adoptionMedia: await prisma.mediaAsset.count({
      where: { id: ids.adoptionMediaId },
    }),
    rescueCases: await prisma.rescueCase.count({
      where: { id: ids.rescueCaseId },
    }),
    rescueDrafts: await prisma.rescueCaseDraft.count({
      where: { id: ids.rescueDraftId },
    }),
    rescueOwners: await prisma.user.count({
      where: { id: ids.rescueOwnerId },
    }),
    rescueMedia: await prisma.mediaAsset.count({
      where: { id: ids.rescueMediaId },
    }),
    homePets: await prisma.pet.count({ where: { id: ids.homePetId } }),
    qaSessions: qaUser
      ? await prisma.session.count({ where: { userId: qaUser.id } })
      : 0,
  };
};

const main = async () => {
  const before = await counts();
  const qaUser = await prisma.user.findUnique({
    where: { email: 'qa.owner.01@pawmate.test' },
    select: { id: true },
  });
  await prisma.$transaction(async (tx) => {
    await tx.adoptionRequest.deleteMany({
      where: { listingId: ids.adoptionListingId },
    });
    await tx.adoptionDecisionRecord.deleteMany({
      where: { listingId: ids.adoptionListingId },
    });
    await tx.adoptionListing.deleteMany({
      where: { id: ids.adoptionListingId },
    });
    await tx.mediaAsset.deleteMany({ where: { id: ids.adoptionMediaId } });
    await tx.user.deleteMany({ where: { id: ids.adoptionShelterId } });

    await tx.mediaAsset.deleteMany({ where: { id: ids.rescueMediaId } });
    await tx.rescueCase.deleteMany({ where: { id: ids.rescueCaseId } });
    await tx.rescueCaseDraft.deleteMany({ where: { id: ids.rescueDraftId } });
    await tx.user.deleteMany({ where: { id: ids.rescueOwnerId } });

    await tx.pet.deleteMany({ where: { id: ids.homePetId } });
    if (qaUser) {
      await tx.session.deleteMany({ where: { userId: qaUser.id } });
    }
  });
  const after = await counts();
  const status = Object.values(after).every((value) => value === 0)
    ? 'PASS'
    : 'FAIL';
  const result = {
    schemaVersion: 1,
    day: 70,
    status,
    syntheticFixturesOnly: true,
    reusableQaUserPreserved: true,
    authSessionsRevoked: true,
    ids,
    before,
    after,
    cleanedAt: new Date().toISOString(),
  };
  fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (status !== 'PASS') {
    process.exitCode = 1;
  }
};

main()
  .catch((error) => {
    process.stderr.write(`${error.stack ?? error}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

