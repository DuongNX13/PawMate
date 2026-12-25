import { randomUUID } from 'node:crypto';

import { AppError } from '../../errors/app-error';
import { REMINDER_ERROR_CODES } from '../../errors/error-codes';
import { type NotificationService } from '../notifications/notification-service';
import { type PetRecord } from '../pets/pet-service';
import { isKnownTimeZone, isPast } from '../shared/time-limits';
import { isUuid } from '../shared/uuid';
import { nextOccurrence } from './reminder-recurrence';

export type ReminderRepeatRule = 'none' | 'daily' | 'weekly' | 'monthly';

export type ReminderStatus = 'scheduled' | 'sent' | 'cancelled' | 'done';

export type ReminderRecord = {
  id: string;
  petId: string;
  createdByUserId: string;
  title: string;
  note?: string;
  reminderAt: string;
  nextTriggerAt?: string;
  lastTriggeredAt?: string;
  repeatRule: ReminderRepeatRule;
  timezone: string;
  status: ReminderStatus;
  completedAt?: string;
  cancelledAt?: string;
  snoozedUntil?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
};

export type ReminderListInput = {
  limit?: number;
  cursor?: string;
  from?: string;
  to?: string;
  includeDone?: boolean;
};

export type ReminderListResult = {
  items: ReminderRecord[];
  nextCursor?: string;
  total: number;
  limit: number;
};

export type CreateReminderInput = {
  title?: string;
  note?: string;
  reminderAt?: string;
  repeatRule?: string;
  timezone?: string;
};

export type UpdateReminderInput = Partial<CreateReminderInput>;

export type SnoozeReminderInput = {
  snoozedUntil?: string;
};

export type ReminderStore = {
  listByPet: (
    petId: string,
    input: {
      limit: number;
      cursor?: string;
      from?: string;
      to?: string;
      includeDone?: boolean;
    },
  ) => Promise<ReminderListResult>;
  findById: (reminderId: string) => Promise<ReminderRecord | undefined>;
  save: (reminder: ReminderRecord) => Promise<void>;
  /**
   * Saves only if the reminder is still waiting for `expectedTriggerAt`; false
   * means another run, or the owner, changed it first.
   */
  advance: (
    reminder: ReminderRecord,
    expectedTriggerAt: string,
  ) => Promise<boolean>;
  listDue: (
    now: string,
    limit: number,
    input?: { createdByUserId?: string },
  ) => Promise<ReminderRecord[]>;
};

export type ReminderService = ReturnType<typeof createReminderService>;

type PetReader = {
  get: (userId: string, petId: string) => Promise<PetRecord>;
};

class InMemoryReminderStore implements ReminderStore {
  private readonly reminders = new Map<string, ReminderRecord>();

  async listByPet(
    petId: string,
    input: {
      limit: number;
      cursor?: string;
      from?: string;
      to?: string;
      includeDone?: boolean;
    },
  ): Promise<ReminderListResult> {
    const sorted = [...this.reminders.values()]
      .filter((reminder) => {
        const triggerAt = reminder.nextTriggerAt ?? reminder.reminderAt;
        return (
          reminder.petId === petId &&
          !reminder.deletedAt &&
          (input.includeDone ||
            !['done', 'cancelled'].includes(reminder.status)) &&
          (!input.from || triggerAt >= input.from) &&
          (!input.to || triggerAt <= input.to)
        );
      })
      .sort((left, right) => {
        const leftTrigger = left.nextTriggerAt ?? left.reminderAt;
        const rightTrigger = right.nextTriggerAt ?? right.reminderAt;
        return (
          leftTrigger.localeCompare(rightTrigger) ||
          left.createdAt.localeCompare(right.createdAt)
        );
      });
    const startIndex = input.cursor
      ? sorted.findIndex((reminder) => reminder.id === input.cursor) + 1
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
      limit: input.limit,
    };
  }

  async findById(reminderId: string) {
    return this.reminders.get(reminderId);
  }

  async save(reminder: ReminderRecord) {
    this.reminders.set(reminder.id, reminder);
  }

  async advance(reminder: ReminderRecord, expectedTriggerAt: string) {
    const current = this.reminders.get(reminder.id);
    if (
      current?.status !== 'scheduled' ||
      current.deletedAt ||
      (current.nextTriggerAt ?? current.reminderAt) !== expectedTriggerAt
    ) {
      return false;
    }
    this.reminders.set(reminder.id, reminder);
    return true;
  }

  async listDue(
    now: string,
    limit: number,
    input: { createdByUserId?: string } = {},
  ) {
    return [...this.reminders.values()]
      .filter((reminder) => {
        const triggerAt = reminder.nextTriggerAt ?? reminder.reminderAt;
        return (
          reminder.status === 'scheduled' &&
          !reminder.deletedAt &&
          (!input.createdByUserId ||
            reminder.createdByUserId === input.createdByUserId) &&
          triggerAt <= now &&
          (!reminder.snoozedUntil || reminder.snoozedUntil <= now)
        );
      })
      .sort((left, right) => {
        const leftTrigger = left.nextTriggerAt ?? left.reminderAt;
        const rightTrigger = right.nextTriggerAt ?? right.reminderAt;
        return leftTrigger.localeCompare(rightTrigger);
      })
      .slice(0, limit);
  }
}

