import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { parseIsoUtcTimestampMs, parseSqlTimestampUtcMs } from './day137-sql-timestamp-r24c.mjs';

// This is a timestamp-only regression against retained raw failure evidence.
// It does not replay SQL/provider requests or promote that failed live packet.
const checkpointUrl = new URL('../../../output-evidence/security/day137/d137-final-provider-20261006-r24/D137-C053-owner_adopter-baseline-checkpoint.json', import.meta.url);
const checkpoint = JSON.parse(fs.readFileSync(checkpointUrl, 'utf8'));
const recorded = {
  dtoExpiresAt: checkpoint.actions[0].body.data.expiresAt,
  sqlExpiresAt: checkpoint.native.uploadSession.upload_expires_at,
  sqlCreatedAt: checkpoint.native.mediaRow.created_at,
  sqlUploadCreatedAt: checkpoint.native.uploadSession.created_at,
};
const counterfactual = process.env.DAY137_SQL_TIMESTAMP_COUNTERFACTUAL === '1';
if (counterfactual) assert.equal(process.env.TZ, 'Asia/Bangkok', 'COUNTERFACTUAL_REQUIRES_EXPLICIT_TZ');
const decodeSql = counterfactual ? value => Date.parse(value) : parseSqlTimestampUtcMs;

test('bind only timestamp inputs from actual failed R24 owner ticket checkpoint', () => {
  assert.equal(checkpoint.id, 'D137-C053-owner_adopter-baseline');
  assert.equal(checkpoint.verdict, 'FAIL');
  assert.deepEqual(recorded, {
    dtoExpiresAt: '2026-10-06T10:24:13.873Z',
    sqlExpiresAt: '2026-10-06T10:24:13.873',
    sqlCreatedAt: '2026-10-06T09:24:13.873',
    sqlUploadCreatedAt: '2026-10-06T09:24:13.873',
  });
  assert.equal(checkpoint.native.expiresAtDeltaMs, 28800000);
});

test('regression: recorded DTO expiry equals SQL expiry in UTC', () => {
  assert.equal(decodeSql(recorded.sqlExpiresAt), parseIsoUtcTimestampMs(recorded.dtoExpiresAt));
});

test('regression: recorded expiry minus SQL media created_at is one hour', () => {
  assert.equal(parseIsoUtcTimestampMs(recorded.dtoExpiresAt) - decodeSql(recorded.sqlCreatedAt), 3600000);
  assert.equal(parseIsoUtcTimestampMs(recorded.dtoExpiresAt) - parseSqlTimestampUtcMs(recorded.sqlUploadCreatedAt), 3600000);
});

test('regression: naive SQL created_at equals its explicit UTC DTO form', () => {
  assert.equal(decodeSql(recorded.sqlCreatedAt), parseIsoUtcTimestampMs('2026-10-06T09:24:13.873Z'));
});

test('controlled old parser uses Bangkok local time and reproduces observed eight-hour TTL', () => {
  const code = 'const [expiry, sqlExpiry, sqlCreated] = process.argv.slice(1); process.stdout.write(JSON.stringify({ offset: new Date(expiry).getTimezoneOffset(), expiryDelta: Date.parse(expiry) - Date.parse(sqlExpiry), ttl: Date.parse(expiry) - Date.parse(sqlCreated) }));';
  const result = spawnSync(process.execPath, ['-e', code, recorded.dtoExpiresAt,
    recorded.sqlExpiresAt, recorded.sqlCreatedAt], {
    env: { ...process.env, TZ: 'Asia/Bangkok' }, encoding: 'utf8', timeout: 10000,
  });
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), { offset: -420, expiryDelta: 25200000, ttl: 28800000 });
});

test('SQL decoder rejects non-strings without coercion', () => {
  for (const value of [null, undefined, 0, 1791282253873, new Date(0), [], {}, true]) {
    assert.throws(() => parseSqlTimestampUtcMs(value), /SQL_TIMESTAMP_TYPE/);
  }
});

