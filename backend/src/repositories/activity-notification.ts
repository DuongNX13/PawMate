import { type Prisma } from '@prisma/client';

export type ActivityNotification = {
  recipientUserId: string;
  // Includes the ID of the thread or case, so the app can open it.
  type: string;
  title: string;
  body: string;
  now: Date;
};

// Keeps one unread notification per thread or case: a burst of messages moves
// it to the top instead of filling the list.
export const notifyActivity = async (
  tx: Prisma.TransactionClient,
  { recipientUserId, type, title, body, now }: ActivityNotification,
) => {
  const refreshed = await tx.notification.updateMany({
    where: { userId: recipientUserId, type, readAt: null, dismissedAt: null },
    data: { createdAt: now, deliveredAt: now },
  });
  if (refreshed.count > 0) return;
  await tx.notification.create({
    data: {
      userId: recipientUserId,
      type,
      title,
      body,
      createdAt: now,
      deliveredAt: now,
    },
  });
};