const allowedRepeatRules: ReminderRepeatRule[] = [
  'none',
  'daily',
  'weekly',
  'monthly',
];

const validateCursor = (value?: string) => {
  const cursor = value?.trim() || undefined;
  if (cursor && !isUuid(cursor)) {
    throw new AppError(
      REMINDER_ERROR_CODES.invalidInput,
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
      REMINDER_ERROR_CODES.invalidInput,
      'Limit phải nằm trong khoảng 1-50.',
      400,
      'limit',
    );
  }

  return limit;
};

const trimLimited = (
  value: string | undefined,
  field: string,
  maxLength: number,
  options: { required?: boolean } = {},
) => {
  const trimmed = value?.trim();
  if (!trimmed) {
    if (options.required) {
      throw new AppError(
        REMINDER_ERROR_CODES.invalidInput,
        `Thiếu ${field}.`,
        400,
        field,
      );
    }
    return undefined;
  }

  if (trimmed.length > maxLength) {
    throw new AppError(
      REMINDER_ERROR_CODES.invalidInput,
      `${field} không được quá ${maxLength} ký tự.`,
      400,
      field,
    );
  }

  return trimmed;
};

// Postgres and the phone's alarm both fail far outside this range.
const EARLIEST_YEAR = 1970;
const LATEST_YEAR = 2200;

const validateIsoDate = (
  value: string | undefined,
  field: string,
  options: { required?: boolean } = {},
) => {
  if (!value?.trim()) {
    if (options.required) {
      throw new AppError(
        REMINDER_ERROR_CODES.invalidInput,
        `Thiếu ${field}.`,
        400,
        field,
      );
    }
    return undefined;
  }

  const parsed = new Date(value);
  const year = parsed.getUTCFullYear();
  // Also refuses an invalid date, whose year is NaN.
  if (!(year >= EARLIEST_YEAR && year <= LATEST_YEAR)) {
    throw new AppError(
      REMINDER_ERROR_CODES.invalidInput,
      `${field} không phải ngày giờ hợp lệ.`,
      400,
      field,
    );
  }

  return parsed.toISOString();
};

const validateRepeatRule = (value?: string): ReminderRepeatRule => {
  const normalized = value?.trim().toLowerCase() || 'none';
  if (!allowedRepeatRules.includes(normalized as ReminderRepeatRule)) {
    throw new AppError(
      REMINDER_ERROR_CODES.invalidInput,
      'repeatRule chỉ nhận none, daily, weekly hoặc monthly.',
      400,
      'repeatRule',
    );
  }

  return normalized as ReminderRepeatRule;
};

const validateTimezone = (value?: string) => {
  const timezone = value?.trim() || 'Asia/Bangkok';
  if (timezone.length > 64 || !isKnownTimeZone(timezone)) {
    throw new AppError(
      REMINDER_ERROR_CODES.invalidInput,
      'Múi giờ không hợp lệ.',
      400,
      'timezone',
    );
  }

  return timezone;
};

const refusePast = (instant: string, field: 'reminderAt' | 'snoozedUntil') => {
  if (!isPast(instant, new Date())) return;
  throw new AppError(
    REMINDER_ERROR_CODES.invalidInput,
    'Giờ nhắc đã qua. Vui lòng chọn thời gian sắp tới.',
    400,
    field,
  );
};

