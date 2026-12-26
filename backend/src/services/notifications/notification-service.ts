import { createHash } from 'node:crypto';

import { AppError } from '../../errors/app-error';
import { NOTIFICATION_ERROR_CODES } from '../../errors/error-codes';
import { isUuid } from '../shared/uuid';

export type NotificationRecord = {
  id: string;
  userId: string;
  petId?: string;
  reminderId?: string;
  type: string;
  title: string;
  body: string;
  readAt?: string;
  deliveredAt?: string;
  dismissedAt?: string;
  createdAt: string;
};

export type NotificationListInput = {
  limit?: number;
  cursor?: string;
  unreadOnly?: boolean;
};

export type NotificationListResult = {
  items: NotificationRecord[];
  nextCursor?: string;
  total: number;
  unreadCount: number;
  limit: number;
};

export type CreateReminderNotificationInput = {
  userId: string;
  petId: string;
  reminderId: string;
  title: string;
  body: string;
  triggeredAt: string;
  now?: Date;
};

export type NotificationStore = {
  listByUser: (
    userId: string,
    input: {
      limit: number;
      cursor?: string;
      unreadOnly?: boolean;
    },
  ) => Promise<NotificationListResult>;
  findById: (notificationId: string) => Promise<NotificationRecord | undefined>;
  save: (notification: NotificationRecord) => Promise<void>;
  createIfAbsent: (notification: NotificationRecord) => Promise<void>;
  markAllRead: (userId: string, readAt: string) => Promise<number>;
};

export type NotificationService = ReturnType<typeof createNotificationService>;

class InMemoryNotificationStore implements NotificationStore {
  private readonly notifications = new Map<string, NotificationRecord>();

  async listByUser(
    userId: string,
    input: {
      limit: number;
      cursor?: string;
      unreadOnly?: boolean;
    },
  ): Promise<NotificationListResult> {
    const sorted = [...this.notifications.values()]
      .filter(
        (notification) =>
          notification.userId === userId &&
          !notification.dismissedAt &&
          (!input.unreadOnly || !notification.readAt),
      )
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    const unreadCount = [...this.notifications.values()].filter(
      (notification) =>
        notification.userId === userId &&
        !notification.dismissedAt &&
        !notification.readAt,
    ).length;
    const startIndex = input.cursor
      ? sorted.findIndex((notification) => notification.id === input.cursor) + 1
      : 0;
    const safeStartIndex = Math.max(startIndex, 0);
    const page = sorted.slice(safeStartIndex, safeStartIndex + input.limit);

    return {
      items: page,
      nextCursor:
        safeStartIndex + input.limit < sorted.length
          ? page.at(-1)?.id
          : undefined,
      total: sorted.length,
      unreadCount,
      limit: input.limit,
    };
  }

  async findById(notificationId: string) {
    return this.notifications.get(notificationId);
  }

  async save(notification: NotificationRecord) {
    this.notifications.set(notification.id, notification);
  }

  async createIfAbsent(notification: NotificationRecord) {
    if (!this.notifications.has(notification.id)) await this.save(notification);
  }

  async markAllRead(userId: string, readAt: string) {
    const unreadNotifications = [...this.notifications.values()].filter(
      (notification) =>
        notification.userId === userId &&
        !notification.dismissedAt &&
        !notification.readAt,
    );
    unreadNotifications.forEach((notification) => {
      this.notifications.set(notification.id, {
        ...notification,
        readAt,
      });
    });

    return unreadNotifications.length;
  }
}

const validateCursor = (value?: string) => {
  const cursor = value?.trim() || undefined;
  if (cursor && !isUuid(cursor)) {
    throw new AppError(
      NOTIFICATION_ERROR_CODES.invalidInput,
      'Vị trí trang không hợp lệ.',
      400,
      'cursor',
    );
  }
  return cursor;
};

const validateLimit = (value?: number) => {
  const limit = value ?? 20;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new AppError(
      NOTIFICATION_ERROR_CODES.invalidInput,
      'Limit phải nằm trong khoảng 1-50.',
      400,
      'limit',
    );
  }

  return limit;
};

const requireOwnedNotification = async (
  store: NotificationStore,
  userId: string,
  notificationId: string,
) => {
  const notification = isUuid(notificationId)
    ? await store.findById(notificationId)
    : undefined;
  if (
    !notification ||
    notification.userId !== userId ||
    notification.dismissedAt
  ) {
    throw new AppError(
      NOTIFICATION_ERROR_CODES.notFound,
      'Không tìm thấy thông báo này.',
      404,
    );
  }

  return notification;
};

const UUID_HEX_GROUPS = /^(.{8})(.{4})(.{4})(.{4})(.{12}).*$/;

// Two runs that announce the same occurrence must write the same row.
const occurrenceId = (reminderId: string, triggeredAt: string) =>
  createHash('sha256')
    .update(`${reminderId}|${triggeredAt}`)
    .digest('hex')
    .replace(UUID_HEX_GROUPS, '$1-$2-$3-$4-$5');

export const createNotificationService = (
  dependencies: {
    store?: NotificationStore;
  } = {},
) => {
  const store = dependencies.store ?? new InMemoryNotificationStore();

  return {
    async list(userId: string, input: NotificationListInput = {}) {
      return store.listByUser(userId, {
        limit: validateLimit(input.limit),
        cursor: validateCursor(input.cursor),
        unreadOnly: Boolean(input.unreadOnly),
      });
    },

    async createReminderNotification(input: CreateReminderNotificationInput) {
      const now = input.now ?? new Date();
      const timestamp = now.toISOString();
      const notification: NotificationRecord = {
        id: occurrenceId(input.reminderId, input.triggeredAt),
        userId: input.userId,
        petId: input.petId,
        reminderId: input.reminderId,
        type: 'reminder_due',
        title: input.title.trim(),
        body: input.body.trim(),
        deliveredAt: timestamp,
        createdAt: timestamp,
      };

      await store.createIfAbsent(notification);
      return notification;
    },

    async markRead(userId: string, notificationId: string) {
      const notification = await requireOwnedNotification(
        store,
        userId,
        notificationId,
      );
      if (notification.readAt) {
        return notification;
      }

      const nextNotification = {
        ...notification,
        readAt: new Date().toISOString(),
      };
      await store.save(nextNotification);
      return nextNotification;
    },

    async markAllRead(userId: string) {
      return {
        updatedCount: await store.markAllRead(userId, new Date().toISOString()),
      };
    },

    async dismiss(userId: string, notificationId: string) {
      const notification = await requireOwnedNotification(
        store,
        userId,
        notificationId,
      );
      const nextNotification = {
        ...notification,
        dismissedAt: new Date().toISOString(),
      };
      await store.save(nextNotification);
      return nextNotification;
    },
  };
};
