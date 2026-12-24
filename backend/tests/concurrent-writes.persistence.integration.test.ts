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
    await prisma.vet.deleteMany({ where: { externalId: run } });
    await prisma.$disconnect();
  });

  const pets = () =>
    createPetService(buildTestConfig(), { store: new PrismaPetStore(prisma) });

  it('counts every helpful tap in turn', async () => {
    const vetId = randomUUID();
    await prisma.$executeRaw`
      INSERT INTO public.vets (id, external_id, name, address, location, updated_at)
      VALUES (${vetId}::uuid, ${run}, 'Pet Health', '1 Test',
        ST_SetSRID(ST_MakePoint(108.2, 16.05), 4326)::geography, now())
    `;
    const store = new PrismaReviewStore(prisma);
    const review = await store.createReview({
      vetId,
      userId: userIds[0]!,
      rating: 5,
      photoUrls: [],
      isAnonymous: false,
      isVerifiedVisit: false,
      createdAt: new Date(),
    });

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
