import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAuthLocalPack, validateAuthLocalPack } from './validate-day137-authlocal-r14.mjs';
const sample = loadAuthLocalPack(process.cwd(), 'output-evidence/security/day137/d137-local-authlocal-20261005-r14');
test('real 75-case Auth pack passes independent SQL/Redis/effect oracle', () => {
  const result = validateAuthLocalPack(sample);
  assert.equal(result.verdict, 'PASS_AUTHLOCAL_SLICE', JSON.stringify(result.errors));
  assert.equal(result.selected, 75); assert.equal(result.baseline, 30);
});
test('positive pack rejects missing/source/hash/exit/cleanup errors', () => {
  for (const mutate of [s => s.results.cases.pop(), s => s.results.sourceFingerprint = 'stale', s => s.summary.apiExit = 1, s => s.cleanup.redisStopped = false, s => s.fixtureCleanup.remainingRows = 1, s => s.results.cases[0].responseRef.sha256 = 'wrong']) {
    const s = { ...sample, results: structuredClone(sample.results), summary: structuredClone(sample.summary), cleanup: structuredClone(sample.cleanup), fixtureCleanup: structuredClone(sample.fixtureCleanup) };
    mutate(s); assert.equal(validateAuthLocalPack(s).verdict, 'PARTIAL');
  }
});
test('real pack rejects unsafe SQL effects and session/crypto/rotation mutations', () => {
  const mutations = [
    [ref => ref.path.includes('login-baseline-owner_adopter-response'), raw => raw.body.accessTokenProof.verified = false, 'TOKEN_CRYPTO_CHECK_HASH'],
    [ref => ref.path.includes('login-baseline-owner_adopter-response'), raw => raw.body.accessTokenProof.claims.aud = 'foreign', 'BOTH_TOKEN_ISSUER_AUDIENCE'],
    [ref => ref.path.includes('login-baseline-owner_adopter-sql'), raw => raw.rowsAfter.find(x => x.id !== raw.rowsBefore[0].id).email = 'mutated@pawmate.test', 'OTHER_USER_UNCHANGED'],
    [ref => ref.path.includes('login-baseline-owner_adopter-cache'), raw => raw.after.at(-1).ttlMs = -1, 'REAL_SESSION_HASH_TTL'],
    [ref => ref.path.includes('refresh-baseline-owner_adopter-cache'), raw => raw.after.forEach(x => delete x.previousRefreshTokenHash), 'ROTATION_CAS_SAME_SESSION'],
    [ref => ref.path.includes('logout-baseline-owner_adopter-cache'), raw => raw.after.forEach(x => delete x.revokedAt), 'LOGOUT_REVOKED_WITH_TTL'],
  ];
  for (const [match, mutate, expected] of mutations) {
    const s = { ...sample, loadReference: ref => { const raw = sample.loadReference(ref); if (match(ref)) mutate(raw); return raw; } };
    const result = validateAuthLocalPack(s);
    assert.equal(result.verdict, 'PARTIAL'); assert(result.errors.some(e => e.endsWith(':' + expected)), JSON.stringify(result.errors));
  }
});
