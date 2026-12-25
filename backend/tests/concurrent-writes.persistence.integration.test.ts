import { randomUUID } from 'node:crypto';

import { PrismaClient } from '@prisma/client';

import { PrismaAuthUserStore } from '../src/repositories/prisma-auth-user-store';
import { PrismaPetStore } from '../src/repositories/prisma-pet-store';
import { PrismaReviewStore } from '../src/repositories/prisma-review-store';
import { createAuthService } from '../src/services/auth/auth-service';
import { createPetService } from '../src/services/pets/pet-service';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const enabled = process.env.PAWMATE_ACCOUNT_DB_INTEGRATION === '1';
const describeDatabase = enabled ? describe : describe.skip;
const databaseUrl =
  process.env.PAWMATE_ACCOUNT_TEST_DATABASE_URL ??
  'postgresql://pawmate:pawmate@localhost:5432/pawmate';

if (
  enabled &&
  !['localhost', '127.0.0.1', '::1'].includes(new URL(databaseUrl).hostname)
) {
  throw new Error('Concurrency tests change data: local database only.');
}

const newPet = (microchip?: string) => ({
  name: 'Bong',
  species: 'dog',
  breed: 'Ta',
  color: 'Den',
  gender: 'male',
  microchip,
});

const rejectedReasons = (results: PromiseSettledResult<unknown>[]) =>
  results.flatMap((result) =>
    result.status === 'rejected' ? [result.reason as unknown] : [],
  );

