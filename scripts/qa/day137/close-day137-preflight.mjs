// Static continuation closure only. No runtime/provider/storage calls.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { sha256, loadAndValidate } from './validate-day137-pack.mjs';
import { loadCompletion } from './validate-day137-completion.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const runId = process.argv[2];
assert(/^d137-preflight-closure-[a-z0-9-]{6,40}$/.test(runId ?? ''), 'RUN_ID');
const out = path.join(root, 'output-evidence/security/day137', runId);
assert(!fs.existsSync(out), 'IMMUTABLE_RUN');
const read = relative => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
const ref = relative => {
  const bytes = fs.readFileSync(path.join(root, relative));
  return { path: relative, bytes: bytes.length, sha256: sha256(bytes) };
};
const verify = reference => {
  const current = ref(reference.path);
  assert.equal(current.bytes, reference.bytes, `SIZE:${reference.path}`);
  assert.equal(current.sha256, reference.sha256, `HASH:${reference.path}`);
};
const oldGatePath = 'docs/management/gates/D137-SECURITY-PROGRESS-20261001.json';
const oldGate = read(oldGatePath);
const oldRefs = Object.values(oldGate).filter(value => value?.path && Number.isInteger(value.bytes) && value.sha256);
oldRefs.forEach(verify);
const oldManifest = read(oldGate.manifest.path);
oldManifest.files.forEach(verify);
const source = read('output-evidence/security/day137/d137-entry-20261001-r1/source-manifest.json');
source.files.forEach(verify);
const localRoot = 'output-evidence/security/day137/d137-preflight-checks-20261002-r2';
const preflight = read(`${localRoot}/preflight-validation.json`);
assert.equal(preflight.verdict, 'PASS_HARNESS_ONLY');
assert.deepEqual(preflight.primaryExits, [0, 0]);
assert.deepEqual(preflight.counterfactual, { session: { red: 1, green: 0 }, booleanSupplement: { red: 1, green: 0 } });
const tests = fs.readFileSync(path.join(root, localRoot, 'local-tests.stdout.log'), 'utf8');
assert(/# tests 70\s/.test(tests) && /# pass 70\s/.test(tests) && /# fail 0\s/.test(tests) && /# skipped 0\s/.test(tests), 'LOCAL_TEST_COUNT');
const contractRef = ref('output-evidence/security/day137/d137-preflight-20261002-r2/state-contract.json');
const contract = read(contractRef.path);
assert.equal(contract.baselineRowCount, 325);
assert.equal(contract.requirements.length, 549);
assert.equal(contract.resourceStateContractComplete, false);
const historical = {};
for (const previous of ['d137-local-20261001-r7', 'd137-local-20261001-r9']) {
  const base = loadAndValidate(root, previous);
  const completion = loadCompletion(root, previous, contractRef);
  historical[previous] = { execution: base.execution.verdict, cleanup: base.cleanup.verdict,
    baselineCoverage: base.acceptance, strictCompletion: completion };
}
assert.equal(historical['d137-local-20261001-r7'].execution, 'PASS');
assert.equal(historical['d137-local-20261001-r9'].execution, 'FAIL');
assert(Object.values(historical).every(item => item.strictCompletion.verdict === 'PARTIAL'), 'HISTORICAL_PROMOTION_FORBIDDEN');
fs.mkdirSync(out, { recursive: true });
const write = (name, data) => fs.writeFileSync(path.join(out, name), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
write('historical-validation.json', historical);
write('source-history-validation.json', { verdict: 'PASS', checkedAt: new Date().toISOString(),
  oldGate: ref(oldGatePath), oldGateReferences: oldRefs.length, historicalFiles: oldManifest.files.length,
  protectedFiles: source.files.length, sourceFingerprint: source.sourceFingerprint,
  note: 'Rehash only; historical behavior and cleanup claims are not fresh runtime observations.' });
write('disposition.json', { schemaVersion: 1, runId, day: 137, decision: 'PARTIAL', executionStatus: 'IN_PROGRESS',
  exitGatePassed: false, localHarness: { testsPassed: 70, skipped: 0, typecheckExit: 0, proof: ref(`${localRoot}/preflight-validation.json`) },
  contract: { reference: contractRef, baselineRows: 325, revokedBearerRows: 184, flagOffRows: 40,
    draftRequirements: 549, complete: false, retrospectiveResultsRebound: false,
    note: '549 draft rows are not a new completion denominator: concrete supplemental resource-state/field recipes remain unresolved.' },
  budgets: { previous: { cap: 800, used: 799 }, thisContinuation: { runtimeRequests: 0, cloudRequests: 0 },
    proposed: { maxTotalRequests: 800, maxRuntimeMinutes: 40, maxOwnedStorageObjects: 2, status: 'PENDING_USER_APPROVAL' } },
  blockers: ['Final Redis oracle still requires real runtime retest; helper is not yet wired into the runtime harness.',
    '153 historical baseline rows missing; new draft must receive executable payload/state/field/SQL bindings.',
    'Private Storage and integrated Redis quota proof missing.',
    'Provider verification boundary unresolved; no malformed-token/mock substitute or implicit new provider authority.',
    'New runtime envelope awaits the single pending user reply.'],
  productionMutation: false, cloudMutation: false, historicalMutation: false, newRuntimeStarted: false,
  nextDay: 'NOT_STARTED_ENTRY_NOT_SATISFIED' });
const walk = relative => fs.readdirSync(path.join(root, relative), { withFileTypes: true }).flatMap(entry => {
  const name = `${relative}/${entry.name}`;
  assert(!entry.isSymbolicLink(), 'SYMLINK_NOT_ALLOWED');
  return entry.isDirectory() ? walk(name) : [name];
});
const dirs = ['d137-preflight-20261002-r1', 'd137-preflight-20261002-r2',
  'd137-preflight-checks-20261002-r1', 'd137-preflight-checks-20261002-r2', runId];
const sources = ['backend/scripts/day137-session-oracle.mjs', 'backend/scripts/day137-session-oracle.test.mjs',
  'scripts/qa/day137/build-day137-state-contract.mjs', 'scripts/qa/day137/build-day137-state-contract.test.mjs',
  'scripts/qa/day137/validate-day137-completion.mjs', 'scripts/qa/day137/validate-day137-completion.test.mjs',
  'scripts/qa/day137/run-day137-preflight-checks.mjs', 'scripts/qa/day137/close-day137-preflight.mjs'];
const files = [...dirs.flatMap(dir => walk(`output-evidence/security/day137/${dir}`)), ...sources].sort().map(ref);
// Writers above are synchronous and closed; recursive second read includes the
// counterfactual source copies omitted by the small per-run manifest.
files.forEach(verify);
write('evidence-manifest.json', { schemaVersion: 1, runId, capturedAt: new Date().toISOString(), fileCount: files.length, files });
write('integrity-validation.json', { verdict: 'PASS', stableSecondRead: true, verifiedFiles: files.length,
  behaviorAcceptance: 'PARTIAL_NOT_PASS', runtimeRequests: 0, cloudRequests: 0 });
console.log(JSON.stringify({ runId, decision: 'PARTIAL', localTests: 70, source: 'PASS', history: 'PASS', integrity: 'PASS',
  files: files.length, runtimeRequests: 0, cloudRequests: 0, approval: 'PENDING_USER_APPROVAL' }));