/** The series already moved on, so "done" is about what was just announced. */
const isAnnouncedAndOpen = (reminder: ReminderRecord, now: string) =>
  Boolean(
    !reminder.snoozedUntil &&
    reminder.lastTriggeredAt &&
    (!reminder.completedAt ||
      reminder.completedAt < reminder.lastTriggeredAt) &&
    reminder.nextTriggerAt &&
    reminder.nextTriggerAt > now,
  );

const triggerAfterDone = (reminder: ReminderRecord, now: string) => {
  if (isAnnouncedAndOpen(reminder, now)) return reminder.nextTriggerAt;
  const currentTrigger = reminder.nextTriggerAt ?? reminder.reminderAt;
  return nextOccurrence(
    reminder,
    new Date(currentTrigger > now ? currentTrigger : now),
  );
};

const VIETNAM_TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hourCycle: 'h23',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const dueText = (instant: string) => {
  const [date, time] = VIETNAM_TIME.format(new Date(instant)).split(', ');
  return `Đến giờ nhắc: ${time}, ${date}.`;
};

export const createReminderService = (dependencies: {
  petReader: PetReader;
  notificationService: Pick<NotificationService, 'createReminderNotification'>;
  store?: ReminderStore;
  /** Whether the owner still wants due reminders announced. */
  wantsNotification?: (userId: string) => Promise<boolean>;
}) => {
  const store = dependencies.store ?? new InMemoryReminderStore();
  const wantsNotification =
    dependencies.wantsNotification ?? (async () => true);

  const requireOwnedPet = (userId: string, petId: string) =>
    dependencies.petReader.get(userId, petId);

  const requireOwnedReminder = async (
    userId: string,
    petId: string,
    reminderId: string,
  ) => {
    await requireOwnedPet(userId, petId);
    const reminder = isUuid(reminderId)
      ? await store.findById(reminderId)
      : undefined;
    if (!reminder || reminder.deletedAt || reminder.petId !== petId) {
      throw new AppError(
        REMINDER_ERROR_CODES.notFound,
        'Không tìm thấy lịch nhắc này.',
        404,
      );
    }

    return reminder;
  };

  const processDueRemindersInternal = async (
    now: Date,
    limit: number,
    createdByUserId?: string,
  ) => {
    const dueReminders = await store.listDue(now.toISOString(), limit, {
      createdByUserId,
    });
    const results = await Promise.all(
      dueReminders.map(async (reminder) => {
        const triggeredAt = reminder.nextTriggerAt ?? reminder.reminderAt;
        if (await wantsNotification(reminder.createdByUserId)) {
          await dependencies.notificationService.createReminderNotification({
            userId: reminder.createdByUserId,
            petId: reminder.petId,
            reminderId: reminder.id,
            triggeredAt,
            title: reminder.title,
            body: reminder.note || dueText(triggeredAt),
            now,
          });
        }
        const nextTriggerAt = nextOccurrence(reminder, now);
        const nextReminder: ReminderRecord = {
          ...reminder,
          status: nextTriggerAt ? 'scheduled' : 'sent',
          lastTriggeredAt: now.toISOString(),
          nextTriggerAt,
          snoozedUntil: undefined,
          updatedAt: now.toISOString(),
        };
        return (await store.advance(nextReminder, triggeredAt))
          ? [nextReminder]
          : [];
      }),
    );
    const processed = results.flat();

    return {
      processedCount: processed.length,
      items: processed,
    };
  };

  return {
    async list(userId: string, petId: string, input: ReminderListInput = {}) {
      await requireOwnedPet(userId, petId);
      return store.listByPet(petId, {
        limit: validateLimit(input.limit),
        cursor: validateCursor(input.cursor),
        from: validateIsoDate(input.from, 'from'),
        to: validateIsoDate(input.to, 'to'),
        includeDone: Boolean(input.includeDone),
      });
    },

    async create(userId: string, petId: string, input: CreateReminderInput) {
      await requireOwnedPet(userId, petId);
      const timestamp = new Date().toISOString();
      const reminderAt = validateIsoDate(input.reminderAt, 'reminderAt', {
        required: true,
      })!;
      const repeatRule = validateRepeatRule(input.repeatRule);
      const reminder: ReminderRecord = {
        id: randomUUID(),
        petId,
        createdByUserId: userId,
        title: trimLimited(input.title, 'title', 120, { required: true })!,
        note: trimLimited(input.note, 'note', 1000),
        reminderAt,
        nextTriggerAt: reminderAt,
        repeatRule,
        timezone: validateTimezone(input.timezone),
        status: 'scheduled',
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      if (repeatRule === 'none') refusePast(reminderAt, 'reminderAt');

      await store.save(reminder);
      return reminder;
    },

    async update(
      userId: string,
      petId: string,
      reminderId: string,
      input: UpdateReminderInput,
    ) {
      const existingReminder = await requireOwnedReminder(
        userId,
        petId,
        reminderId,
      );
      const reminderAt =
        input.reminderAt === undefined
          ? existingReminder.reminderAt
          : validateIsoDate(input.reminderAt, 'reminderAt', {
              required: true,
            })!;
      const repeatRule =
        input.repeatRule === undefined
          ? existingReminder.repeatRule
          : validateRepeatRule(input.repeatRule);
      const movedTo =
        reminderAt === existingReminder.reminderAt ? undefined : reminderAt;
      // The app sends the snoozed time back when only the text was edited.
      if (
        movedTo &&
        repeatRule === 'none' &&
        movedTo !== existingReminder.nextTriggerAt
      ) {
        refusePast(movedTo, 'reminderAt');
      }
      const nextReminder: ReminderRecord = {
        ...existingReminder,
        ...(movedTo
          ? {
              status: 'scheduled' as const,
              nextTriggerAt: movedTo,
              snoozedUntil: undefined,
              completedAt: undefined,
            }
          : {}),
        title:
          input.title === undefined
            ? existingReminder.title
            : trimLimited(input.title, 'title', 120, { required: true })!,
        note:
          input.note === undefined
            ? existingReminder.note
            : trimLimited(input.note, 'note', 1000),
        reminderAt,
        repeatRule,
        timezone:
          input.timezone === undefined
            ? existingReminder.timezone
            : validateTimezone(input.timezone),
        updatedAt: new Date().toISOString(),
      };

      await store.save(nextReminder);
      return nextReminder;
    },

    async remove(userId: string, petId: string, reminderId: string) {
      const existingReminder = await requireOwnedReminder(
        userId,
        petId,
        reminderId,
      );
      const timestamp = new Date().toISOString();
      await store.save({
        ...existingReminder,
        status: 'cancelled',
        cancelledAt: timestamp,
        deletedAt: timestamp,
        updatedAt: timestamp,
      });
    },

    async snooze(
      userId: string,
      petId: string,
      reminderId: string,
      input: SnoozeReminderInput,
    ) {
      const existingReminder = await requireOwnedReminder(
        userId,
        petId,
        reminderId,
      );
      const snoozedUntil = validateIsoDate(input.snoozedUntil, 'snoozedUntil', {
        required: true,
      })!;
      refusePast(snoozedUntil, 'snoozedUntil');
      const nextReminder = {
        ...existingReminder,
        status: 'scheduled' as ReminderStatus,
        nextTriggerAt: snoozedUntil,
        snoozedUntil,
        updatedAt: new Date().toISOString(),
      };
      await store.save(nextReminder);
      return nextReminder;
    },

    async markDone(userId: string, petId: string, reminderId: string) {
      const existingReminder = await requireOwnedReminder(
        userId,
        petId,
        reminderId,
      );
      const timestamp = new Date().toISOString();
      const nextTriggerAt = triggerAfterDone(existingReminder, timestamp);
      const nextReminder = {
        ...existingReminder,
        status: (nextTriggerAt ? 'scheduled' : 'done') as ReminderStatus,
        completedAt: timestamp,
        nextTriggerAt,
        snoozedUntil: undefined,
        updatedAt: timestamp,
      };
      await store.save(nextReminder);
      return nextReminder;
    },

    async processDueReminders(now: Date = new Date(), limit = 100) {
      return processDueRemindersInternal(now, limit);
    },

    async processDueRemindersForUser(
      userId: string,
      now: Date = new Date(),
      limit = 100,
    ) {
      return processDueRemindersInternal(now, limit, userId);
    },
  };
};
