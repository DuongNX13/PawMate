import { randomUUID } from 'node:crypto';

import { PrismaClient } from '@prisma/client';

import { createPrismaRetentionStore } from '../src/jobs/prisma-retention-store';

const enabled = process.env.PAWMATE_RETENTION_DB_INTEGRATION === '1';
const describeDatabase = enabled ? describe : describe.skip;
const databaseUrl =
  process.env.PAWMATE_RETENTION_TEST_DATABASE_URL ??
  'postgresql://pawmate:pawmate@localhost:5432/pawmate';

if (
  enabled &&
  !['localhost', '127.0.0.1', '::1'].includes(new URL(databaseUrl).hostname)
) {
  throw new Error('Retention tests delete data: local database only.');
}

// Events are dated far in the past so the cutoff never reaches other rows.
const CUTOFF = new Date('2001-01-01T00:00:00.000Z');
const BEFORE = new Date('2000-12-31T23:59:59.000Z');
const AFTER = new Date('2001-01-01T00:00:01.000Z');
const LIMIT = 100;

describeDatabase('Data retention on PostgreSQL', () => {
  const run = randomUUID();
  let prisma: PrismaClient;

  const addEvent = async (
    name: string,
    eventType: string,
    occurredAt: Date,
    processedAt: Date | null = null,
  ) => {
    const { id } = await prisma.outboxEvent.create({
      data: {
        topic: 'retention-test',
        eventType,
        aggregateType: 'retention_test',
        aggregateId: randomUUID(),
        payload: {},
        dedupeKey: `${run}:${name}`,
        occurredAt,
        availableAt: occurredAt,
        processedAt,
      },
      select: { id: true },
    });
    return id;
  };

  beforeAll(() => {
    prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  });

  afterAll(async () => {
    const owner = { email: { endsWith: `${run}@pawmate.test` } };
    await prisma.pet.deleteMany({ where: { user: owner } });
    await prisma.user.deleteMany({ where: owner });
    await prisma.outboxEvent.deleteMany({
      where: { dedupeKey: { startsWith: run } },
    });
    await prisma.$disconnect();
  });

  it('drops old events but never an unfinished account deletion', async () => {
    const chat = await addEvent(
      'chat',
      'adoption.chat_message_created.v1',
      BEFORE,
    );
    const donePurge = await addEvent(
      'done',
      'account.purge.v1',
      BEFORE,
      BEFORE,
    );
    const openPurge = await addEvent('open', 'account.purge.v1', BEFORE);
    const recent = await addEvent('recent', 'rescue.case_published.v1', AFTER);
    const retention = createPrismaRetentionStore(prisma);

    const found = await retention.find('outbox_events', CUTOFF, LIMIT);
    const ids = found.map((row) => row.id);

    expect([...ids].sort()).toEqual([chat, donePurge].sort());
    expect(found.every((row) => row.storageKeys.length === 0)).toBe(true);
    // Passing every id proves the delete itself refuses the open purge.
    await expect(
      retention.delete('outbox_events', [...ids, openPurge]),
    ).resolves.toBe(2);
    const left = await prisma.outboxEvent.findMany({
      where: { dedupeKey: { startsWith: run } },
      select: { id: true },
    });
    expect(left.map((row) => row.id).sort()).toEqual(
      [openPurge, recent].sort(),
    );
  });

  it('removes long-deleted pets with their records and keeps the rest', async () => {
    const { id: userId } = await prisma.user.create({
      data: { email: `retention-${run}@pawmate.test` },
      select: { id: true },
    });
    const addPet = async (name: string, deletedAt: Date | null) => {
      const pet = await prisma.pet.create({
        data: {
          userId,
          name,
          species: 'dog',
          deletedAt,
          healthRecords: {
            create: {
              createdByUserId: userId,
              recordType: 'checkup',
              title: name,
              recordDate: BEFORE,
            },
          },
        },
        select: { id: true },
      });
      return pet.id;
    };
    const old = await addPet('old', BEFORE);
    const recent = await addPet('recent', AFTER);
    const alive = await addPet('alive', null);
    const retention = createPrismaRetentionStore(prisma);

    const found = await retention.find('deleted_pets', CUTOFF, LIMIT);

    expect(found).toEqual([{ id: old, storageKeys: [], petPhotosOf: old }]);
    // Passing every id proves the delete itself refuses a living pet.
    await expect(retention.delete('deleted_pets', [old, alive])).resolves.toBe(
      1,
    );
    const pets = await prisma.pet.findMany({
      where: { userId },
      select: { id: true },
    });
    const records = await prisma.healthRecord.findMany({
      where: { createdByUserId: userId },
      select: { petId: true },
    });
    const kept = [recent, alive].sort();
    expect(pets.map((row) => row.id).sort()).toEqual(kept);
    expect(records.map((row) => row.petId).sort()).toEqual(kept);
  });
});
