const MINUTE_MS = 60_000;
/** Phones send whole minutes and their clocks drift, so "now" is not exact. */
const CLOCK_TOLERANCE_MS = 5 * MINUTE_MS;

const VIETNAM_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today in Vietnam as YYYY-MM-DD, optionally some years ahead. */
export const vietnamDay = (now: Date, yearsAhead = 0) => {
  const [year, month, day] = VIETNAM_DAY.format(now).split('-');
  return `${Number(year) + yearsAhead}-${month}-${day}`;
};

export const isPast = (instant: string, now: Date) =>
  Date.parse(instant) < now.getTime() - CLOCK_TOLERANCE_MS;

export const isFuture = (instant: string, now: Date) =>
  Date.parse(instant) > now.getTime() + CLOCK_TOLERANCE_MS;

export const isKnownTimeZone = (timeZone: string) => {
  try {
    return Boolean(new Intl.DateTimeFormat('en-US', { timeZone }));
  } catch {
    return false;
  }
};
