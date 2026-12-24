import { randomUUID } from 'node:crypto';

import { PrismaClient } from '@prisma/client';

import {
  DELETED_USER_NAME,
  PrismaAccountDeletionStore,
} from '../src/features/account/persistence/prisma-account-deletion-store';
import { createPrismaRetentionStore } from '../src/jobs/prisma-retention-store';
import { PrismaAuthUserStore } from '../src/repositories/prisma-auth-user-store';

const enabled = process.env.PAWMATE_ACCOUNT_DB_INTEGRATION === '1';
const describeDatabase = enabled ? describe : describe.skip;
const databaseUrl =
  process.env.PAWMATE_ACCOUNT_TEST_DATABASE_URL ??
  'postgresql://pawmate:pawmate@localhost:5432/pawmate';

if (
  enabled &&
  !['localhost', '127.0.0.1', '::1'].includes(new URL(databaseUrl).hostname)
) {
  throw new Error('Account deletion tests erase data: local database only.');
}

const NOW = new Date();
const SECRET = 'noi-dung-rieng-tu';

describeDatabase('Account deletion on PostgreSQL', () => {
  jest.setTimeout(30_000);
  const run = randomUUID();
  const emailOf = (name: string) => `${name}-${run}@pawmate.test`;
  let prisma: PrismaClient;
  let store: PrismaAccountDeletionStore;

  const addUser = (name: string) =>
    prisma.user.create({
      data: {
        email: emailOf(name),
        displayName: `${SECRET} ${name}`,
        phone: '0912345678',
        passwordHash: 'hash',
        googleSub: `google-${name}-${run}`,
        emailVerified: true,
      },
    });
  const addMedia = (
    ownerUserId: string,
    purpose: 'rescue_case' | 'rescue_comment' | 'adoption_chat',
    link: object = {},
  ) =>
    prisma.mediaAsset.create({
      data: {
        ownerUserId,
        purpose,
        mimeType: 'image/jpeg',
        sizeBytes: 10n,
        sha256: 'a'.repeat(64),
        status: Object.keys(link).length > 0 ? 'attached' : 'verified',
        storageKey: `media/${randomUUID()}.jpg`,
        position: 0,
        verifiedAt: NOW,
        ...link,
      },
    });
  const addCase = async (ownerUserId: string) => {
    const shared = {
      ownerUserId,
      petName: 'Bong',
      species: 'dog' as const,
      breedOrColor: 'Vang',
      lostAt: new Date(NOW.getTime() - 3_600_000),
      areaLabel: 'Quan 1',
      identifyingFeatures: 'Vong co xanh',
    };
    const draft = await prisma.rescueCaseDraft.create({
      data: {
        ...shared,
        exactLatitude: 10.77,
        exactLongitude: 106.7,
        publishedAt: NOW,
      },
    });
    return prisma.rescueCase.create({
      data: {
        ...shared,
        sourceDraftId: draft.id,
        approximateLatitude: 10.77,
        approximateLongitude: 106.7,
        privateLocation: {
          create: { latitude: 10.77, longitude: 106.7 },
        },
        statusEvents: {
          create: {
            changedByUserId: ownerUserId,
            toStatus: 'missing',
            expectedVersion: 0,
            newVersion: 1,
          },
        },
      },
    });
  };
  const addListing = async (shelterId: string) => {
    const hero = await addMedia(shelterId, 'rescue_case');
    return prisma.adoptionListing.create({
      data: {
        shelterId,
        heroMediaId: hero.id,
        petName: 'Miu',
        species: 'cat',
        ageLabel: '1 tuoi',
        description: SECRET,
        latitude: 10.7,
        longitude: 106.7,
      },
      include: { heroMedia: true },
    });
  };
  const addRequest = async (
    listing: { id: string; shelterId: string },
    adopterUserId: string,
  ) => {
    const { shelterId } = listing;
    const request = await prisma.adoptionRequest.create({
      data: {
        listingId: listing.id,
        adopterUserId,
        shelterId,
        livingCondition: SECRET,
        petExperience: SECRET,
        carePlan: SECRET,
        note: SECRET,
        commitmentAccepted: true,
      },
    });
    const thread = await prisma.adoptionChatThread.create({
      data: { requestId: request.id, adopterUserId, shelterId },
    });
    await prisma.adoptionChatParticipant.createMany({
      data: [
        { threadId: thread.id, userId: adopterUserId, role: 'adopter' },
        { threadId: thread.id, userId: shelterId, role: 'shelter' },
      ],
    });
    const say = (senderUserId: string) =>
      prisma.adoptionChatMessage.create({
        data: { threadId: thread.id, senderUserId, body: SECRET },
      });
    return {
      request,
      thread,
      fromAdopter: await say(adopterUserId),
      fromShelter: await say(shelterId),
    };
  };
  const erase = async (userId: string) => {
    const job = await store.erase({ userId, providerUserId: 'sb-1', now: NOW });
    if (!job) throw new Error('Nothing was erased.');
    return job;
  };

  beforeAll(() => {
    prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
    store = new PrismaAccountDeletionStore(prisma);
  });
  afterAll(async () => {
    // Leaves no open listing or post behind for other suites on this database.
    const users = await prisma.user.findMany({
      where: { email: { contains: run }, deletedAt: null },
    });
    await users.reduce(async (previous, user) => {
      await previous;
      const job = await erase(user.id);
      await store.completePurge(job.id, NOW);
    }, Promise.resolve());
    await prisma.$disconnect();
  });

  it('keeps only an anonymous row and frees the email', async () => {
    const user = await addUser('identity');
    await erase(user.id);

    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(JSON.stringify(row)).not.toContain(run);
    expect(row).toMatchObject({
      displayName: DELETED_USER_NAME,
      passwordHash: null,
      phone: null,
      avatarUrl: null,
      googleSub: null,
      appleSub: null,
      emailVerified: false,
      deletedAt: NOW,
    });
    expect(await store.findActiveUserIdByEmail(user.email)).toBeUndefined();
    expect(await store.findActiveUserIdByEmail(row.email)).toBeUndefined();
    await expect(addUser('identity')).resolves.toBeDefined();
  });

  it('does not let a login that was already running restore the account', async () => {
    const user = await addUser('race');
    const users = new PrismaAuthUserStore(prisma);
    const stale = await users.findUserByEmail(user.email);
    await erase(user.id);
    await users.saveUser(stale!).catch(() => undefined);
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(JSON.stringify(row)).not.toContain(run);
  });

  it('removes pets, health, reminders, settings, drafts and sessions', async () => {
    const user = await addUser('care');
    const pet = await prisma.pet.create({
      data: { userId: user.id, name: 'Bong', species: 'dog' },
    });
    const own = { petId: pet.id, createdByUserId: user.id };
    await prisma.healthRecord.create({
      data: { ...own, recordType: 'note', recordDate: NOW, title: 'x' },
    });
    await prisma.reminder.create({
      data: { ...own, title: 'x', reminderAt: NOW },
    });
    await prisma.notification.create({
      data: { userId: user.id, type: 'x', title: 'x', body: 'x' },
    });
    await prisma.notificationPreference.create({ data: { userId: user.id } });
    await prisma.privacyDefault.create({ data: { userId: user.id } });
    await prisma.rescueCaseDraft.create({ data: { ownerUserId: user.id } });
    await prisma.session.create({
      data: { userId: user.id, refreshTokenHash: run, expiresAt: NOW },
    });

    const job = await erase(user.id);

    expect(job.petIds).toEqual([pet.id]);
    const where = { userId: user.id };
    const createdBy = { createdByUserId: user.id };
    expect(
      await Promise.all([
        prisma.pet.count({ where }),
        prisma.healthRecord.count({ where: createdBy }),
        prisma.reminder.count({ where: createdBy }),
        prisma.notification.count({ where }),
        prisma.notificationPreference.count({ where }),
        prisma.privacyDefault.count({ where }),
        prisma.session.count({ where }),
        prisma.rescueCaseDraft.count({ where: { ownerUserId: user.id } }),
      ]),
    ).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('removes reviews and votes, and lists only photos nobody else uses', async () => {
    const [user, other] = [await addUser('rev'), await addUser('rev-other')];
    const vets = await prisma.vet.findMany({ take: 2, select: { id: true } });
    const [own, shared] = [
      `https://x.test/${run}/own`,
      `https://x.test/${run}/s`,
    ];
    await prisma.review.create({
      data: {
        userId: user.id,
        vetId: vets[0].id,
        rating: 5,
        photoUrls: [own, shared],
      },
    });
    const theirs = await prisma.review.create({
      data: {
        userId: other.id,
        vetId: vets[1].id,
        rating: 4,
        photoUrls: [shared],
        helpfulCount: 1,
        helpfulVotes: { create: { userId: user.id } },
      },
    });

    const job = await erase(user.id);

    expect(job.reviewPhotoUrls).toEqual([own]);
    expect(await prisma.review.count({ where: { userId: user.id } })).toBe(0);
    expect(
      await prisma.review.findUnique({ where: { id: theirs.id } }),
    ).toMatchObject({ helpfulCount: 0 });
  });

  it('removes own rescue posts and blanks comments on other posts', async () => {
    const [user, other] = [await addUser('res'), await addUser('res-other')];
    const own = await addCase(user.id);
    const theirs = await addCase(other.id);
    const comment = (caseId: string, authorUserId: string) =>
      prisma.rescueComment.create({
        data: { caseId, authorUserId, body: SECRET },
      });
    const visitor = await comment(own.id, other.id);
    const mine = await comment(theirs.id, user.id);
    const media = [
      await addMedia(user.id, 'rescue_case', { caseId: own.id }),
      await addMedia(other.id, 'rescue_comment', { commentId: visitor.id }),
      await addMedia(user.id, 'rescue_comment', { commentId: mine.id }),
    ];

    const job = await erase(user.id);

    expect([...job.mediaKeys].sort()).toEqual(
      media.map((item) => item.storageKey).sort(),
    );
    expect(
      await prisma.rescueCase.count({ where: { ownerUserId: user.id } }),
    ).toBe(0);
    expect(
      await prisma.rescueCasePrivateLocation.count({
        where: { ownerUserId: user.id },
      }),
    ).toBe(0);
    const left = await prisma.rescueComment.findUniqueOrThrow({
      where: { id: mine.id },
      include: { author: true, media: true },
    });
    expect(left.body).not.toContain(SECRET);
    expect(left.author.displayName).toBe(DELETED_USER_NAME);
    expect(left.media).toEqual([]);
  });

  it('cancels an adopter request and blanks only their own messages', async () => {
    const [user, shelter] = [await addUser('ado'), await addUser('ado-sh')];
    const listing = await addListing(shelter.id);
    const { request, thread, fromAdopter, fromShelter } = await addRequest(
      listing,
      user.id,
    );
    const photo = await addMedia(user.id, 'adoption_chat', {
      adoptionChatMessageId: fromAdopter.id,
    });

    const job = await erase(user.id);

    expect(job.mediaKeys).toEqual([photo.storageKey]);
    const after = await prisma.adoptionRequest.findUniqueOrThrow({
      where: { id: request.id },
    });
    expect(after.status).toBe('cancelled');
    expect(JSON.stringify(after)).not.toContain(SECRET);
    const body = async (id: string) =>
      (await prisma.adoptionChatMessage.findUniqueOrThrow({ where: { id } }))
        .body;
    expect(await body(fromAdopter.id)).toBe(DELETED_USER_NAME);
    expect(await body(fromShelter.id)).toBe(SECRET);
    expect(
      (
        await prisma.adoptionChatThread.findUniqueOrThrow({
          where: { id: thread.id },
        })
      ).closedAt,
    ).toEqual(NOW);
    expect(
      await prisma.adoptionListing.findUnique({ where: { id: listing.id } }),
    ).toMatchObject({ status: 'available', deletedAt: null });
  });

  it('takes down shelter listings, cancels requests and tells the adopter', async () => {
    const [shelter, adopter] = [await addUser('sh'), await addUser('sh-ado')];
    const [requested, unused] = [
      await addListing(shelter.id),
      await addListing(shelter.id),
    ];
    const { request, fromAdopter } = await addRequest(requested, adopter.id);

    const job = await erase(shelter.id);

    expect([...job.mediaKeys].sort()).toEqual(
      [requested.heroMedia.storageKey, unused.heroMedia.storageKey].sort(),
    );
    expect(
      await prisma.adoptionListing.count({ where: { id: unused.id } }),
    ).toBe(0);
    expect(
      await prisma.adoptionListing.findUnique({ where: { id: requested.id } }),
    ).toMatchObject({
      status: 'closed',
      deletedAt: NOW,
      description: null,
      latitude: null,
      longitude: null,
    });
    const after = await prisma.adoptionRequest.findUniqueOrThrow({
      where: { id: request.id },
    });
    expect(after.status).toBe('cancelled');
    expect(after.carePlan).toBe(SECRET);
    expect(
      (
        await prisma.adoptionChatMessage.findUniqueOrThrow({
          where: { id: fromAdopter.id },
        })
      ).body,
    ).toBe(SECRET);
    expect(
      await prisma.notification.findMany({ where: { userId: adopter.id } }),
    ).toHaveLength(1);

    // The kept photo row is not a leftover: its file is already queued.
    expect(
      await store.eraseLeftovers({ userId: shelter.id, now: NOW }),
    ).toBeUndefined();

    // The kept hero photo row must not break the daily cleanup job.
    const later = new Date(NOW.getTime() + 60_000);
    const candidates = await createPrismaRetentionStore(prisma).find(
      'soft_deleted_media',
      later,
      1000,
    );
    expect(candidates.map((item) => item.id)).not.toContain(
      requested.heroMediaId,
    );
  });

  it('erases once when two confirmations arrive together', async () => {
    const user = await addUser('twice');
    const input = { userId: user.id, providerUserId: 'sb-1', now: NOW };
    const results = await Promise.all([store.erase(input), store.erase(input)]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it('removes rows written after the account was erased', async () => {
    const user = await addUser('late');
    await erase(user.id);
    const since = new Date(NOW.getTime() - 1000);
    expect(await store.listRecentlyDeletedUserIds(since, 1000)).toContain(
      user.id,
    );
    expect(
      await store.eraseLeftovers({ userId: user.id, now: NOW }),
    ).toBeUndefined();

    const pet = await prisma.pet.create({
      data: { userId: user.id, name: 'Bong', species: 'dog' },
    });
    const job = await store.eraseLeftovers({ userId: user.id, now: NOW });
    expect(job).toMatchObject({ petIds: [pet.id] });
    expect(await prisma.pet.count({ where: { userId: user.id } })).toBe(0);
  });

  it('never erases leftovers of an active account', async () => {
    const user = await addUser('active');
    await prisma.pet.create({
      data: { userId: user.id, name: 'Bong', species: 'dog' },
    });
    await store.eraseLeftovers({ userId: user.id, now: NOW });
    expect(await prisma.pet.count({ where: { userId: user.id } })).toBe(1);
  });

  it('keeps a job until it is completed, then forgets its keys', async () => {
    const user = await addUser('job');
    const job = await erase(user.id);
    const pendingIds = async () =>
      (await store.listPendingPurges(1000)).map((item) => item.id);

    await store.failPurge(job.id, 'down');
    expect(await pendingIds()).toContain(job.id);
    await store.completePurge(job.id, NOW);
    expect(await pendingIds()).not.toContain(job.id);
    expect(
      await prisma.outboxEvent.findUnique({ where: { id: job.id } }),
    ).toMatchObject({ payload: {}, attempts: 1 });
  });
});
