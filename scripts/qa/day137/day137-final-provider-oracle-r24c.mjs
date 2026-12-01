import assert from 'node:assert/strict';
import { parseSqlTimestampUtcMs, parseIsoUtcTimestampMs } from './day137-sql-timestamp-r24c.mjs';

export function validateSqlTimestampContext(context) {
  assert.deepEqual(context, { timezone: 'UTC', columns: {
    'media_assets.created_at': 'timestamp without time zone',
    'media_upload_sessions.upload_expires_at': 'timestamp without time zone',
  } }, 'DISPOSABLE_PRISMA_SQL_TIMESTAMP_CONTEXT');
}

export function validateTicketTimestampProof(dtoExpiry, uploadExpiry, mediaCreated, producerDelta, context) {
  validateSqlTimestampContext(context);
  const expires = parseSqlTimestampUtcMs(uploadExpiry);
  const created = parseSqlTimestampUtcMs(mediaCreated);
  assert.equal(parseIsoUtcTimestampMs(dtoExpiry), expires, 'EXPIRY_SQL_BINDING');
  const independentTtl = expires - created;
  assert.equal(producerDelta, independentTtl, 'TTL_INDEPENDENT_SQL_BINDING');
  assert(independentTtl >= 3599000 && independentTtl <= 3601000, 'ONE_HOUR_EXPIRY');
  return true;
}

export const ROLES = ['anonymous', 'owner_adopter', 'outsider', 'shelter_A', 'shelter_B'];
export const REQUIRED = ['C011', 'C053', 'C054'].flatMap(g => ROLES.map(r => `D137-${g}-${r}-baseline`));
const keys = (x, expected) => assert.deepEqual(Object.keys(x).sort(), [...expected].sort(), 'DTO_KEYS');
const hex = x => assert.match(x, /^[a-f0-9]{64}$/);
const uuid = x => assert.match(x, /^[a-f0-9-]{36}$/);
const iso = x => { assert(Number.isFinite(Date.parse(x))); return Date.parse(x); };

function effect(c, tables) {
  assert.equal(Object.keys(c.sqlBefore).length, 28);
  assert.deepEqual(Object.keys(c.sqlBefore).sort(), Object.keys(c.sqlAfter).sort());
  for (const t of Object.keys(c.sqlBefore)) {
    if (!tables.includes(t)) assert.deepEqual(c.sqlAfter[t], c.sqlBefore[t], 'UNEXPECTED_SQL_EFFECT:' + t);
  }
  if (tables.length) {
    assert.equal(c.native.sqlExpectedEffectValidated, true);
    assert.equal(Object.keys(c.native.unaffectedRowsBefore).length, 28, 'FILTERED_SQL_FULL_SCHEMA');
    assert.deepEqual(Object.keys(c.native.unaffectedRowsBefore).sort(), Object.keys(c.sqlBefore).sort());
    assert.deepEqual(c.native.unaffectedRowsAfter, c.native.unaffectedRowsBefore, 'OTHER_ROW_EFFECT');
  }
}

function session(auth, userId, sid) {
  assert.equal(auth.indexKey, 'auth:user-sessions:' + userId);
  assert(auth.indexTtlMs > 0 && auth.sessions.length > 0);
  const s = auth.sessions.find(s => s.fields.id === sid);
  assert(s && s.ttlMs > 0);
  assert.equal(s.key, 'auth:session:' + sid);
  assert.equal(s.fields.userId, userId);
  assert(!s.fields.revokedAt);
  assert(iso(s.fields.expiresAt) > iso(s.fields.createdAt));
}

