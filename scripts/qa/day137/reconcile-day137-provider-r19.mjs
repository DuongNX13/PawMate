// Read-only historical reconciliation; no network, database, model or runner.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const out = 'output-evidence/security/day137/d137-provider-reconciliation-20261005-r19';
assert(!fs.existsSync(out), 'Fresh offline reconciliation ID required');
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const ref = p => { const b = fs.readFileSync(p); return { path: p, bytes: b.length,
  sha256: crypto.createHash('sha256').update(b).digest('hex') }; };
const verify = f => assert.deepEqual(ref(f.path), f);
const oldPath = 'output-evidence/security/day137/d137-entry-20261001-r1/source-manifest.json';
const finalPath = 'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json';
const old = read(oldPath), current = read(finalPath);
current.files.forEach(verify);
const oldFiles = new Map(old.files.map(f => [f.path, f]));
const currentFiles = new Map(current.files.map(f => [f.path, f]));
const delta = old.files.filter(f => currentFiles.get(f.path)?.sha256 !== f.sha256)
  .map(f => ({ before: f, after: currentFiles.get(f.path) ?? null }));
assert.deepEqual(delta.map(d => d.before.path).sort(), [
  'backend/package-lock.json', 'backend/package.json',
  'backend/src/repositories/prisma-review-store.ts',
  'backend/src/repositories/prisma-vet-nearby-store.ts',
]);
const rollback = 'output-evidence/security/day137/d137-completion-20261005-r13/rollback/';
for (const n of ['package.json', 'package-lock.json']) {
  const b = ref(rollback + n), expected = oldFiles.get('backend/' + n);
  assert.equal(b.sha256, expected.sha256); assert.equal(b.bytes, expected.bytes);
}
const beforePackage = read(rollback + 'package.json'), afterPackage = read('backend/package.json');
assert.deepEqual(beforePackage.dependencies, afterPackage.dependencies);
assert.deepEqual(beforePackage.overrides, afterPackage.overrides);
const beforeLock = read(rollback + 'package-lock.json'), afterLock = read('backend/package-lock.json');
const runtime = Object.entries(beforeLock.packages).filter(([p, v]) => p && !v.dev);
assert.equal(runtime.length, 123);
for (const [p, v] of runtime) assert.deepEqual(afterLock.packages[p], v, 'Runtime drift:' + p);
assert.deepEqual(Object.keys(afterLock.packages).filter(p => p && !afterLock.packages[p].dev).sort(),
  runtime.map(([p]) => p).sort());
const unchangedRoutes = ['adoption-chat', 'auth', 'rescue', 'vets'].map(n => 'backend/src/routes/' + n + '.ts');
unchangedRoutes.forEach(p => assert.equal(oldFiles.get(p).sha256, currentFiles.get(p).sha256));
const manifests = [
  'output-evidence/security/day137/d137-provider-subset-freeze-20261002-r1/evidence-manifest.json',
  'output-evidence/security/day137/d137-continuation-closure-20261002-r1/evidence-manifest.json',
];
const provider = read(manifests[0]); provider.files.forEach(verify);
const continuation = read(manifests[1]);
const privateFrozen = continuation.files.filter(f =>
  f.path.startsWith('output-evidence/security/day137/d137-local-20261002-r11/') ||
  f.path === 'backend/scripts/day137-boundary-extension-r2.ts');
assert(privateFrozen.some(f => f.path.endsWith('/private-object-proof.json')));
privateFrozen.forEach(verify);
const r11 = 'output-evidence/security/day137/d137-local-20261002-r11';
const p = read(r11 + '/private-object-proof.json');
assert.equal(p.sourceFingerprint, old.sourceFingerprint);
assert.equal(p.configBeforeSha256, p.configAfterSha256);
const ids = ['member_download', 'member_shelter_download', 'nonmember_download',
  'other_shelter_download', 'anonymous_download', 'wrong_thread_download', 'revoked_download'];