test('SQL decoder rejects offsets and timezone-bearing representations', () => {
  for (const suffix of ['Z', 'z', '+07:00', '+00:00', '-07:00', '+0700', ' UTC', '[Asia/Bangkok]']) {
    assert.throws(() => parseSqlTimestampUtcMs(recorded.sqlExpiresAt + suffix), /SQL_TIMESTAMP_NAIVE_UTC_FORMAT/);
  }
});

test('SQL decoder rejects ambiguous or noncanonical timestamp strings', () => {
  for (const value of ['', '2026-10-06', '10/06/2026 10:24:13', '06/10/2026 10:24:13',
    '2026-10-06 10:24:13.873', '2026-10-06t10:24:13.873', '2026-10-6T10:24:13.873',
    ' 2026-10-06T10:24:13.873', '2026-10-06T10:24:13.873\n',
    '2026-10-06T10:24', '2026-10-06T10:24:13.', '2026-10-06T10:24:13.8731',
    '2026-10-06T10:24:13.873000', 'infinity', '-infinity']) {
    assert.throws(() => parseSqlTimestampUtcMs(value), /SQL_TIMESTAMP_NAIVE_UTC_FORMAT/);
  }
});

test('SQL decoder rejects nonexistent calendar dates instead of normalizing', () => {
  for (const value of ['2026-02-29T10:24:13.873', '2026-02-30T10:24:13.873',
    '1900-02-29T00:00:00', '2026-04-31T00:00:00', '2026-00-06T00:00:00',
    '2026-13-06T00:00:00', '2026-10-00T00:00:00', '2026-10-32T00:00:00']) {
    assert.throws(() => parseSqlTimestampUtcMs(value), /SQL_TIMESTAMP_CALENDAR/);
  }
  assert.throws(() => parseSqlTimestampUtcMs('0000-01-01T00:00:00'), /SQL_TIMESTAMP_YEAR/);
});

test('SQL decoder rejects invalid time components and leap seconds', () => {
  for (const value of ['2026-10-06T24:00:00', '2026-10-06T25:24:13',
    '2026-10-06T10:60:13', '2026-10-06T10:24:60', '2026-10-06T10:24:99']) {
    assert.throws(() => parseSqlTimestampUtcMs(value), /SQL_TIMESTAMP_CALENDAR/);
  }
});

test('valid fractions, leap years, and years below 100 decode without remapping', () => {
  for (const [sql, expectedIso] of [
    ['2026-10-06T10:24:13', '2026-10-06T10:24:13.000Z'],
    ['2026-10-06T10:24:13.8', '2026-10-06T10:24:13.800Z'],
    ['2026-10-06T10:24:13.87', '2026-10-06T10:24:13.870Z'],
    ['2026-10-06T10:24:13.873', '2026-10-06T10:24:13.873Z'],
    ['2000-02-29T23:59:59.999', '2000-02-29T23:59:59.999Z'],
    ['0001-01-01T00:00:00', '0001-01-01T00:00:00.000Z'],
    ['0099-12-31T23:59:59.999', '0099-12-31T23:59:59.999Z'],
    ['9999-12-31T23:59:59.999', '9999-12-31T23:59:59.999Z'],
  ]) assert.equal(new Date(parseSqlTimestampUtcMs(sql)).toISOString(), expectedIso);
});

test('explicit ISO-UTC decoder rejects naive, offset, malformed, and impossible values', () => {
  for (const value of [null, undefined, 0, new Date(0)]) {
    assert.throws(() => parseIsoUtcTimestampMs(value), /ISO_TIMESTAMP_TYPE/);
  }
  for (const value of [recorded.sqlExpiresAt, '2026-10-06T10:24:13.873+00:00',
    '2026-10-06T10:24:13.873+07:00', '2026-10-06T10:24:13.873z',
    '2026-10-06T10:24:13.873Z\n', '2026-10-06T10:24:13.8730Z']) {
    assert.throws(() => parseIsoUtcTimestampMs(value), /ISO_TIMESTAMP_EXPLICIT_UTC_FORMAT/);
  }
  assert.throws(() => parseIsoUtcTimestampMs('2026-02-29T00:00:00.000Z'), /SQL_TIMESTAMP_CALENDAR/);
  assert.equal(parseIsoUtcTimestampMs('2000-02-29T00:00:00.000Z'), Date.UTC(2000, 1, 29));
});
