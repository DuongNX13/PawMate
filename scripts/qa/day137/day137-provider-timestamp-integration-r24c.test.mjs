import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { positiveFixture } from './day137-final-provider-oracle-r24.test.mjs';
import { validateFinalProviderPacket, validateTicketTimestampProof, validateSqlTimestampContext } from './day137-final-provider-oracle-r24c.mjs';
import { parseIsoUtcTimestampMs, parseSqlTimestampUtcMs } from './day137-sql-timestamp-r24c.mjs';

const context = { timezone: 'UTC', columns: {
  'media_assets.created_at': 'timestamp without time zone',
  'media_upload_sessions.upload_expires_at': 'timestamp without time zone',
} };
const raw = JSON.parse(fs.readFileSync(new URL('../../../output-evidence/security/day137/d137-final-provider-20261006-r24/D137-C053-owner_adopter-baseline-checkpoint.json', import.meta.url), 'utf8'));
const args = [raw.actions[0].body.data.expiresAt, raw.native.uploadSession.upload_expires_at,
  raw.native.mediaRow.created_at, 3600000, context];

function newFixture() {
  const fixture = positiveFixture();
  for (const item of fixture.cases.filter(c => c.native.mediaRow)) {
    item.native.sqlTimestampContext = structuredClone(context);
    item.native.mediaRow.created_at = item.native.mediaRow.created_at.slice(0, -1);
    item.native.uploadSession.upload_expires_at = item.native.uploadSession.upload_expires_at.slice(0, -1);
  }
  return fixture;
}

test('actual timestamp-only proof passes under explicit supported synthetic SQL context', () => {
  assert.equal(validateTicketTimestampProof(...args), true);
  assert.equal(parseIsoUtcTimestampMs(args[0]) - parseSqlTimestampUtcMs(args[2]), 3600000);
  // Not a replay or promotion: historical verdict and old producer delta remain.
  assert.equal(raw.verdict, 'FAIL'); assert.equal(raw.native.expiresAtDeltaMs, 28800000);
});

test('counterfactual old producer eight-hour delta is rejected', () => {
  const changed = [...args]; changed[3] = raw.native.expiresAtDeltaMs;
  assert.throws(() => validateTicketTimestampProof(...changed), /TTL_INDEPENDENT_SQL_BINDING/);
});

test('valid full15 synthetic oracle packet still passes, not provider evidence', () => {
  const fixture = newFixture();
  assert.equal(validateFinalProviderPacket(fixture, fixture).nativeCases, 15);
});

for (const [name, mutate] of [
  ['missing timestamp context', c => delete c.timezone],
  ['non-UTC database', c => c.timezone = 'Asia/Bangkok'],
  ['timestamptz upload field', c => c.columns['media_upload_sessions.upload_expires_at'] = 'timestamp with time zone'],
  ['missing SQL field', c => delete c.columns['media_assets.created_at']],
  ['extra SQL field', c => c.columns.unverified = 'timestamp without time zone'],
]) test('fail before provider for ' + name, () => {
  const changed = structuredClone(context); mutate(changed);
  assert.throws(() => validateSqlTimestampContext(changed));
});

test('SQL/DTO mismatch, arbitrary TTL and completion timestamp mutations are rejected', () => {
  const changed = [...args]; changed[1] = '2026-10-06T10:24:14.873';
  assert.throws(() => validateTicketTimestampProof(...changed), /EXPIRY_SQL_BINDING/);
  changed[1] = args[1]; changed[3] = 100;
  assert.throws(() => validateTicketTimestampProof(...changed), /TTL_INDEPENDENT_SQL_BINDING/);
  const packet = newFixture();
  packet.cases.find(c => c.canonicalRequirementId === 'D137-C054-owner_adopter-baseline').actions[0].body.data.createdAt = '2026-10-05T11:00:01.000Z';
  assert.throws(() => validateFinalProviderPacket(packet, packet));
});