describeDatabase('Writes at the same moment on PostgreSQL (BUG-016)', () => {
  jest.setTimeout(60_000);
  const run = randomUUID();
  let prisma: PrismaClient;
  let userIds: string[];

  beforeAll(async () => {
    prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
    const users = await Promise.all(
      [0, 1].map((index) =>
        prisma.user.create({
          data: { email: `race-${index}-${run}@pawmate.test` },
        }),
      ),
    );
    userIds = users.map((user) => user.id);
  });

  afterAll(async () => {
    await prisma.pet.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { email: { contains: run } } });
    await prisma.vet.deleteMany({
      where: { externalId: { startsWith: run } },
    });
    await prisma.$disconnect();
  });

  const addVet = async () => {
    const vetId = randomUUID();
    await prisma.$executeRaw`
      INSERT INTO public.vets (id, external_id, name, address, location, updated_at)
      VALUES (${vetId}::uuid, ${`${run}-${vetId}`}, 'Pet Health', '1 Test',
        ST_SetSRID(ST_MakePoint(108.2, 16.05), 4326)::geography, now())
    `;
    return vetId;
  };
  const addReviewers = async (count: number) => {
    const reviewers = await Promise.all(
      Array.from({ length: count }, (_, index) =>
        prisma.user.create({
          data: { email: `rater-${index}-${randomUUID()}-${run}@pawmate.test` },
        }),
      ),
    );
    return reviewers.map((reviewer) => reviewer.id);
  };
  const newReview = (vetId: string, userId: string, rating: number) => ({
    vetId,
    userId,
    rating,
    photoUrls: [],
    isAnonymous: false,
    isVerifiedVisit: false,
    createdAt: new Date(),
  });

  const pets = () =>
    createPetService(buildTestConfig(), { store: new PrismaPetStore(prisma) });

  it('counts every helpful tap in turn', async () => {
    const vetId = await addVet();
    const store = new PrismaReviewStore(prisma);
    const review = await store.createReview(newReview(vetId, userIds[0]!, 5));

    const taps = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        store.toggleHelpful(review.id, userIds[1]!, new Date()),
      ),
    );

    expect(rejectedReasons(taps)).toEqual([]);
    const { items } = await store.listReviews(vetId, {
      limit: 1,
      sort: 'newest',
    });
    expect(items[0]!.helpfulCount).toBe(1);
  });

  it('keeps every rating posted together in the clinic score (BUG-015)', async () => {
    const store = new PrismaReviewStore(prisma);
    const vetId = await addVet();
    const reviewers = await addReviewers(3);
    const untilWaiting = async (count: number): Promise<void> => {
      const [locks] = await prisma.$queryRaw<{ count: number }[]>`
        SELECT count(*)::int AS count FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'
      `;
      if (locks!.count < count) await untilWaiting(count);
    };
    let posted: Promise<PromiseSettledResult<unknown>[]> | undefined;

    // Holding the clinic row makes all three wait at the same point.
    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`
          UPDATE public.vets SET updated_at = now() WHERE id = ${vetId}::uuid
        `;
        posted = Promise.allSettled(
          reviewers.map((userId, index) =>
            store.createReview(newReview(vetId, userId, index + 1)),
          ),
        );
        await untilWaiting(reviewers.length);
      },
      { timeout: 10_000 },
    );

    expect(rejectedReasons(await posted!)).toEqual([]);
    const vet = await prisma.vet.findUniqueOrThrow({ where: { id: vetId } });
    expect([vet.reviewCount, Number(vet.averageRating)]).toEqual([3, 2]);
  });

  it.each([1, 2, 3])(
    'counts every report sent together, round %i (BUG-015)',
    async () => {
      const store = new PrismaReviewStore(prisma);
      const vetId = await addVet();
      const [author, ...reporters] = await addReviewers(6);
      const review = await store.createReview(newReview(vetId, author!, 1));
      const reports = await Promise.allSettled(
        reporters.map((reporterId) =>
          store.reportReview({
            reviewId: review.id,
            reporterId,
            reason: 'spam',
            createdAt: new Date(),
          }),
        ),
      );

      expect(rejectedReasons(reports)).toEqual([]);
      const saved = await prisma.review.findUniqueOrThrow({
        where: { id: review.id },
      });
      const vet = await prisma.vet.findUniqueOrThrow({ where: { id: vetId } });
      expect([saved.reportCount, saved.status, vet.reviewCount]).toEqual([
        5,
        'hidden',
        0,
      ]);
    },
  );

  it('answers 409 when two people save the same microchip', async () => {
    const microchip = `MC-${run.slice(0, 8)}`;
    const results = await Promise.allSettled(
      userIds.map((userId) => pets().create(userId, newPet(microchip))),
    );

    expect(rejectedReasons(results)).toEqual([
      expect.objectContaining({ statusCode: 409, field: 'microchip' }),
    ]);
  });

  it('lets the microchip of a deleted pet be used again', async () => {
    const microchip = `DEL-${run.slice(0, 8)}`;
    const first = await pets().create(userIds[0]!, newPet(microchip));
    await pets().remove(userIds[0]!, first.id);

    await expect(
      pets().create(userIds[1]!, newPet(microchip)),
    ).resolves.toMatchObject({ microchip });
  });

  it('forgets a microchip the owner cleared', async () => {
    const microchip = `CLR-${run.slice(0, 8)}`;
    const pet = await pets().create(userIds[0]!, newPet(microchip));
    await pets().update(userIds[0]!, pet.id, { microchip: null });

    await expect(pets().get(userIds[0]!, pet.id)).resolves.toMatchObject({
      microchip: undefined,
    });
  });

  it('forgets a weight the owner cleared (BUG-040)', async () => {
    const pet = await pets().create(userIds[0]!, {
      ...newPet(`WGT-${run.slice(0, 8)}`),
      weight: 4.2,
    });
    await pets().update(userIds[0]!, pet.id, { weight: null });

    await expect(pets().get(userIds[0]!, pet.id)).resolves.toMatchObject({
      weight: undefined,
    });
  });

  it('gives the same answer to two sign-ups with one email', async () => {
    const auth = createAuthService({
      config: buildTestConfig(),
      userStore: new PrismaAuthUserStore(prisma),
    });
    const email = `twice-${run}@pawmate.test`;
    const results = await Promise.allSettled(
      Array.from({ length: 4 }, () =>
        auth.register({ email, password: `Aa1!${run}`, phone: '0901234567' }),
      ),
    );

    expect(rejectedReasons(results)).toEqual([]);
    await expect(prisma.user.count({ where: { email } })).resolves.toBe(1);
  });
});
