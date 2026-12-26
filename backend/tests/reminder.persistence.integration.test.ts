import { randomUUID } from 'node:crypto';

import { PrismaClient } from '@prisma/client';

import { PrismaNotificationStore } from '../src/repositories/prisma-notification-store';
import { PrismaReminderStore } from '../src/repositories/prisma-reminder-store';
import { createReminderPreferenceReader } from '../src/repositories/reminder-preference';
import { createNotificationService } from '../src/services/notifications/notification-service';
import { type PetRecord } from '../src/services/pets/pet-service';
import { createReminderService } from '../src/services/reminders/reminder-service';

const enabled = process.env.PAWMATE_ACCOUNT_DB_INTEGRATION === '1';
const describeDatabase = enabled ? describe : describe.skip;
const databaseUrl =
  process.env.PAWMATE_ACCOUNT_TEST_DATABASE_URL ??
  'postgresql://pawmate:pawmate@localhost:5432/pawmate';

if (
  enabled &&
  !['localhost', '127.0.0.1', '::1'].includes(new URL(databaseUrl).hostname)
) {
  throw new Error('Reminder tests change data: local database only.');
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const fromNow = (ms: number) => new Date(Date.now() + ms).toISOString();

describeDatabase('Reminders on PostgreSQL', () => {
  jest.setTimeout(30_000);
  let prisma: PrismaClient;
  let userId: string;
  let petId: string;
  let notifications: ReturnType<typeof createNotificationService>;
  let reminders: ReturnType<typeof createReminderService>;

  beforeAll(() => {
    prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
    notifications = createNotificationService({
      store: new PrismaNotificationStore(prisma),
    });
    reminders = createReminderService({
      petReader: { get: async (_, id) => ({ id }) as PetRecord },
      notificationService: notifications,
      store: new PrismaReminderStore(prisma),
      wantsNotification: createReminderPreferenceReader(prisma),
    });
  });

  beforeEach(async () => {
    const user = await prisma.user.create({
      data: {
        email: `reminder-${randomUUID()}@pawmate.test`,
        emailVerified: true,
        pets: {
          create: { name: 'Bong', species: 'dog', gender: 'male', breed: 'Ta' },
        },
      },
      include: { pets: true },
    });
    userId = user.id;
    petId = user.pets[0]!.id;
  });

  afterEach(async () => {
    await prisma.notification.deleteMany({ where: { userId } });
    await prisma.reminder.deleteMany({ where: { createdByUserId: userId } });
    await prisma.user.delete({ where: { id: userId } });
  });

  afterAll(() => prisma.$disconnect());

  it('announces one occurrence once when five devices open together', async () => {
    await reminders.create(userId, petId, {
      title: 'Tiêm phòng',
      reminderAt: fromNow(-MINUTE_MS),
    });
    const now = new Date();

    const runs = await Promise.all(
      Array.from({ length: 5 }, () =>
        reminders.processDueRemindersForUser(userId, now),
      ),
    );

    expect((await notifications.list(userId)).total).toBe(1);
    expect(runs.reduce((sum, run) => sum + run.processedCount, 0)).toBe(1);
  });

  it('sends no notice to an owner who turned health reminders off', async () => {
    await prisma.notificationPreference.create({
      data: { userId, healthReminders: false },
    });
    await reminders.create(userId, petId, {
      title: 'Tiêm phòng',
      reminderAt: fromNow(-MINUTE_MS),
    });

    const run = await reminders.processDueRemindersForUser(userId);

    expect(run.processedCount).toBe(1);
    expect((await notifications.list(userId)).total).toBe(0);
  });

  it('stays quiet about a deleted pet', async () => {
    await reminders.create(userId, petId, {
      title: 'Tiêm phòng',
      reminderAt: fromNow(-MINUTE_MS),
    });
    await prisma.pet.update({
      where: { id: petId },
      data: { deletedAt: new Date() },
    });

    const run = await reminders.processDueRemindersForUser(userId);

    expect(run.processedCount).toBe(0);
    expect((await notifications.list(userId)).total).toBe(0);
  });

  it('keeps announced and finished reminders in the list of their month', async () => {
    const range = { from: fromNow(-3 * HOUR_MS), to: fromNow(3 * HOUR_MS) };
    const announced = await reminders.create(userId, petId, {
      title: 'Đã báo',
      reminderAt: fromNow(-MINUTE_MS),
    });
    await reminders.processDueRemindersForUser(userId);
    const finished = await reminders.create(userId, petId, {
      title: 'Đã xong',
      reminderAt: fromNow(HOUR_MS),
    });
    await reminders.markDone(userId, petId, finished.id);

    const open = await reminders.list(userId, petId, range);
    const all = await reminders.list(userId, petId, {
      ...range,
      includeDone: true,
    });

    expect(open.items.map(({ id }) => id)).toEqual([announced.id]);
    expect(all.items.map(({ id }) => id)).toEqual([announced.id, finished.id]);
  });
});
