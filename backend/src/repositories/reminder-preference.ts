import { type PrismaClient } from '@prisma/client';

/** Accounts that never opened their notification settings have no row yet. */
export const createReminderPreferenceReader =
  (prisma: PrismaClient) => async (userId: string) => {
    const preference = await prisma.notificationPreference.findUnique({
      where: { userId },
      select: { healthReminders: true },
    });
    return preference?.healthReminders ?? true;
  };