const roles = ['owner_adopter', 'shelter_A', 'outsider', 'shelter_B', 'anonymous', 'owner_adopter', 'shelter_A'];
const expected = [200, 200, 404, 404, 401, 404, 404];
const cases = read(r11 + '/cross-role-results.json').cases;
for (let i = 0; i < ids.length; i++) {
  const obs = p.observations.filter(o => o.id === ids[i]); assert.equal(obs.length, 1);
  const item = obs[0], c = cases.find(c => c.id === 'D137-PRIVATE-' + ids[i]);
  assert(c && c.verdict === 'PASS'); assert.equal(c.role, roles[i]);
  assert.equal(item.status, expected[i]); assert.equal(c.actual.status, expected[i]);
  assert(item.timestamp >= c.startedAt && item.timestamp <= c.endedAt);
  const sql = read(r11 + '/' + c.sqlOracle);
  assert.equal(sql.runId, p.runId); assert.equal(sql.id, c.id);
  assert.equal(Object.keys(sql.before).length, 28); assert.deepEqual(sql.after, sql.before);
  if (item.status === 200) {
    assert.equal(item.byteCount, 68); assert.equal(item.actualSha256, p.expectedSha256);
    assert.equal(item.cacheControl, 'private, no-store, max-age=0');
    assert.equal(item.vary, 'Authorization');
  } else assert.equal(item.privateBytesReturned, 0);
}
assert.equal(p.observations.find(o => o.id === 'public_path').privateBytesReturned, 0);
assert.equal(p.observations.find(o => o.id === 'object_cleanup').remainingOwnedObjects, 0);
const r20 = 'output-evidence/security/day137/d137-local-20261002-r20';
const r21 = 'output-evidence/security/day137/d137-local-20261002-r21';
const field20 = read(r20 + '/field-assertions.json');
assert.equal(field20.length, 25);
for (const f of field20) { assert.equal(f.verdict, 'PASS'); assert.deepEqual(f.actual, f.expected); }
const providerCleanup = read(r20 + '/provider-cleanup.json');
assert.equal(providerCleanup.verdict, 'PASS'); assert.equal(providerCleanup.auth.length, 5);
providerCleanup.auth.forEach(f => assert.equal(f.remaining, 0));
const sanitized = read(r21 + '/sanitized-byte-proof.json');
assert.equal(sanitized.metadataRemoved, true); assert.equal(sanitized.width, 1);
assert.equal(sanitized.height, 1); assert.equal(sanitized.bytes, 69);
assert.notEqual(sanitized.originalSha256, sanitized.sanitizedSha256);
assert.equal(read(r21 + '/provider-cleanup.json').verdict, 'PASS');
const queuePath = 'output-evidence/security/day137/d137-rescuelocal-20261005-r17/remaining-queue.json';
const queue = read(queuePath); assert.equal(queue.remaining.length, 25);
fs.mkdirSync(out);
const write = (n, v) => fs.writeFileSync(out + '/' + n, JSON.stringify(v, null, 2) + '\n', { flag: 'wx' });
write('contract.json', { schemaVersion: 1, day: 137, mode: 'OFFLINE_RECONCILIATION',
  allowedRoots: ['backend/src', 'backend/package.json', 'backend/package-lock.json',
    'backend/scripts', 'output-evidence/security/day137', 'scripts/qa/day137'],
  runtimeRequestsMax: 0, cloudRequestsMax: 0, modelCallsMax: 0, oldEnvelopesReset: false,
  stop: 'Hash/source mismatch, new external traffic, or unsupported promotion of partial proof' });
write('source-impact.json', { verdict: 'PASS_EXACT_SOURCE_AND_RUNTIME_DEPENDENCY_COMPARISON',
  oldSource: ref(oldPath), currentSource: ref(finalPath), oldFingerprint: old.sourceFingerprint,
  currentFingerprint: current.sourceFingerprint, delta,
  addedFiles: current.files.filter(f => !oldFiles.has(f.path)), runtimePackagesUnchanged: 123,
  changedProductionRepositories: ['prisma-review-store.ts', 'prisma-vet-nearby-store.ts'],
  unchangedRouteHashes: unchangedRoutes.map(ref),
  scopeLimit: 'No new execution at final fingerprint; reuse limited to recorded predicates in unaffected flows' });
