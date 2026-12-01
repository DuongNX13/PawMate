import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { validateMediaBytesCase } from './day137-mediabytes-oracle-r18.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const control = 'output-evidence/security/day137/d137-private-media-20261005-r20';
const runtime = 'output-evidence/security/day137/d137-local-private-20261005-r20';
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ref = p => {
  const b = fs.readFileSync(path.join(root, p));
  return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') };
};
const verify = r => assert.deepEqual(ref(r.path), r);
const write = (n, value) => fs.writeFileSync(path.join(root, control, n),
  JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
assert(!fs.existsSync(path.join(root, control, 'acceptance-validation.json')), 'IMMUTABLE_CLOSURE');
const source = read('output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json');
source.files.forEach(verify);
const plan = read(runtime + '/plan.json');
const results = read(runtime + '/cross-role-results.json');
const fixture = read(runtime + '/expected-fixture.json');
const bytes = fs.readFileSync(path.join(root, runtime, 'fixture.png'));
const schema = fs.readFileSync(path.join(root, 'backend/prisma/schema.prisma'), 'utf8');
const executedProducer = ref(control + '/producer-before-url-correction.ts');
assert.equal(results.producerHash, executedProducer.sha256);
assert.equal(results.sourceFingerprint, source.sourceFingerprint);
assert.equal(plan.cases.length, 25);
assert.equal(results.cases.length, 25);
assert.equal(results.verdict, 'FAIL'); // Postcase failure is preserved, never rewritten.
assert.equal(new Set(results.cases.map(c => c.id)).size, 25);
let assertions = 0;
let positive;
for (const p of plan.cases) {
  const c = results.cases.find(c => c.id === p.id);
  assert.equal(c.verdict, 'PASS');
  verify(c.responseRef); verify(c.sqlRef);
  const args = { planned: p, actual: c, raw: read(c.responseRef.path), sql: read(c.sqlRef.path),
    f: fixture.values, runId: results.runId, sourceFingerprint: source.sourceFingerprint,
    producerHash: executedProducer.sha256, schema, bytes };
  const validation = validateMediaBytesCase(args);
  assert.equal(validation.verdict, 'PASS', validation.errors.join(','));
  assertions += validation.assertions;
  if (p.expectedStatus === 200) positive ??= args;
}
assert(positive);
const negativeMutations = [
  x => x.raw.runId = 'stale', x => x.raw.pragma = undefined,
  x => x.raw.binarySha256 = 'wrong',
  x => x.sql.rowsBefore.participants.pop(),
  x => x.sql.after.users.contentHash = 'modified',
];
for (const mutate of negativeMutations) {
  const bad = structuredClone(positive);
  bad.bytes = bytes;
  mutate(bad);
  assert.equal(validateMediaBytesCase(bad).verdict, 'PARTIAL');
}
const cleanup = read(runtime + '/cleanup.json');
assert(Object.values(cleanup).every(v => v === true));
const local = read(runtime + '/fixture-cleanup.json');
assert.equal(local.remainingRows, 0); assert.equal(local.redisRemaining, 0);
const provider = read(runtime + '/provider-cleanup.json');
assert.equal(provider.verdict, 'PASS'); assert.equal(provider.remainingOwnedObjects, 0);
const metadata = read(control + '/metadata-readback.json');
assert.equal(metadata.verdict, 'PASS_METADATA_UNCHANGED');
assert.equal(metadata.beforeSha256, metadata.afterSha256); assert.equal(metadata.public, false);
const budget = read(control + '/request-budget.json');
assert.equal(budget.runtime, 33); assert.equal(budget.cloud, 9);
assert.equal(budget.cleanup, 3); assert(!budget.closedAt);
// Keep historical public-path denial at its original identity, not a current traffic claim.
const history = read('output-evidence/security/day137/d137-provider-reconciliation-20261005-r19/reconciliation.json');
const privateGroup = history.groups.find(g => g.id === 'PRIVATE_CHAT');
privateGroup.evidence.forEach(verify);
const historicalPublic = read('output-evidence/security/day137/d137-local-20261002-r11/private-object-proof.json');
assert.equal(historicalPublic.observations.find(x => x.id === 'public_path').privateBytesReturned, 0);
write('acceptance-validation.json', {
  verdict: 'PASS_25_PRIVATE_CASE_ORACLES', sourceFingerprint: source.sourceFingerprint,
  executedHarness: executedProducer, recipes: 25, baseline: 5, assertions,
  negativeControls: negativeMutations.length, runnerExit: 1,
  firstFailure: ref(runtime + '/first-failure.json'),
  failureDisposition: 'postcase URL allowlist defect; corrected offline RED1/GREEN0; no API case replay',
  urlRed: ref(control + '/url-red.stdout.log'), urlGreen: ref(control + '/url-green.stdout.log'),
  historicalPublicPath: { reference: ref('output-evidence/security/day137/d137-local-20261002-r11/private-object-proof.json'),
    sourceFingerprint: historicalPublic.sourceFingerprint,
    reuse: 'historical public-path denial only; current public-path probe NOT_EXECUTED' },
  metadataReadback: ref(control + '/metadata-readback.json'),
  wholeRunnerPass: false, fullDay137Acceptance: false,
});
const remaining = read('output-evidence/security/day137/d137-provider-reconciliation-20261005-r19/remaining-work.json');
const reqs = remaining.rows.filter(r => r.path === '/adoption/chat/:threadId/media/:mediaId');
assert.equal(reqs.length, 5);
const bindings = reqs.map(r => {
  const p = plan.cases.find(p => p.baseline && p.role === r.role);
  assert.equal(p.expectedStatus, r.declaredExpectedStatus);
  const c = results.cases.find(c => c.id === p.id);
  return { canonicalRequirementId: r.id, caseId: c.id, runId: c.runId,
    role: c.role, method: c.method, path: r.path, expectedStatus: p.expectedStatus,
    response: c.responseRef, sql: c.sqlRef, source: r.basis,
    finalSourceFingerprint: source.sourceFingerprint };
});
write('canonical-bindings.json', { sourceFingerprint: source.sourceFingerprint,
  previous300: ref('output-evidence/security/day137/d137-rescuelocal-20261005-r17/canonical-bindings.json'),
  newBindings: 5, explicitBaselineBound: 305, baselineRequired: 325, bindings,
  fullDay137Acceptance: false });
write('remaining-queue.json', { ...remaining, canonicalAccepted: 305,
  rows: remaining.rows.filter(r => !reqs.includes(r)), fullDay137Acceptance: false });
write('cleanup-provenance-validation.json', { verdict: 'PASS_OWNED_CLEANUP_HASH_READBACK',
  sourceFiles: source.files.length, sourceFingerprint: source.sourceFingerprint,
  localCleanup: cleanup, remainingRows: 0, redisRemaining: 0, remainingOwnedObjects: 0,
  metadataUnchanged: true, cloudCalls: budget.cloud, runtimeRequests: budget.runtime,
  fullDay137Acceptance: false });
budget.closedAt = new Date().toISOString();
budget.closure = 'SCOPED_CASE_PROOF_ACCEPTED_WITH_PRESERVED_POSTCASE_FAILURE';
fs.writeFileSync(path.join(root, control, 'request-budget.json'), JSON.stringify(budget, null, 2) + '\n');
write('envelope-closure.json', { envelopeId: budget.envelopeId, startedAt: budget.startedAt,
  closedAt: budget.closedAt, runtime: budget.runtime, cloud: budget.cloud,
  maximumRuntime: 120, maximumCloud: 10, unusedCallsDiscarded: 1, corrections: 1,
  oldEnvelopeReset: false, noRuntimeRetry: true, fullDay137Acceptance: false });
const files = [];
const walk = rel => {
  for (const e of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const p = rel + '/' + e.name;
    if (e.isDirectory()) walk(p); else files.push(ref(p));
  }
};
walk(control); walk(runtime);
const secrets = files.filter(r => /\.(json|log|md|ts)$/.test(r.path)).filter(r => {
  const s = fs.readFileSync(path.join(root, r.path), 'utf8');
  return /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+|sb_secret_[A-Za-z0-9_-]+/.test(s);
});
assert.equal(secrets.length, 0, 'RAW_SECRET_SCAN');
write('evidence-manifest.json', { schemaVersion: 1, files, sourceFingerprint: source.sourceFingerprint,
  fileCount: files.length, secretScan: { rawJwtOrSupabaseSecretMatches: 0,
    limitation: 'synthetic fixture evidence; not comprehensive PII certification' },
  fullDay137Acceptance: false });
files.forEach(verify);
write('freeze-validation.json', { verdict: 'PASS_STABLE_HASH_SECOND_READ', files: files.length,
  manifest: ref(control + '/evidence-manifest.json'), fullDay137Acceptance: false });
console.log(JSON.stringify({ privateCases: 25, baseline: 305, remaining: 20,
  assertions, cloudCalls: 9, runnerExit: 1, fullDay137Acceptance: false }));
