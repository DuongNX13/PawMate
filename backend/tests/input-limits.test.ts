import { loadEnv } from '../src/config/env';
import { createHealthRecordService } from '../src/services/health/health-record-service';
import { createPetService } from '../src/services/pets/pet-service';
import { createReminderService } from '../src/services/reminders/reminder-service';
import { createRescueWriteService } from '../src/services/rescue/rescue-write-service';
import { type RescueRepository } from '../src/features/rescue/persistence/rescue-repository';

const USER_ID = '59000000-0000-4000-8000-000000000001';
const DRAFT_ID = '59000000-0000-4000-8000-000000000002';
const PET = {
  name: 'Bông',
  species: 'dog',
  breed: 'Poodle',
  color: 'Trắng',
};
const NOW = new Date('2026-12-25T03:00:00.000Z');
const minutesFromNow = (minutes: number) =>
  new Date(NOW.getTime() + minutes * 60_000).toISOString();

const pets = () => createPetService(loadEnv());
const petReader = { get: jest.fn().mockResolvedValue({}) };

describe('Input limits', () => {
  beforeEach(() => jest.useFakeTimers({ now: NOW.getTime(), doNotFake: ['nextTick'] }));
  afterEach(() => jest.useRealTimers());

  describe('pets', () => {
    it('accepts a birth date of today in Vietnam during the first hours', async () => {
      jest.setSystemTime(Date.parse('2026-12-24T18:00:00.000Z'));

      await expect(
        pets().create(USER_ID, { ...PET, dob: '2026-12-25' }),
      ).resolves.toMatchObject({ dob: '2026-12-25' });
      await expect(
        pets().create(USER_ID, { ...PET, dob: '2026-12-26' }),
      ).rejects.toMatchObject({ statusCode: 400, field: 'dob' });
    });

    it('refuses a neutered flag that is not a boolean', async () => {
      const service = pets();
      const isNeutered = 'false' as unknown as boolean;
      const pet = await service.create(USER_ID, PET);

      await expect(
        service.create(USER_ID, { ...PET, isNeutered }),
      ).rejects.toMatchObject({ statusCode: 400, field: 'isNeutered' });
      await expect(
        service.update(USER_ID, pet.id, { isNeutered }),
      ).rejects.toMatchObject({ statusCode: 400, field: 'isNeutered' });
    });
  });

  describe('reminders', () => {
    const service = () =>
      createReminderService({
        petReader,
        notificationService: { createReminderNotification: jest.fn() },
      });
    const create = (reminders: ReturnType<typeof service>, input = {}) =>
      reminders.create(USER_ID, 'pet', {
        title: 'Tái khám',
        reminderAt: minutesFromNow(60),
        ...input,
      });

    it('refuses a one-time reminder in the past but allows the current minute', async () => {
      await expect(
        create(service(), { reminderAt: minutesFromNow(-60) }),
      ).rejects.toMatchObject({ statusCode: 400, field: 'reminderAt' });
      await expect(
        create(service(), { reminderAt: minutesFromNow(-1) }),
      ).resolves.toBeDefined();
    });

    it('lets a repeating reminder start in the past', async () => {
      await expect(
        create(service(), {
          reminderAt: minutesFromNow(-60),
          repeatRule: 'daily',
        }),
      ).resolves.toBeDefined();
    });

    it('refuses moving or snoozing a reminder into the past', async () => {
      const reminders = service();
      const { id } = await create(reminders);

      await expect(
        reminders.update(USER_ID, 'pet', id, {
          reminderAt: minutesFromNow(-60),
        }),
      ).rejects.toMatchObject({ statusCode: 400, field: 'reminderAt' });
      await expect(
        reminders.snooze(USER_ID, 'pet', id, {
          snoozedUntil: minutesFromNow(-60),
        }),
      ).rejects.toMatchObject({ statusCode: 400, field: 'snoozedUntil' });
    });

    it('still lets an overdue snoozed reminder be renamed', async () => {
      const reminders = service();
      const { id } = await create(reminders);
      const snoozedUntil = minutesFromNow(120);
      await reminders.snooze(USER_ID, 'pet', id, { snoozedUntil });
      jest.setSystemTime(Date.parse(minutesFromNow(600)));

      await expect(
        reminders.update(USER_ID, 'pet', id, {
          title: 'Tên mới',
          reminderAt: snoozedUntil,
        }),
      ).resolves.toMatchObject({ title: 'Tên mới' });
    });

    it('refuses a time zone that does not exist', async () => {
      await expect(
        create(service(), { timezone: 'Mars/Phobos' }),
      ).rejects.toMatchObject({ statusCode: 400, field: 'timezone' });
      await expect(
        create(service(), { timezone: 'Asia/Ho_Chi_Minh' }),
      ).resolves.toBeDefined();
    });
  });

  it('takes health events up to ten years ahead, like the date picker', async () => {
    const records = createHealthRecordService({ petReader });
    const create = (date: string) =>
      records.create(USER_ID, 'pet', { type: 'vaccination', date });

    await expect(create('2099-01-01')).rejects.toMatchObject({
      statusCode: 400,
      field: 'date',
    });
    // The app offers 3650 days ahead.
    await expect(create('2036-12-22')).resolves.toBeDefined();
    await expect(create('2027-01-20')).resolves.toBeDefined();
  });

  it('refuses a lost time in the future', async () => {
    const updateDraft = jest.fn().mockResolvedValue({ mediaIds: [] });
    const service = createRescueWriteService({
      repository: { updateDraft } as unknown as RescueRepository,
      now: () => NOW,
    });
    const update = (lostAt: string) =>
      service.updateDraft(USER_ID, DRAFT_ID, {
        expectedVersion: 1,
        lostAt,
      });

    await expect(update(minutesFromNow(24 * 60))).rejects.toMatchObject({
      statusCode: 400,
      field: 'lostAt',
    });
    expect(updateDraft).not.toHaveBeenCalled();
  });
});
