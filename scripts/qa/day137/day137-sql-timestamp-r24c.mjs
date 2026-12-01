// Test-harness decoder for verified PostgreSQL timestamp(3)-without-time-zone
// values written as UTC by Prisma. Never apply this contract to timestamptz,
// arbitrary SQL values, local civil time, or unverified database schemas.
import assert from 'node:assert/strict';

const SQL_TIMESTAMP = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?$/;
const ISO_UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

/**
 * Decode the current disposable Prisma timestamp(3) JSON representation as UTC.
 * Fractions of zero to three digits preserve milliseconds without truncation.
 * Offsets/Z, whitespace, other separators, precision loss, and calendar rollover
 * are refused rather than delegated to Date.parse's host-dependent parser.
 */
export function parseSqlTimestampUtcMs(value) {
  assert.equal(typeof value, 'string', 'SQL_TIMESTAMP_TYPE');
  const match = SQL_TIMESTAMP.exec(value);
  // JavaScript's $ can match before a terminal newline: require a whole value.
  assert(match && match[0] === value, 'SQL_TIMESTAMP_NAIVE_UTC_FORMAT');
  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fraction = ''] = match;
  const expected = [yearText, monthText, dayText, hourText, minuteText, secondText].map(Number);
  const [year, month, day, hour, minute, second] = expected;
  const millisecond = Number(fraction.padEnd(3, '0'));
  assert(year >= 1, 'SQL_TIMESTAMP_YEAR');
  // setUTCFullYear avoids Date.UTC's special remapping of years 00..99.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, millisecond);
  const actual = [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(),
    date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()];
  assert.deepEqual(actual, expected, 'SQL_TIMESTAMP_CALENDAR');
  assert.equal(date.getUTCMilliseconds(), millisecond, 'SQL_TIMESTAMP_MILLISECONDS');
  return date.getTime();
}

/** Decode API/log ISO-UTC separately; an explicit uppercase Z is mandatory. */
export function parseIsoUtcTimestampMs(value) {
  assert.equal(typeof value, 'string', 'ISO_TIMESTAMP_TYPE');
  const match = ISO_UTC_TIMESTAMP.exec(value);
  assert(match && match[0] === value, 'ISO_TIMESTAMP_EXPLICIT_UTC_FORMAT');
  return parseSqlTimestampUtcMs(value.slice(0, -1));
}