export function validateFinalProviderCase(c) {
  assert.equal(c.verdict, 'PASS');
  assert(REQUIRED.includes(c.canonicalRequirementId));
  assert.equal(c.actions.length, 1, 'ONE_PRIMARY_ACTION');
  const a = c.actions[0], n = c.native;
  const [, group, ...roleParts] = c.canonicalRequirementId.split('-');
  const role = roleParts.slice(0, -1).join('-');
  assert(ROLES.includes(role)); assert.equal(a.role, role); assert.equal(a.method, 'POST');
  assert(iso(a.startedAt) >= iso(c.startedAt) && iso(a.endedAt) <= iso(c.endedAt));
  assert(iso(c.endedAt) >= iso(c.startedAt));
  assert(!/eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_secret_[\w-]+|[?&]token=(?!\[REDACTED\])/u.test(JSON.stringify(c)), 'RAW_SECRET');
  if (group === 'C011') {
    assert.equal(a.url, '/auth/verify-email'); assert.equal(a.status, 200);
    keys(a.body, ['userId', 'email', 'message', 'user', 'accessToken', 'refreshToken', 'accessTokenExpiresAt', 'refreshTokenExpiresAt']);
    keys(a.body.user, ['id', 'email', 'authProvider', 'emailVerified', 'displayName']);
    assert.equal(a.body.userId, n.userId); uuid(n.userId);
    assert.equal(a.body.user.id, n.userId); assert.equal(a.body.email, n.verifiedEmail);
    assert.equal(a.body.user.email, n.verifiedEmail); assert(n.verifiedEmail.endsWith('@pawmate.test'));
    assert.equal(a.body.user.emailVerified, true); assert.equal(a.body.message, 'Email verified');
    assert.equal(a.body.user.authProvider, 'email');
    assert.equal(typeof a.body.user.displayName, 'string');
    assert.equal(a.body.user.authProvider, n.verifiedSql.auth_provider);
    assert.equal(a.body.user.displayName, n.verifiedSql.display_name);
    assert.equal(n.emailVerifiedBefore, false); assert.equal(n.emailVerifiedAfter, true);
    assert.equal(n.provider.email, n.verifiedEmail); uuid(n.provider.userId); assert.equal(n.provider.confirmed, true);
    for (const type of ['access', 'refresh']) {
      assert.equal(a.body[type + 'Token'], '[MEMORY_ONLY]');
      assert.equal(a[type + 'CryptoVerified'], true);
      const claims = a[type + 'Claims'];
      assert.equal(claims.sub, n.userId); assert.equal(claims.typ, type);
      assert(typeof claims.iss === 'string' && claims.iss.length > 0);
      assert(typeof claims.aud === 'string' && claims.aud.length > 0);
      assert(claims.exp > claims.iat);
      assert(Math.abs(iso(a.body[type + 'TokenExpiresAt']) - claims.exp * 1000) < 1500);
      session(n.auth, n.userId, claims.sid);
    }
    assert.equal(a.accessClaims.sid, a.refreshClaims.sid);
    effect(c, ['users']); return true;
  }
  const ticket = group === 'C053';
  assert(ticket ? a.url === '/media/uploads' : /^\/media\/uploads\/[a-f0-9-]{36}\/complete$/.test(a.url));
  const denied = role === 'anonymous' || (!ticket && role !== 'owner_adopter');
  if (denied) {
    assert.equal(a.status, role === 'anonymous' ? 401 : 404);
    keys(a.body, ['success', 'error', 'requestId']); keys(a.body.error, ['code', 'message']);
    assert.equal(a.body.success, false); assert(typeof a.body.error.message === 'string');
    assert(typeof a.body.requestId === 'string'); assert.match(a.body.error.code, /^(AUTH|MEDIA)_\d+$/);
    assert.equal(n.providerCallsDelta, 0); effect(c, []); return true;
  }
  assert.equal(a.headers.cacheControl, 'no-store'); keys(a.body, ['data']);
  const d = a.body.data, m = n.mediaRow, u = n.uploadSession;
  uuid(d.mediaId); assert.equal(m.id, d.mediaId); assert.equal(m.owner_user_id, n.callerUserId);
  validateSqlTimestampContext(n.sqlTimestampContext);
  assert.equal(m.purpose, 'pet_profile'); assert.equal(m.mime_type, 'image/png');
  assert.equal(u.media_id, d.mediaId); assert.equal(n.expectedStorageKey, m.storage_key);
  if (ticket) {
    assert.equal(a.status, 201); keys(d, ['mediaId', 'uploadUrl', 'uploadHeaders', 'expiresAt']);
    assert.equal(m.status, 'requested'); assert.equal(u.staging_storage_key, n.expectedStorageKey);
    validateTicketTimestampProof(d.expiresAt, u.upload_expires_at, m.created_at,
      n.expiresAtDeltaMs, n.sqlTimestampContext);
    keys(d.uploadHeaders, ['content-type']); assert.equal(d.uploadHeaders['content-type'], 'image/png');
    const url = new URL(d.uploadUrl); assert.equal(url.origin, 'https://qeoowayxfqyhfcgnrfnv.supabase.co');
    assert.equal(url.searchParams.get('token'), '[REDACTED]');
    assert(url.pathname.endsWith('/' + n.expectedStorageKey)); assert.equal(n.providerCallsDelta, 1);
    assert.equal(n.idempotencyRow.response_status, 201);
    assert.equal(c.sqlAfter.media_assets.count, c.sqlBefore.media_assets.count + 1);
    assert.equal(c.sqlAfter.media_upload_sessions.count, c.sqlBefore.media_upload_sessions.count + 1);
  } else {
    assert.equal(a.status, 200);
    const geometry = ['width', 'height', 'durationSeconds'].filter(k => m[k] !== null && m[k] !== undefined);
    keys(d, ['mediaId', 'ownerUserId', 'purpose', 'mimeType', 'sizeBytes', 'sha256', 'status', 'createdAt', 'publicUrl', ...geometry]);
    for (const k of geometry) { assert.equal(typeof d[k], 'number'); assert(d[k] > 0); assert.equal(d[k], m[k]); }
    assert.equal(d.ownerUserId, n.callerUserId); assert.equal(d.purpose, m.purpose); assert.equal(d.mimeType, m.mime_type);
    assert.equal(d.status, 'verified'); assert.equal(m.status, 'verified'); assert.equal(m.verification_version, 1);
    assert.equal(d.sizeBytes, Number(m.size_bytes)); assert.equal(d.sizeBytes, n.originalByteCount);
    assert.equal(d.sha256, m.sha256); assert.equal(d.sha256, n.originalByteSha256);
    hex(n.derivativeByteSha256); assert.notEqual(n.originalByteSha256, n.derivativeByteSha256);
    assert.equal(u.sanitized_sha256, n.derivativeByteSha256); assert.equal(u.detected_size_bytes, n.originalByteCount);
    assert(Number.isInteger(n.derivativeByteCount) && n.derivativeByteCount > 0);
    assert.equal(n.derivativeArtifact.bytes, n.derivativeByteCount); assert.equal(n.derivativeArtifact.sha256, n.derivativeByteSha256);
    assert.equal(n.derivativeDimensions.width, 1); assert.equal(n.derivativeDimensions.height, 1);
    assert.equal(u.sanitized_storage_key, n.expectedStorageKey);
    assert.equal(n.metadataRemoved, true); assert.equal(n.stagingDeleted, true);
    assert.equal(d.publicUrl, m.public_url);
    assert.equal(parseIsoUtcTimestampMs(d.createdAt), parseSqlTimestampUtcMs(m.created_at));
    assert.equal(n.idempotencyRow.response_status, 200);
    assert.equal(c.sqlAfter.media_assets.count, c.sqlBefore.media_assets.count);
    assert.equal(c.sqlAfter.media_upload_sessions.count, c.sqlBefore.media_upload_sessions.count);
  }
  assert.equal(n.idempotencyRow.user_id, n.callerUserId);
  assert.equal(c.sqlAfter.idempotency_records.count, c.sqlBefore.idempotency_records.count + 1);
  effect(c, ['media_assets', 'media_upload_sessions', 'idempotency_records']); return true;
}

export function validateFinalProviderPacket(p, { runId, sourceFingerprint, producerHash }) {
  assert.equal(p.runId, runId); assert.equal(p.sourceFingerprint, sourceFingerprint); assert.equal(p.producerHash, producerHash);
  assert.deepEqual(p.requiredCaseIds, REQUIRED);
  assert.deepEqual(p.cases.map(c => c.canonicalRequirementId).sort(), [...REQUIRED].sort());
  assert.equal(new Set(p.cases.map(c => c.id)).size, 15);
  for (const c of p.cases) {
    for (const key of ['runId', 'sourceFingerprint', 'producerHash']) assert.equal(c[key], p[key]);
    validateFinalProviderCase(c);
  }
  return { verdict: 'PASS_FIFTEEN_NATIVE_CASE_ORACLES_ONLY', nativeCases: 15, fullDay137Acceptance: false };
}
