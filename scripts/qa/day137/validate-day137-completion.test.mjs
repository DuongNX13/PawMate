import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { validateCompletion, readVerifiedReference } from './validate-day137-completion.mjs';
const fingerprint = 'a'.repeat(64);
const fixture = () => {
  const requirements = [{ id: 'synthetic-state', method: 'GET', path: '/pets/:id', role: 'owner_adopter', state: 'baseline', expectedStatus: 200, assertionIds: ['owner_binding'] }];
  const results = { runId: 'd137-local-synthetic-only', sourceFingerprint: fingerprint, cases: [{ id: 'synthetic-observation', requirementId: 'synthetic-state', method: 'GET', url: '/pets/synthetic', role: 'owner_adopter', state: 'baseline', expected: 200, actual: { status: 200 }, verdict: 'PASS', fieldChecks: [{ id: 'owner_binding', expected: 'synthetic-owner', actual: 'synthetic-owner' }] }] };
  const object = { kind: 'DAY137_REAL_PRIVATE_OBJECT', runId: results.runId, sourceFingerprint: fingerprint,
    configBeforeSha256: 'b'.repeat(64), configAfterSha256: 'b'.repeat(64), observations: [
      { id: 'member_download', status: 200, byteCount: 9, expectedSha256: 'c'.repeat(64), actualSha256: 'c'.repeat(64), cacheControl: 'private, no-store, max-age=0', vary: 'Authorization' },
      ...['nonmember_download', 'wrong_thread_download', 'revoked_download'].map(id => ({ id, status: 404, privateBytesReturned: 0, membershipPresent: false })),
      { id: 'anonymous_download', status: 401, privateBytesReturned: 0 }, { id: 'public_path', status: 404, privateBytesReturned: 0 },
      { id: 'object_cleanup', remainingOwnedObjects: 0, fixturePrefix: results.runId },
    ] };
  const quota = { kind: 'DAY137_INTEGRATED_REDIS_QUOTA', runId: results.runId, sourceFingerprint: fingerprint,
    productionLimit: 10, allowedCount: 10, deniedRequestOrdinal: 11, deniedStatus: 429,
    retryAfterSeconds: 30, redisCounter: 10, redisTtlSeconds: 30, otherAccountStatus: 200,
    otherAccountIdentityVerified: true, spoofedForwardedIpStatus: 429, idempotentReplayCount: 2,
    idempotentChargeCount: 1, unavailableStatus: 503, rejectedSqlBeforeHash: 'd'.repeat(64), rejectedSqlAfterHash: 'd'.repeat(64) };
  return { base: { execution: { verdict: 'PASS' }, cleanup: { verdict: 'PASS' }, acceptance: { requiredRoleRows: 1, missingTargetRows: 0 } },
    results, contract: { sourceFingerprint: fingerprint, baselineRowCount: 1, resourceStateContractComplete: true, unresolved: [], requirements },
    supplemental: { privateObjectProof: object, quotaProof: quota }, loadReference: ref => { assert.equal(typeof ref, 'object'); return ref; } };
};
test('positive synthetic fixture proves validator reachability, NOT product execution', () => assert.equal(validateCompletion(fixture()).verdict, 'PASS'));
const negatives = {
  boolean_storage: x => { x.supplemental.privateObjectProof = true; },
  boolean_quota: x => { x.supplemental.quotaProof = true; },
  old_boolean_resource_review: x => { x.contract.resourceStateContractComplete = false; },
  unresolved_state_contract: x => { x.contract.unresolved = ['provider proof missing']; },
  missing_state: x => { x.results.cases = []; },
  wrong_role: x => { x.results.cases[0].role = 'outsider'; },
  status_only: x => { x.results.cases[0].fieldChecks = []; },
  wrong_actual_field: x => { x.results.cases[0].fieldChecks[0].actual = 'another-owner'; },
  source_drift: x => { x.contract.sourceFingerprint = 'stale'; },
  denominator_reduction: x => { x.base.acceptance.requiredRoleRows = 2; },
  foreign_run: x => { x.supplemental.privateObjectProof.runId = 'another-run'; },
  no_object_bytes: x => { x.supplemental.privateObjectProof.observations[0].byteCount = 0; },
  object_hash_mismatch: x => { x.supplemental.privateObjectProof.observations[0].actualSha256 = 'e'.repeat(64); },
  public_cache: x => { x.supplemental.privateObjectProof.observations[0].cacheControl = 'public'; },
  revoked_membership_still_present: x => { x.supplemental.privateObjectProof.observations.find(o => o.id === 'revoked_download').membershipPresent = true; },
  public_bypass: x => { x.supplemental.privateObjectProof.observations.find(o => o.id === 'public_path').status = 200; },
  cleanup_not_empty: x => { x.supplemental.privateObjectProof.observations.find(o => o.id === 'object_cleanup').remainingOwnedObjects = 1; },
  config_mutation: x => { x.supplemental.privateObjectProof.configAfterSha256 = 'changed'; },
  threshold_off_by_one: x => { x.supplemental.quotaProof.deniedRequestOrdinal = 10; },
  isolation_failure: x => { x.supplemental.quotaProof.otherAccountStatus = 429; },
  double_charge: x => { x.supplemental.quotaProof.idempotentChargeCount = 2; },
  fail_open: x => { x.supplemental.quotaProof.unavailableStatus = 200; },
  rejected_write: x => { x.supplemental.quotaProof.rejectedSqlAfterHash = 'e'.repeat(64); },
  runner_nonzero: x => { x.base.execution.verdict = 'FAIL'; },
};
for (const [name, mutate] of Object.entries(negatives)) test(`rejects ${name}`, () => {
  const x = fixture(); mutate(x); assert.equal(validateCompletion(x).verdict, 'PARTIAL');
});
test('reference loader accepts exact bytes/hash and rejects stale, missing or escaped artifacts', () => {
  const evidenceRoot = path.resolve(import.meta.dirname, '../../../output-evidence/security/day137');
  const temp = fs.mkdtempSync(path.join(evidenceRoot, 'synthetic-ref-fixture-'));
  assert(temp.startsWith(evidenceRoot + path.sep));
  try {
    const allowed = path.join(temp, 'output-evidence/security/day137');
    fs.mkdirSync(allowed, { recursive: true });
    const bytes = Buffer.from(JSON.stringify({ synthetic: true }));
    const good = path.join(allowed, 'fixture.json');
    fs.writeFileSync(good, bytes);
    fs.writeFileSync(path.join(temp, 'outside.json'), bytes);
    const ref = { path: 'output-evidence/security/day137/fixture.json', bytes: bytes.length,
      sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
    assert.deepEqual(readVerifiedReference(temp, ref), { synthetic: true });
    assert.throws(() => readVerifiedReference(temp, true), /PROOF_REFERENCE_REQUIRED/);
    assert.throws(() => readVerifiedReference(temp, { ...ref, sha256: 'f'.repeat(64) }), /PROOF_HASH/);
    assert.throws(() => readVerifiedReference(temp, { ...ref, bytes: bytes.length + 1 }), /PROOF_SIZE/);
    assert.throws(() => readVerifiedReference(temp, { ...ref, path: 'outside.json' }), /PROOF_PATH_OUTSIDE_DAY137/);
    assert.throws(() => readVerifiedReference(temp, { ...ref, path: 'output-evidence/security/day137/missing.json' }));
  } finally {
    const resolved = fs.realpathSync(temp);
    assert.equal(resolved, temp);
    assert(resolved.startsWith(evidenceRoot + path.sep));
    fs.rmSync(resolved, { recursive: true });
  }
});
