import { type ReminderRecord } from './reminder-service';

const DAY_MS = 24 * 60 * 60 * 1000;
const FIXED_INTERVAL_MS = { daily: DAY_MS, weekly: 7 * DAY_MS } as const;

type RepeatingReminder = Pick<
  ReminderRecord,
  'reminderAt' | 'repeatRule' | 'timezone'
>;

/** Milliseconds to add to UTC to read the wall clock of the time zone. */
const zoneOffsetMs = (instant: Date, timezone: string) => {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    }).formatToParts(instant);
    const read = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((part) => part.type === type)?.value);
    const wallClock = Date.UTC(
      read('year'),
      read('month') - 1,
      read('day'),
      read('hour'),
      read('minute'),
      read('second'),
    );
    return wallClock - Math.floor(instant.getTime() / 1000) * 1000;
  } catch {
    // Older reminders may hold a time zone that does not exist.
    return 0;
  }
};

/** Months without that day use their last day. */
const addMonths = (wallClock: Date, months: number) => {
  const result = new Date(wallClock);
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(wallClock.getUTCDate(), lastDay));
  return result;
};

/**
 * The first repetition strictly after `after`, always counted from the original
 * time so that snoozing or a short month never shifts the series.
 */
export const nextOccurrence = (
  { reminderAt, repeatRule, timezone }: RepeatingReminder,
  after: Date,
): string | undefined => {
  if (repeatRule === 'none') return undefined;
  const start = new Date(reminderAt);
  const threshold = Math.max(after.getTime(), start.getTime());

  if (repeatRule !== 'monthly') {
    const interval = FIXED_INTERVAL_MS[repeatRule];
    const count = Math.floor((threshold - start.getTime()) / interval) + 1;
    return new Date(start.getTime() + count * interval).toISOString();
  }

  const offset = zoneOffsetMs(start, timezone);
  const wallClock = new Date(start.getTime() + offset);
  let months = 1;
  let next = addMonths(wallClock, months).getTime() - offset;
  while (next <= threshold) {
    months += 1;
    next = addMonths(wallClock, months).getTime() - offset;
  }
  return new Date(next).toISOString();
};
