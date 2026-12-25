import { type PrismaClient } from '@prisma/client';

import { createLocalPreferenceRepository } from '../scripts/local-preference-repository';
import { createReminderPreferenceReader } from '../src/repositories/reminder-preference';
import { createPreferenceService } from '../src/services/preferences/preference-service';
import { createReminderService } from '../src/services/reminders/reminder-service';

const USER_ID = '59000000-0000-4000-8000-000000000001';
const OTHER_FIELDS = {
  nearbyLostCases: true,
  chatMessages: true,
  adoptionUpdates: true,
  quietHoursEnabled: false,
};

describe('Health reminder preference', () => {
  it('starts on, can be turned off alone, and older apps leave it as it is', async () => {
    const service = createPreferenceService({
      repository: createLocalPreferenceRepository(),
    });
    await expect(
      service.getNotificationPreferences(USER_ID),
    ).resolves.toMatchObject({ healthReminders: true });

    await expect(
      service.updateNotificationPreferences(USER_ID, {
        ...OTHER_FIELDS,
        expectedVersion: 1,
        healthReminders: false,
      }),
    ).resolves.toMatchObject({ healthReminders: false, chatMessages: true });

    await expect(
      service.updateNotificationPreferences(USER_ID, {
        ...OTHER_FIELDS,
        expectedVersion: 2,
      }),
    ).resolves.toMatchObject({ healthReminders: false });
  });

  it('refuses a value that is not a boolean', async () => {
    const service = createPreferenceService({
      repository: createLocalPreferenceRepository(),
    });
    await expect(
      service.updateNotificationPreferences(USER_ID, {
        ...OTHER_FIELDS,
        expectedVersion: 1,
        healthReminders: 'no',
      }),
    ).rejects.toMatchObject({ statusCode: 400, field: 'healthReminders' });
  });

  it.each([
    [true, 1],
    [false, 0],
  ])(
    'when it is %s, a due reminder moves on and sends %i notices',
    async (enabled, notices) => {
      const createReminderNotification = jest.fn().mockResolvedValue({});
      const reminders = createReminderService({
        petReader: { get: jest.fn().mockResolvedValue({}) },
        notificationService: { createReminderNotification },
        wantsNotification: async () => enabled,
      });
      await reminders.create(USER_ID, 'pet', {
        title: 'Tiêm phòng',
        reminderAt: '2026-01-01T00:00:00Z',
      });

      const result = await reminders.processDueReminders(
        new Date('2026-01-02T00:00:00Z'),
      );

      expect(result.processedCount).toBe(1);
      expect(result.items[0].status).toBe('sent');
      expect(createReminderNotification).toHaveBeenCalledTimes(notices);
    },
  );

  it('counts as on for an account that never opened its settings', async () => {
    const findUnique = jest
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ healthReminders: false });
    const wantsNotification = createReminderPreferenceReader({
      notificationPreference: { findUnique },
    } as unknown as PrismaClient);

    await expect(wantsNotification(USER_ID)).resolves.toBe(true);
    await expect(wantsNotification(USER_ID)).resolves.toBe(false);
  });
});
