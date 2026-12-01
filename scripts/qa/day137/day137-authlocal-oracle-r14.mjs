import { isDeepStrictEqual as eq } from 'node:util';
import { snapshotContract } from './day137-public-sql-r8b.mjs';
import { iso } from './day137-notifications-oracle-r9b.mjs';
export const authRowsQuery = "SELECT coalesce(jsonb_agg(to_jsonb(u)-'password_hash' ORDER BY id),'[]') FROM users u;";
export function validateAuthLocalCase({ planned: p, actual: c, raw: r, sql: s, cache: k, fixture: f, runId, sourceFingerprint, producerHash, schema }) {
  const errors = []; let assertions = 0; const check = (v, n) => { assertions++; if (!v) errors.push(n); };
  for (const x of [c, r, s, k]) check(x.id === p.id && x.runId === runId && x.sourceFingerprint === sourceFingerprint && x.producerHash === producerHash && x.method === p.method && x.url === p.url && x.role === p.role && x.state === p.state, 'IDENTITY');
  const contract = snapshotContract(schema);
  check(s.query === contract.query && s.command.at(-1) === contract.query && s.rowQuery === authRowsQuery && s.rowCommand.at(-1) === authRowsQuery, 'EXACT_SQL_QUERY');
  check(eq(Object.keys(s.before).sort(), [...contract.tables].sort()) && eq(Object.keys(s.after).sort(), [...contract.tables].sort()), 'FULL_TABLE_SET');
  check(r.status === p.expectedStatus && Date.parse(s.endedDb) >= Date.parse(s.startedDb), 'STATUS_TIME');
  check(k.command[0].endsWith('redis-cli.exe') && k.command.includes('--raw') && k.boundary === 'independent redis-cli readback, not app sessionStore', 'CACHE_ORACLE');
  check(s.rowsBefore.length === 4 && s.rowsAfter.length === 4 && eq(s.rowsBefore.map(x => x.id).sort(), Object.values(f.users).sort()), 'FIXTURE_USERS');
  const before = s.rowsBefore.find(x => x.id === p.targetUserId), after = s.rowsAfter.find(x => x.id === p.targetUserId);
  const time = value => Date.parse(iso(value)) >= Date.parse(s.startedDb) - 1 && Date.parse(iso(value)) <= Date.parse(s.endedDb) + 1;
  for (const table of contract.tables) if (table !== 'users') check(eq(s.before[table], s.after[table]), `OTHER_TABLE:${table}`);
  for (const old of s.rowsBefore.filter(x => x.id !== p.targetUserId)) check(eq(old, s.rowsAfter.find(x => x.id === old.id)), 'OTHER_USER_UNCHANGED');
  if (p.kind === 'login' && p.state !== 'unverified') {
    check(time(after.updated_at), 'LOGIN_UPDATE_TIME');
    const expected = { ...before, failed_login_attempts: p.state === 'invalid' ? before.failed_login_attempts + 1 : 0, updated_at: after.updated_at };
    check(eq(expected, after), 'ONLY_LOGIN_ATTEMPT_CHANGE');
  } else check(eq(s.before, s.after) && eq(s.rowsBefore, s.rowsAfter), 'ZERO_SQL_EFFECT');
  const withoutTtl = list => list.map(({ ttlMs, ...v }) => v).sort((a, b) => a.id.localeCompare(b.id));
  const oldSessions = k.before, nextSessions = k.after;
  check(oldSessions.length === 4 && new Set(oldSessions.map(x => x.userId)).size === 4 && oldSessions.every(x => Object.values(f.users).includes(x.userId) && x.ttlMs > 0), 'INITIAL_REAL_SESSIONS');
  for (const old of oldSessions.filter(x => x.userId !== p.targetUserId)) check(eq(withoutTtl([old]), withoutTtl(nextSessions.filter(x => x.id === old.id))), 'OTHER_SESSION_UNCHANGED');
  const oldTarget = oldSessions.find(x => x.userId === p.targetUserId);
  if (p.expectedStatus >= 400) {
    check(r.body.success === false && r.body.error?.code === p.error && typeof r.body.error.message === 'string' && typeof r.body.requestId === 'string', 'SAFE_TYPED_ERROR');
    check(Object.keys(r.body).every(x => ['success', 'error', 'requestId'].includes(x)) && Object.keys(r.body.error).every(x => ['code', 'message', 'field'].includes(x)), 'SAFE_ERROR_KEYS');
    check(eq(withoutTtl(oldSessions), withoutTtl(nextSessions)), 'ERROR_NO_SESSION_EFFECT');
  } else if (p.kind === 'register' || p.kind === 'resend') {
    check(r.body.verificationStatus === 'pending' && r.body.message === 'Nếu email hợp lệ, hướng dẫn xác minh sẽ được gửi.', 'GENERIC_NON_ENUMERATION');
    check(Object.keys(r.body).sort().join(',') === (p.kind === 'register' ? 'message,resendAvailableAt,userId,verificationExpiresAt,verificationStatus' : 'message,resendAvailableAt,verificationExpiresAt,verificationStatus'), 'GENERIC_KEYS');
    check(Date.parse(r.body.verificationExpiresAt) - Date.parse(r.body.resendAvailableAt) === 240000, 'VERIFICATION_WINDOW');
    if (p.kind === 'register') check(typeof r.body.userId === 'string' && !Object.values(f.users).includes(r.body.userId), 'OPAQUE_TRANSACTION_NOT_USER');
    check(eq(withoutTtl(oldSessions), withoutTtl(nextSessions)), 'GENERIC_NO_SESSION_EFFECT');
  } else if (p.kind === 'logout') {
    check(r.body === null && nextSessions.length === oldSessions.length, 'LOGOUT_EMPTY_RESPONSE');
    const target = nextSessions.find(x => x.id === oldTarget.id);
    check(target?.revokedAt && time(target.revokedAt) && target.ttlMs > 0, 'LOGOUT_REVOKED_WITH_TTL');
    check(eq({ ...oldTarget, revokedAt: target?.revokedAt, ttlMs: target?.ttlMs }, target), 'LOGOUT_ONLY_REVOCATION');
  } else {
    const expectedUser = JSON.parse(JSON.stringify({ id: before.id, email: before.email, authProvider: before.auth_provider, emailVerified: before.email_verified, displayName: before.display_name ?? undefined, phone: before.phone ?? undefined }));
    check(eq(r.body.user, expectedUser), 'SANITIZED_USER_EXACT');
    check(Object.keys(r.body).sort().join(',') === 'accessTokenExpiresAt,accessTokenProof,refreshTokenExpiresAt,refreshTokenProof,user', 'SESSION_ENVELOPE_NO_CREDENTIAL');
    const access = r.body.accessTokenProof, refresh = r.body.refreshTokenProof;
    check(access?.verified === true && refresh?.verified === true && /^[a-f0-9]{64}$/.test(access.sha256) && /^[a-f0-9]{64}$/.test(refresh.sha256), 'TOKEN_CRYPTO_CHECK_HASH');
    check(access.claims.typ === 'access' && refresh.claims.typ === 'refresh' && access.claims.sub === p.targetUserId && refresh.claims.sub === p.targetUserId && access.claims.sid === refresh.claims.sid, 'TOKEN_IDENTITY_TYPE');
    check(access.claims.iss === f.jwt.issuer && refresh.claims.aud === f.jwt.audience && access.keyId === f.jwt.accessKeyId && refresh.keyId === f.jwt.refreshKeyId, 'TOKEN_ISSUER_AUDIENCE_KID');
    const session = nextSessions.find(x => x.id === refresh.claims.sid);
    check(session?.userId === p.targetUserId && session.refreshTokenHash === refresh.sha256 && !session.revokedAt && session.ttlMs > 0 && Date.parse(session.expiresAt) === Date.parse(r.body.refreshTokenExpiresAt), 'REAL_SESSION_HASH_TTL');
    check(Math.abs(Date.parse(r.body.accessTokenExpiresAt) - access.claims.exp * 1000) < 1000 && Math.abs(Date.parse(r.body.refreshTokenExpiresAt) - refresh.claims.exp * 1000) < 1000, 'TOKEN_EXPIRY');
    if (p.kind === 'login') check(nextSessions.length === oldSessions.length + 1 && eq(withoutTtl(oldSessions), withoutTtl(nextSessions.filter(x => x.id !== session?.id))) && time(session?.createdAt), 'ONE_NEW_SESSION');
    else check(nextSessions.length === oldSessions.length && session?.id === oldTarget.id && session.previousRefreshTokenHash === oldTarget.refreshTokenHash && time(session.rotatedAt) && session.createdAt === oldTarget.createdAt && session.refreshTokenHash !== oldTarget.refreshTokenHash, 'ROTATION_CAS_SAME_SESSION');
  }
  check(!/\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b|passwordHash|password_hash/.test(JSON.stringify(r)), 'NO_RAW_CREDENTIAL');
  return { verdict: errors.length ? 'PARTIAL' : 'PASS', errors, assertions };
}
