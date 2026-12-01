import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { REQUIRED } from './day137-final-provider-oracle-r24.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const relativeControl = 'output-evidence/security/day137/d137-final-provider-controls-20261006-r24';
const control = path.join(root, relativeControl);
assert(!fs.existsSync(control), 'FRESH_PREPARATION_ONLY');
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ref = p => { const b = fs.readFileSync(path.join(root, p)); return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; };
const verify = r => assert.deepEqual(ref(r.path), r, 'INPUT_DRIFT');
const source = read('output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json');
source.files.forEach(verify);
const queue = read('output-evidence/security/day137/d137-review-photo-controls-20261005-r23/remaining-queue.json');
const rows = REQUIRED.map(id => { const row = queue.rows.find(r => r.id === id); assert(row); return row; });
assert.equal(new Set(rows.map(r => r.id)).size, 15);
const references = [
  'backend/scripts/day137-final-provider-proof-r24.ts',
  'backend/scripts/day137-final-provider-boundary-r24.mjs',
  'backend/scripts/day137-final-provider-budget-r24.mjs',
  'backend/scripts/day137-provider-guard.mjs',
  'backend/scripts/day137-provider-fixture.mjs',
  'backend/scripts/day137-bootstrap-r20.ts',
  'backend/scripts/day137-effective-config-preflight-r20.ts',
  'scripts/qa/day137/Invoke-Day137FinalProvider-r24.ps1',
  'scripts/qa/day137/close-day137-final-provider-r24.mjs',
  'scripts/qa/day137/day137-final-provider-oracle-r24.mjs',
  'scripts/qa/day137/day137-native-complete-contract-r24.test.mjs',
  'scripts/qa/day137/day137-final-provider-oracle-r24.test.mjs',
  'scripts/qa/day137/day137-public-sql-r8b.mjs',
  'backend/package-lock.json',
  'backend/node_modules/@supabase/storage-js/dist/index.cjs',
  'docs/management/gates/D136-SECURITY-EXIT-20261001.json',
  'docs/management/gates/D137-SECURITY-PROGRESS-20261005-R23.json',
  'output-evidence/security/day137/d137-review-photo-controls-20261005-r23/remaining-queue.json',
  'output-evidence/security/day137/d137-final-provider-preparation-20261006-r24/red-sdk-validation.json',
  'output-evidence/security/day137/d137-final-provider-preparation-20261006-r24/red-native-validation.json',
  'output-evidence/security/day137/d137-final-provider-preparation-20261006-r24/red-dto-validation.json',
  'output-evidence/security/day137/d137-final-provider-preparation-20261006-r24/green-fixed-validation.json',
].map(ref);
const contract = {
  schemaVersion: 1, day: 137, contractId: 'd137-final-provider-r24',
  runId: 'd137-final-provider-20261006-r24', sourceFingerprint: source.sourceFingerprint,
  scope: 'Fifteen native Auth/media baseline cases only; not full Day137 acceptance',
  requiredCaseIds: REQUIRED, cases: rows, refs: references,
  allowlistedProject: 'qeoowayxfqyhfcgnrfnv', origin: 'https://qeoowayxfqyhfcgnrfnv.supabase.co',
  authorityStatus: 'PENDING_EXACT_SCOPE',
  cloudCallsMax: 45, cloudOrdinaryMax: 32, cloudCleanupReserve: 13,
  runtimeCallsMax: 80, runtimeMinutesMax: 60, modelEvaluationCallsMax: 0,
  expectedNativeRuntimeCalls: 24, expectedProviderCalls: 45,
  maximumOwnedAuthAccounts: 5, maximumOwnedStorageObjects: 2,
  permittedRemoteWrites: ['generateLink for five unique synthetic @pawmate.test accounts without sending email', 'verify owned single-use signup links', 'write two unique owned synthetic objects', 'delete exact owned fixtures and verify absence'],
  prohibited: ['existing data/object changes', 'policy/bucket/config changes', 'broad Auth discovery', 'production source/router/flags/lockfile changes', 'R23 retry or deadline waiver', 'credential output', 'next Day start', 'silent cap or deadline reset'],
  correctionCyclesMaxPerFailureClass: 1, everyFailedCallCounts: true,
  stopConditions: ['missing exact authority', 'first product defect', 'scope or ownership uncertainty', 'hard budget/deadline exhausted', 'same failure after one evidence-based correction'],
  requiredOutputs: ['state-results.json', 'provider-journal.json', 'fixture-cleanup.json', 'provider-cleanup.json', 'cleanup.json', 'acceptance-validation.json', 'cleanup-provenance-validation.json', 'evidence-manifest.json', 'freeze-validation.json'],
  previousAcceptedCanonical: 305, maximumAfterThisLane: 320, fullDay137Acceptance: false,
  r23PhotoCandidates: { count: 5, status: 'STAGED_LATE_CLOSURE_NOT_PROMOTED', automaticallyPromoted: false },
};
const envelope = {
  schemaVersion: 1, day: 137, envelopeId: contract.contractId,
  authorityStatus: 'PENDING_EXACT_SCOPE', authorityApproval: null,
  project: contract.allowlistedProject, cloudCallsMax: 45, runtimeCallsMax: 80,
  runtimeMinutesMax: 60, modelEvaluationCallsMax: 0,
  maximumOwnedAuthAccounts: 5, maximumOwnedStorageObjects: 2,
  cleanupReserveCalls: 13, correctionCyclesMaxPerFailureClass: 1,
  budgetInitialized: false, fullDay137Acceptance: false,
};
function validate(c, e) {
  assert.equal(c.schemaVersion, 1); assert.equal(c.day, 137); assert.equal(c.sourceFingerprint, source.sourceFingerprint);
  assert.deepEqual(c.requiredCaseIds, REQUIRED); assert.equal(c.cases.length, 15);
  assert(c.refs.length >= 18); c.refs.forEach(verify);
  for (const k of ['cloudCallsMax', 'runtimeCallsMax', 'runtimeMinutesMax', 'modelEvaluationCallsMax']) assert.equal(c[k], e[k]);
  assert.equal(e.authorityStatus, 'PENDING_EXACT_SCOPE'); assert.equal(e.authorityApproval, null);
  assert.equal(e.budgetInitialized, false); assert.equal(e.maximumOwnedAuthAccounts, 5);
  assert.equal(c.cloudOrdinaryMax + c.cloudCleanupReserve, c.cloudCallsMax);
  assert.equal(c.expectedProviderCalls, 45); assert.equal(c.fullDay137Acceptance, false);
  assert.equal(c.r23PhotoCandidates.automaticallyPromoted, false);
  return true;
}
validate(contract, envelope);
let negatives = 0;
for (const mutation of [c => c.requiredCaseIds.pop(), c => c.cases.pop(), c => c.sourceFingerprint = 'invalid', c => c.cloudCallsMax = 46, c => c.fullDay137Acceptance = true, c => c.r23PhotoCandidates.automaticallyPromoted = true]) {
  const changed = structuredClone(contract); mutation(changed); assert.throws(() => validate(changed, envelope)); negatives++;
}
fs.mkdirSync(control, { recursive: true });
const write = (name, value) => fs.writeFileSync(path.join(control, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
write('contract.json', contract); write('envelope.json', envelope);
const shell = 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
const testRun = 'd137-final-provider-pending-test-r24';
const testRoot = path.join(root, 'output-evidence/security/day137', testRun);
const budget = path.join(control, 'request-budget.json');
assert(!fs.existsSync(testRoot) && !fs.existsSync(budget));
const command = [ '-NoProfile', '-File', path.join(root, 'scripts/qa/day137/Invoke-Day137FinalProvider-r24.ps1'), '-RunId', testRun, '-EnvelopePath', path.join(control, 'envelope.json') ];
const startedAt = new Date().toISOString();
const result = spawnSync(shell, command, { cwd: root, encoding: 'utf8', timeout: 30000 });
fs.writeFileSync(path.join(control, 'pending-authority.stdout.log'), result.stdout ?? '', { flag: 'wx' });
fs.writeFileSync(path.join(control, 'pending-authority.stderr.log'), result.stderr ?? '', { flag: 'wx' });
assert.equal(result.status, 1); assert((result.stderr ?? '').includes('Remote Auth authority still pending'));
assert(!fs.existsSync(testRoot) && !fs.existsSync(budget), 'PENDING_AUTHORITY_CREATED_RUNTIME');
source.files.forEach(verify); references.forEach(verify);
write('preparation-validation.json', {
  schemaVersion: 1, verdict: 'PASS_OFFLINE_PREPARATION_ONLY', generatedAt: new Date().toISOString(),
  contract: ref(relativeControl + '/contract.json'), envelope: ref(relativeControl + '/envelope.json'),
  positiveControls: 1, negativeControls: negatives,
  pendingAuthorityTest: { command: [shell, ...command], startedAt, endedAt: new Date().toISOString(), exitCode: result.status, stdout: ref(relativeControl + '/pending-authority.stdout.log'), stderr: ref(relativeControl + '/pending-authority.stderr.log'), noBudgetCreated: true, noRuntimeCreated: true },
  sourceFilesVerified: source.files.length, sourceFingerprint: source.sourceFingerprint,
  remoteCalls: 0, runtimeApiCalls: 0, acceptedCanonicalBindingsAdded: 0,
  officialCanonicalAccepted: 305, fullDay137Acceptance: false,
});
console.log(JSON.stringify({ verdict: 'PASS_OFFLINE_PREPARATION_ONLY', cases: 15, remoteCalls: 0, budgetInitialized: false, fullDay137Acceptance: false }));
