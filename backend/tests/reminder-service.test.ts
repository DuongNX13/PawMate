import { createNotificationService } from '../src/services/notifications/notification-service';
import { type PetRecord } from '../src/services/pets/pet-service';
import { createReminderService } from '../src/services/reminders/reminder-service';

const USER = 'user-1';
const PET = 'pet-1';
const DAY_MS = 24 * 60 * 60 * 1000;

const setup = () => {
  const notifications = createNotificationService();
  const reminders = createReminderService({
    petReader: { get: async () => ({ id: PET }) as PetRecord },
    notificationService: notifications,
  });
  return { notifications, reminders };
};

const fromNow = (ms: number) => new Date(Date.now() + ms).toISOString();

describe('Reminder service', () => {
  it('creates one notification when the same reminder is processed at once', async () => {
    const { notifications, reminders } = setup();
    await reminders.create(USER, PET, {
      title: 'Tiêm phòng',
      reminderAt: fromNow(-1000),
      repeatRule: 'daily',
    });
    const now = new Date();

    const runs = await Promise.all(
      Array.from({ length: 5 }, () => reminders.processDueReminders(now)),
    );

    expect((await notifications.list(USER)).total).toBe(1);
    expect(runs.reduce((sum, run) => sum + run.processedCount, 0)).toBe(1);
  });

  it('notifies again for the next occurrence', async () => {
    const { notifications, reminders } = setup();
    await reminders.create(USER, PET, {
      title: 'Uống thuốc',
      reminderAt: fromNow(-1000),
      repeatRule: 'daily',
    });

    await reminders.processDueReminders(new Date());
    await reminders.processDueReminders(new Date(Date.now() + DAY_MS));

    expect((await notifications.list(USER)).total).toBe(2);
  });

  it('moves a repeating reminder to its next occurrence when done early', async () => {
    const { reminders } = setup();
    const reminderAt = fromNow(60_000);
    const { id } = await reminders.create(USER, PET, {
      title: 'Uống thuốc',
      reminderAt,
      repeatRule: 'daily',
    });

    const done = await reminders.markDone(USER, PET, id);

    expect(done.status).toBe('scheduled');
    expect(done.completedAt).toBeDefined();
    expect(done.nextTriggerAt).toBe(
      new Date(Date.parse(reminderAt) + DAY_MS).toISOString(),
    );
  });

  it('does not skip tomorrow when today was already announced', async () => {
    const { reminders } = setup();
    const reminderAt = fromNow(-1000);
    const { id } = await reminders.create(USER, PET, {
      title: 'Uống thuốc',
      reminderAt,
      repeatRule: 'daily',
    });
    await reminders.processDueReminders(new Date());

    const done = await reminders.markDone(USER, PET, id);

    expect(done.nextTriggerAt).toBe(
      new Date(Date.parse(reminderAt) + DAY_MS).toISOString(),
    );
  });

  it('returns to the usual hour after a snoozed occurrence is done', async () => {
    const { reminders } = setup();
    const reminderAt = fromNow(-1000);
    const { id } = await reminders.create(USER, PET, {
      title: 'Uống thuốc',
      reminderAt,
      repeatRule: 'daily',
    });
    await reminders.snooze(USER, PET, id, {
      snoozedUntil: fromNow(60 * 60 * 1000),
    });

    const done = await reminders.markDone(USER, PET, id);

    expect(done.snoozedUntil).toBeUndefined();
    expect(done.nextTriggerAt).toBe(
      new Date(Date.parse(reminderAt) + DAY_MS).toISOString(),
    );
  });

  it('finishes a one-time reminder', async () => {
    const { reminders } = setup();
    const { id } = await reminders.create(USER, PET, {
      title: 'Tiêm phòng',
      reminderAt: fromNow(60_000),
    });

    const done = await reminders.markDone(USER, PET, id);

    expect(done.status).toBe('done');
    expect(done.nextTriggerAt).toBeUndefined();
  });

  it('reminds again when an announced or snoozed reminder gets a new time', async () => {
    const { reminders } = setup();
    const { id } = await reminders.create(USER, PET, {
      title: 'Tiêm phòng',
      reminderAt: fromNow(-1000),
    });
    await reminders.processDueReminders(new Date());
    const reminderAt = fromNow(60_000);

    const moved = await reminders.update(USER, PET, id, { reminderAt });

    expect(moved).toMatchObject({
      status: 'scheduled',
      nextTriggerAt: reminderAt,
      snoozedUntil: undefined,
    });
  });

  it('keeps an announced reminder announced when only its title changes', async () => {
    const { reminders } = setup();
    const { id, reminderAt } = await reminders.create(USER, PET, {
      title: 'Tiêm phòng',
      reminderAt: fromNow(-1000),
    });
    await reminders.processDueReminders(new Date());

    const renamed = await reminders.update(USER, PET, id, {
      title: 'Tiêm dại',
      reminderAt,
    });

    expect(renamed.status).toBe('sent');
    expect(renamed.nextTriggerAt).toBeUndefined();
  });
});
