import { createLocalPreferenceRepository } from '../scripts/local-preference-repository';

const USER_ID = '59000000-0000-4000-8000-000000000001';

describe('Local preference repository', () => {
  it('keeps a saved change and refuses one made from an old version', async () => {
    const repository = createLocalPreferenceRepository();
    const change = {
      userId: USER_ID,
      expectedVersion: 1,
      nearbyLostCases: false,
      chatMessages: true,
      adoptionUpdates: true,
      quietHoursEnabled: true,
      quietHoursStart: '22:00',
      quietHoursEnd: '06:00',
    };

    await repository.updateNotificationPreferences(change);

    await expect(
      repository.getOrCreateNotificationPreferences(USER_ID),
    ).resolves.toMatchObject({
      version: 2,
      nearbyLostCases: false,
      quietHoursStart: '22:00',
    });
    await expect(
      repository.updateNotificationPreferences(change),
    ).rejects.toMatchObject({ reason: 'version_conflict' });
  });

  it('keeps privacy defaults apart for each account', async () => {
    const repository = createLocalPreferenceRepository();

    await repository.updatePrivacyDefaults({
      userId: USER_ID,
      expectedVersion: 1,
      hideHouseNumber: false,
      hidePhoneByDefault: false,
      reviewMediaBeforePublish: true,
    });

    await expect(
      repository.getOrCreatePrivacyDefaults(USER_ID),
    ).resolves.toMatchObject({ version: 2, hideHouseNumber: false });
    await expect(
      repository.getOrCreatePrivacyDefaults('another-user'),
    ).resolves.toMatchObject({ version: 1, hideHouseNumber: true });
  });
});
