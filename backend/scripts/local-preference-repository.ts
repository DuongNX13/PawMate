import {
  PreferencePersistenceDomainError,
  type NotificationPreferencesRecord,
  type PreferenceRepository,
  type PrivacyDefaultsRecord,
} from '../src/features/preferences/persistence/preference-repository';

type Versioned = { version: number; updatedAt: string };

const nextVersion = <T extends Versioned>(
  current: T,
  expectedVersion: number,
  changes: Partial<T>,
): T => {
  if (current.version !== expectedVersion) {
    throw new PreferencePersistenceDomainError(
      'version_conflict',
      'Preferences changed since they were loaded.',
    );
  }
  return {
    ...current,
    ...changes,
    version: current.version + 1,
    updatedAt: new Date().toISOString(),
  };
};

// Same starting values as the database defaults in prisma/schema.prisma.
export const createLocalPreferenceRepository = (): PreferenceRepository => {
  const notifications = new Map<string, NotificationPreferencesRecord>();
  const privacy = new Map<string, PrivacyDefaultsRecord>();

  const readNotifications = (userId: string) =>
    notifications.get(userId) ?? {
      userId,
      version: 1,
      nearbyLostCases: true,
      chatMessages: true,
      adoptionUpdates: true,
      healthReminders: true,
      quietHoursEnabled: false,
      updatedAt: new Date().toISOString(),
    };
  const readPrivacy = (userId: string) =>
    privacy.get(userId) ?? {
      userId,
      version: 1,
      hideHouseNumber: true,
      hidePhoneByDefault: true,
      reviewMediaBeforePublish: true,
      updatedAt: new Date().toISOString(),
    };

  return {
    getOrCreateNotificationPreferences: async (userId) =>
      readNotifications(userId),
    updateNotificationPreferences: async ({ expectedVersion, ...input }) => {
      const current = readNotifications(input.userId);
      const saved = nextVersion(
        current,
        expectedVersion,
        {
          ...input,
          healthReminders: input.healthReminders ?? current.healthReminders,
          quietHoursStart: input.quietHoursEnabled
            ? input.quietHoursStart
            : undefined,
          quietHoursEnd: input.quietHoursEnabled
            ? input.quietHoursEnd
            : undefined,
        },
      );
      notifications.set(input.userId, saved);
      return saved;
    },
    getOrCreatePrivacyDefaults: async (userId) => readPrivacy(userId),
    updatePrivacyDefaults: async ({ expectedVersion, ...input }) => {
      const saved = nextVersion(
        readPrivacy(input.userId),
        expectedVersion,
        input,
      );
      privacy.set(input.userId, saved);
      return saved;
    },
  };
};
