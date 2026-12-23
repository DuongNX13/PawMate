import { nextOccurrence } from '../src/services/reminders/reminder-recurrence';

const TIMEZONE = 'Asia/Ho_Chi_Minh';

const next = (
  reminderAt: string,
  repeatRule: 'none' | 'daily' | 'weekly' | 'monthly',
  after: string,
  timezone = TIMEZONE,
) => nextOccurrence({ reminderAt, repeatRule, timezone }, new Date(after));

describe('Reminder recurrence', () => {
  it('has no next occurrence without a repeat rule', () => {
    expect(
      next('2026-10-31T01:00:00.000Z', 'none', '2026-10-31T02:00:00.000Z'),
    ).toBeUndefined();
  });

  it.each([
    ['daily', '2026-12-05T01:00:00.000Z'],
    ['weekly', '2026-12-08T01:00:00.000Z'],
    ['monthly', '2027-01-01T01:00:00.000Z'],
  ] as const)('finds the next %s occurrence', (rule, expected) => {
    expect(
      next('2026-12-01T01:00:00.000Z', rule, '2026-12-04T01:00:00.000Z'),
    ).toBe(expected);
  });

  it('uses the last day of short months and then returns to day 31', () => {
    const start = '2026-10-31T01:00:00.000Z';
    expect(next(start, 'monthly', start)).toBe('2026-11-30T01:00:00.000Z');
    expect(next(start, 'monthly', '2026-11-30T01:00:00.000Z')).toBe(
      '2026-12-31T01:00:00.000Z',
    );
    expect(next(start, 'monthly', '2027-02-01T00:00:00.000Z')).toBe(
      '2027-02-28T01:00:00.000Z',
    );
  });

  it('counts months in the time zone of the reminder', () => {
    // 06:00 on 1 March in Vietnam is still 28 February in UTC.
    const start = '2026-02-28T23:00:00.000Z';
    expect(next(start, 'monthly', start)).toBe('2026-03-31T23:00:00.000Z');
  });

  it('falls back to UTC for a time zone that does not exist', () => {
    expect(
      next(
        '2026-12-01T01:00:00.000Z',
        'daily',
        '2026-12-01T01:00:00.000Z',
        'Mars/Base',
      ),
    ).toBe('2026-12-02T01:00:00.000Z');
  });
});
