import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { REQUIRED, ROLES, validateFinalProviderPacket } from './day137-final-provider-oracle-r24.mjs';
import { initializeBudget, claimRequest } from '../../../backend/scripts/day137-final-provider-budget-r24.mjs';
import { createFinalProviderGuard } from '../../../backend/scripts/day137-final-provider-boundary-r24.mjs';

// Synthetic oracle controls only; these are never provider acceptance evidence.
const user = '11111111-1111-4111-8111-111111111111';
const media = '22222222-2222-4222-8222-222222222222';
const sid = '33333333-3333-4333-8333-333333333333';
const origin = 'https://qeoowayxfqyhfcgnrfnv.supabase.co';
const at = '2026-10-05T11:00:00.000Z', exp = '2026-10-05T12:00:00.000Z';
const sha = 'a'.repeat(64), derivative = 'b'.repeat(64);
const binding = { runId: 'synthetic-oracle-only', sourceFingerprint: 'source', producerHash: 'producer' };
export function positiveFixture() {
  const empty = Object.fromEntries(['users', 'media_assets', 'media_upload_sessions', 'idempotency_records', ...Array.from({ length: 24 }, (_, i) => 'table_' + i)].map(t => [t, { count: 0, contentHash: 'empty' }]));
  const cases = REQUIRED.map(id => {
    const group = id.split('-')[1], role = id.split('-')[2], ticket = group === 'C053';
    const c = { ...binding, id, canonicalRequirementId: id, verdict: 'PASS', startedAt: at, endedAt: at,
      sqlBefore: structuredClone(empty), sqlAfter: structuredClone(empty), native: {},
      actions: [{ role, method: 'POST', url: '/media/uploads', startedAt: at, endedAt: at, headers: { cacheControl: 'no-store' } }] };
    const a = c.actions[0];
    if (group === 'C011') {
      const email = 'synthetic-' + role + '@pawmate.test';
      a.url = '/auth/verify-email'; a.status = 200;
      a.body = { userId: user, email, message: 'Email verified', user: { id: user, email, authProvider: 'email', emailVerified: true, displayName: 'Synthetic' }, accessToken: '[MEMORY_ONLY]', refreshToken: '[MEMORY_ONLY]', accessTokenExpiresAt: exp, refreshTokenExpiresAt: exp };
      for (const type of ['access', 'refresh']) { a[type + 'CryptoVerified'] = true; a[type + 'Claims'] = { sub: user, typ: type, sid, iss: 'PawMate', aud: 'app', iat: Date.parse(at) / 1000, exp: Date.parse(exp) / 1000 }; }
      c.native = { userId: user, verifiedEmail: email, emailVerifiedBefore: false, emailVerifiedAfter: true, verifiedSql: { auth_provider: 'email', display_name: 'Synthetic' }, provider: { userId: user, email, confirmed: true }, auth: { indexKey: 'auth:user-sessions:' + user, indexTtlMs: 3600000, sessions: [{ key: 'auth:session:' + sid, ttlMs: 3600000, fields: { id: sid, userId: user, createdAt: at, expiresAt: exp } }] }, sqlExpectedEffectValidated: true, unaffectedRowsBefore: empty, unaffectedRowsAfter: empty };
      c.sqlAfter.users.contentHash = 'one_user_updated'; return c;
    }
    if (!ticket) a.url = '/media/uploads/' + media + '/complete';
    if (role === 'anonymous' || (!ticket && role !== 'owner_adopter')) {
      a.status = role === 'anonymous' ? 401 : 404;
      a.body = { success: false, error: { code: 'AUTH_001', message: 'Synthetic error' }, requestId: 'synthetic' };
      c.native = { providerCallsDelta: 0 }; return c;
    }
    const storageKey = ticket ? user + '/' + media + '/original.png' : 'pet_profile/' + media + '/' + sha + '/public.png';
    const row = { id: media, owner_user_id: user, purpose: 'pet_profile', mime_type: 'image/png', size_bytes: 114, sha256: sha, status: ticket ? 'requested' : 'verified', storage_key: storageKey, verification_version: ticket ? 0 : 1, created_at: at, public_url: origin + '/storage/v1/object/public/public-bucket/' + storageKey };
    const upload = { media_id: media, staging_storage_key: user + '/' + media + '/original.png', upload_expires_at: exp, sanitized_sha256: derivative, detected_size_bytes: 114, sanitized_storage_key: storageKey };
    c.native = { callerUserId: user, mediaRow: row, uploadSession: upload, expectedStorageKey: storageKey, idempotencyRow: { user_id: user, response_status: ticket ? 201 : 200 }, sqlExpectedEffectValidated: true, unaffectedRowsBefore: empty, unaffectedRowsAfter: empty };
    if (ticket) {
      a.status = 201; a.body = { data: { mediaId: media, uploadUrl: origin + '/storage/v1/object/upload/sign/staging/' + storageKey + '?token=[REDACTED]', uploadHeaders: { 'content-type': 'image/png' }, expiresAt: exp } };
      Object.assign(c.native, { expiresAtDeltaMs: 3600000, providerCallsDelta: 1 });
      c.sqlAfter.media_assets.count = 1; c.sqlAfter.media_upload_sessions.count = 1;
    } else {
      a.status = 200; a.body = { data: { mediaId: media, ownerUserId: user, purpose: 'pet_profile', mimeType: 'image/png', sizeBytes: 114, sha256: sha, status: 'verified', createdAt: at, publicUrl: row.public_url } };
      Object.assign(c.native, { originalByteSha256: sha, originalByteCount: 114, derivativeByteSha256: derivative, derivativeByteCount: 69, derivativeArtifact: { path: 'synthetic-unit.png', sha256: derivative, bytes: 69 }, derivativeDimensions: { width: 1, height: 1 }, metadataRemoved: true, stagingDeleted: true });
    }
    c.sqlAfter.idempotency_records.count = 1; return c;
  });
  return { ...binding, requiredCaseIds: REQUIRED, cases };
}