const groups = [
  { id: 'PRIVATE_CHAT', canonicalRows: 5, recorded: ['two real private byte SHA/count matches',
    'private cache-control/Vary', 'five denial variants', '28-table no-effect SQL',
    'public-path denial', 'owned object cleanup'],
    missing: ['complete native response/header checkpoints including Pragma/nosniff',
      'native media/member row projection required by final oracle'],
    evidence: [ref(r11 + '/private-object-proof.json'), ref(r11 + '/cross-role-results.json')],
    disposition: 'REUSE_RECORDED_BYTE_PRIVACY_PREDICATES_ONLY' },
  { id: 'VERIFY_EMAIL', canonicalRows: 5, recorded: ['five unique real provider verification successes',
    'subject/user/verified equality', 'independent SQL verified flag', 'provider confirmed readback',
    'replay denied and owned account deletion'],
    missing: ['full native response DTO', 'cryptographic JWT verification/claims/expiry',
      'per-session Redis identity/index/TTL effect checkpoint'],
    evidence: [ref(r20 + '/field-assertions.json'), ref(r20 + '/provider-cleanup.json')],
    disposition: 'REUSE_RECORDED_PROVIDER_FACTS_ONLY' },
  { id: 'MEDIA_UPLOAD_COMPLETE', canonicalRows: 10, recorded: ['four caller-bound tickets',
    'three foreign complete denials', 'one signed upload and production sanitization',
    'real derivative SHA/PNG dimensions/metadata removal', 'owned cleanup'],
    missing: ['full ticket/complete native DTO and upload-session row contract',
      'anonymous ticket/complete baseline packet in this provider slice',
      'expiry/cache and exact effect binding on final oracle'],
    evidence: [ref(r21 + '/field-assertions.json'), ref(r21 + '/sanitized-byte-proof.json'),
      ref(r21 + '/provider-cleanup.json')], disposition: 'REUSE_RECORDED_SANITIZATION_FACTS_ONLY' },
  { id: 'VET_REVIEW_PHOTO', canonicalRows: 5, recorded: [],
    missing: ['production-configured real provider upload/bytes/cleanup proof for all five roles'],
    evidence: [ref('output-evidence/security/day137/d137-mediabytes-20261005-r18/acceptance-validation.json')],
    disposition: 'NOT_RUN_VALID_PRODUCTION_CONFIGURATION' },
];
const summary = { schemaVersion: 1, verdict: 'PARTIAL_HISTORICAL_RECONCILIATION',
  currentSourceFingerprint: current.sourceFingerprint, preservedOriginalFingerprint: old.sourceFingerprint,
  providerFrozenFilesVerified: provider.files.length, privateHistoricalFilesVerified: privateFrozen.length,
  addedCanonicalBindings: 0, currentCanonicalAccepted: 300, canonicalRequired: 325,
  remainingCanonical: 25, groups,
  quota: { disposition: 'PARTIAL_REQUIRES_FINAL_BUILD_LINK',
    evidence: ref(r11 + '/integrated-quota-proof.json'),
    reason: 'Historic Review helpful quota journey touches changed Review repository; unchanged guard/store alone is insufficient' },
  fullStateContractComplete: false, securitySignoffComplete: false,
  cloudRequests: 0, runtimeRequests: 0, modelCalls: 0, fullDay137Acceptance: false,
  nextDayStarted: false, historicalEvidenceOverwritten: false };
function validate(s) {
  assert.equal(s.schemaVersion, 1); assert.equal(s.verdict, 'PARTIAL_HISTORICAL_RECONCILIATION');
  assert.equal(s.addedCanonicalBindings, 0); assert.equal(s.currentCanonicalAccepted, 300);
  assert.equal(s.remainingCanonical, 25); assert.equal(s.fullDay137Acceptance, false);
  assert.equal(s.nextDayStarted, false); assert.equal(s.cloudRequests, 0);
  assert.equal(s.runtimeRequests, 0); assert.equal(s.groups.length, 4);
  assert.equal(s.groups.reduce((n, g) => n + g.canonicalRows, 0), 25);
  for (const g of s.groups) { assert(g.missing.length > 0); g.evidence.forEach(verify); }
}
validate(summary);
const negatives = [s => s.addedCanonicalBindings = 25, s => s.remainingCanonical = 0,
  s => s.fullDay137Acceptance = true, s => s.groups[0].missing = [],
  s => s.groups[1].evidence[0].sha256 = '0'.repeat(64), s => s.cloudRequests = 1];
negatives.forEach(m => { const bad = structuredClone(summary); m(bad); assert.throws(() => validate(bad)); });
write('reconciliation.json', summary);
write('validation.json', { verdict: 'PASS_PARTIAL_SCHEMA_AND_EVIDENCE_READBACK',
  positive: 1, negativesRejected: negatives.length, productCasesAdded: 0,
  reconciliation: ref(out + '/reconciliation.json'), fullDay137Acceptance: false });
write('remaining-work.json', { sourceFingerprint: current.sourceFingerprint,
  rows: queue.remaining, canonicalAccepted: 300, canonicalRequired: 325,
  instructions: ['Do not resume R18 or reset exhausted correction budget',
    'Validate effective production configuration before any infrastructure startup',
    'Preserve configured Supabase and use real review-photo provider; never weaken validator',
    'Private bytes and provider media are separate surfaces; do not conflate their acceptance',
    'Freeze a complete final field/state/effect contract before new acceptance traffic',
    'Full state/privacy/quota/signoff and quality gaps remain beyond 25 baseline rows'],
  fullDay137Acceptance: false });
current.files.forEach(verify);
const files = fs.readdirSync(out).map(n => ref(out + '/' + n));
files.push(ref('scripts/qa/day137/reconcile-day137-provider-r19.mjs'));
write('evidence-manifest.json', { schemaVersion: 1, kind: 'DAY137_OFFLINE_RECONCILIATION_R19',
  files, fileCount: files.length, originalFrozenManifests: manifests.map(ref),
  frozenAt: new Date().toISOString(), fullDay137Acceptance: false });
files.forEach(verify);
write('freeze-validation.json', { verdict: 'PASS_STABLE_HASH_SECOND_READ',
  manifest: ref(out + '/evidence-manifest.json'), files: files.length, productCasesAdded: 0 });
console.log(JSON.stringify({ verdict: summary.verdict, historicalFilesVerified: provider.files.length + privateFrozen.length,
  runtimeDependenciesUnchanged: runtime.length, newCanonical: 0, canonical: 300, remaining: 25 }));