test('one valid synthetic full15 packet is accepted by oracle only', () => {
  assert.equal(validateFinalProviderPacket(positiveFixture(), binding).nativeCases, 15);
});
for (const [label, mutate] of [
  ['missing case', p => p.cases.pop()], ['source drift', p => p.sourceFingerprint = 'wrong'],
  ['case producer drift', p => p.cases[0].producerHash = 'wrong'],
  ['role mismatch', p => p.cases[0].actions[0].role = 'outsider'],
  ['unverified crypto', p => p.cases[0].actions[0].accessCryptoVerified = false],
  ['unbound session', p => p.cases[0].native.auth.sessions[0].fields.userId = media],
  ['provider unconfirmed', p => p.cases[0].native.provider.confirmed = false],
  ['authProvider object', p => p.cases[0].actions[0].body.user.authProvider = {}],
  ['displayName array', p => p.cases[0].actions[0].body.user.displayName = []],
  ['deny extra field', p => p.cases[5].actions[0].body.unexpected = true],
  ['deny error extra field', p => p.cases[5].actions[0].body.error.unexpected = true],
  ['SQL unrelated change', p => p.cases[0].sqlAfter.table_0.count = 1],
  ['other row changed', p => p.cases[0].native.unaffectedRowsAfter = {}],
  ['missing DTO field', p => delete p.cases[0].actions[0].body.message],
  ['ticket raw token', p => p.cases[6].actions[0].body.data.uploadUrl = origin + '?token=secret'],
  ['expiry wrong', p => p.cases[6].native.expiresAtDeltaMs = 100],
  ['complete metadata retained', p => p.cases[11].native.metadataRemoved = false],
  ['original and derivative confused', p => p.cases[11].actions[0].body.data.sha256 = derivative],
  ['staging cleanup missing', p => p.cases[11].native.stagingDeleted = false],
  ['deny effect changed', p => p.cases[10].sqlAfter.users.count = 1],
]) test('rejects ' + label, () => { const p = positiveFixture(); mutate(p); assert.throws(() => validateFinalProviderPacket(p, binding)); });

test('guard allows exact no-email creation but forbids broad Auth discovery/control-plane/replay', () => {
  const buckets = ['staging', 'public', 'private'], emails = ROLES.map(r => 'synthetic-' + r + '@pawmate.test');
  const guard = createFinalProviderGuard({ buckets, emails });
  assert.equal(guard.check(new URL(origin + '/auth/v1/admin/generate_link'), 'POST', { type: 'signup', email: emails[0] }), 'auth_generate_owned_no_email');
  assert.throws(() => guard.check(new URL(origin + '/auth/v1/admin/generate_link'), 'POST', { type: 'signup', email: emails[0] }));
  assert.throws(() => guard.check(new URL(origin + '/storage/v1/bucket/staging'), 'PUT', {}));
  guard.setCleanup();
  assert.throws(() => guard.check(new URL(origin + '/auth/v1/admin/users?per_page=1000'), 'GET'));
  assert.throws(() => guard.check(new URL(origin + '/auth/v1/admin/users/' + user), 'DELETE'));
});

test('budget rejects absent approval, overspend, closed state and hard deadline', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'day137-r24-unit-'));
  try {
    const file = path.join(dir, 'envelope.json');
    const c = { day: 137, authorityStatus: 'PENDING', cloudCallsMax: 45, runtimeCallsMax: 80, runtimeMinutesMax: 60, modelEvaluationCallsMax: 0 };
    fs.writeFileSync(file, JSON.stringify(c)); assert.throws(() => initializeBudget(file, 0));
    c.authorityStatus = 'APPROVED_EXACT_SCOPE'; fs.writeFileSync(file, JSON.stringify(c));
    initializeBudget(file, 0); for (let i = 0; i < 32; i++) claimRequest(file, 'cloud', false, 1);
    assert.throws(() => claimRequest(file, 'cloud', false, 1));
    for (let i = 0; i < 13; i++) claimRequest(file, 'cloud', true, 2);
    assert.throws(() => claimRequest(file, 'cloud', true, 2));
    assert.throws(() => claimRequest(file, 'runtime', false, 3000000));
    assert.throws(() => initializeBudget(file, 1));
  } finally { fs.rmSync(dir, { recursive: true }); }
});
