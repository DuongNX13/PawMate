import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../../..');
const control = 'output-evidence/security/day137/d137-final-provider-controls-20261006-r24';
const local = 'output-evidence/security/day137/d137-final-provider-preparation-20261006-r24';
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ref = p => { const b = fs.readFileSync(path.join(root, p)); return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; };
const verify = r => assert.deepEqual(ref(r.path), r, 'ARTIFACT_DRIFT');
const write = (p, v) => fs.writeFileSync(path.join(root, p), JSON.stringify(v, null, 2) + '\n', { flag: 'wx' });
const previousPath = 'docs/management/gates/D137-SECURITY-PROGRESS-20261005-R23.json';
const previous = read(previousPath), c = read(control + '/contract.json');
const p = read(control + '/preparation-validation.json'); verify(p.contract); verify(p.envelope); c.refs.forEach(verify);
const source = read('output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json'); source.files.forEach(verify);
const oldFreeze = read('output-evidence/security/day137/d137-review-photo-controls-20261005-r23/freeze-validation.json');
verify(oldFreeze.manifest); read(oldFreeze.manifest.path).files.forEach(verify); verify(previous.dependency_gate);
const green = read(local + '/green-fixed-validation.json');
assert(green.commands.length === 3 && green.commands.every(c => c.exitCode === 0));
green.commands.forEach(c => { verify(c.stdout); verify(c.stderr); });
assert(fs.readFileSync(path.join(root, green.commands[0].stdout.path), 'utf8').includes('tests 38'));
for (const red of ['red-sdk-validation.json', 'red-native-validation.json', 'red-dto-validation.json']) {
  const r = read(local + '/' + red); assert.equal(r.commands.length, 1); assert.equal(r.commands[0].exitCode, 1);
  verify(r.commands[0].stdout); verify(r.commands[0].stderr);
}
const review = local + '/independent-review.md', followup = local + '/independent-review-followup.md';
assert.equal(ref(review).sha256, '7c6750b333a9fdd2c38a5dca7024d13a3984959e7117914989a10e708d5b640a');
assert.equal(ref(followup).sha256, 'f9aa96b218b830e64b6d4ca65c54fedbb061b655237889a2f78fe0e170254f77');
assert.equal(p.verdict, 'PASS_OFFLINE_PREPARATION_ONLY'); assert.equal(p.pendingAuthorityTest.exitCode, 1);
verify(p.pendingAuthorityTest.stdout); verify(p.pendingAuthorityTest.stderr);
assert(!fs.existsSync(path.join(root, control, 'request-budget.json')));
assert(!fs.existsSync(path.join(root, 'output-evidence/security/day137/d137-final-provider-20261006-r24')));
const gate = {
  schema_version: 1, day: 137, decision: 'BLOCKED', execution_status: 'IN_PROGRESS',
  scope: 'R24 offline harness preparation only; provider Auth authority pending',
  exit_gate_passed: false, next_day_started: false, history_overwritten: false,
  generated_at: new Date().toISOString(), source_fingerprint: source.sourceFingerprint,
  previous_progress_gate: ref(previousPath), dependency_gate: previous.dependency_gate,
  report: ref('docs/qa/security/day137/DAY137_CONTINUATION_20261006_R24.md'),
  canonical_bindings: previous.canonical_bindings, remaining_queue: previous.remaining_queue,
  current_results: previous.current_results,
  preparation: {
    contract: ref(control + '/contract.json'), envelope: ref(control + '/envelope.json'),
    validation: ref(control + '/preparation-validation.json'), local_tests: ref(local + '/green-fixed-validation.json'),
    independent_review: ref(review), focused_followup: ref(followup),
    focused_test_count: 38, remote_calls: 0, runtime_api_calls: 0,
    canonical_bindings_added: 0, authority_status: 'PENDING_EXACT_SCOPE', budget_initialized: false,
    independent_review_scope: 'F1/F2/F3 harness contract fixes only, not full Day sign-off',
    live_provider_acceptance: 'NOT_RUN',
  },
  r23_envelope: previous.r23_envelope,
  quality: previous.quality, quality_interpretation: previous.quality_interpretation,
  blockers: [
    'Exact approval for 45cloud/80localAPI/60minute owned Auth/media fixture envelope pending; no new provider run started',
    '20 canonical not promoted: 15 provider baselines NOT_RUN and photo5 staged after R23 late closure',
    'Full59state/field/effect/privacy, current public-path bypass, early-security sign-off/delta checklist and full acceptance review incomplete',
    'Full mandatory quality/complexity/coverage-policy disposition incomplete; fresh R24 checks are scoped only',
  ],
};
const exactKeys = Object.keys(gate).sort();
function validate(g) {
  assert.deepEqual(Object.keys(g).sort(), exactKeys);
  assert.equal(g.schema_version, 1); assert.equal(g.day, 137);
  assert.equal(g.decision, 'BLOCKED'); assert.equal(g.execution_status, 'IN_PROGRESS');
  assert.equal(g.exit_gate_passed, false); assert.equal(g.next_day_started, false); assert.equal(g.history_overwritten, false);
  assert.equal(g.source_fingerprint, source.sourceFingerprint); assert(Array.isArray(g.blockers) && g.blockers.length === 4);
  assert.deepEqual(g.current_results, previous.current_results);
  assert.equal(g.current_results.explicit_baseline_slice_bound, 305); assert.equal(g.current_results.full_day_acceptance, false);
  assert.equal(g.preparation.remote_calls, 0); assert.equal(g.preparation.runtime_api_calls, 0);
  assert.equal(g.preparation.canonical_bindings_added, 0); assert.equal(g.preparation.authority_status, 'PENDING_EXACT_SCOPE');
  assert.equal(g.preparation.budget_initialized, false); assert.equal(g.preparation.live_provider_acceptance, 'NOT_RUN');
  assert.equal(g.preparation.focused_test_count, 38);
  assert.deepEqual(g.r23_envelope, previous.r23_envelope);
  [g.previous_progress_gate, g.dependency_gate, g.report, g.canonical_bindings, g.remaining_queue,
    ...Object.values(g.preparation).filter(x => x && typeof x === 'object')].forEach(verify);
}
validate(gate);
const mutations = [g => delete g.blockers, g => g.exit_gate_passed = true, g => g.next_day_started = true,
  g => g.current_results.explicit_baseline_slice_bound = 320, g => g.preparation.authority_status = 'APPROVED_EXACT_SCOPE',
  g => g.preparation.budget_initialized = true, g => g.preparation.remote_calls = 1,
  g => g.preparation.canonical_bindings_added = 15, g => g.preparation.local_tests.sha256 = 'bad'];
mutations.forEach(m => { const copy = structuredClone(gate); m(copy); assert.throws(() => validate(copy)); });
const target = 'docs/management/gates/D137-SECURITY-PROGRESS-20261006-R24.json';
write(target, gate); validate(read(target));
write(control + '/progress-validation.json', {
  verdict: 'PASS_PROGRESS_SCHEMA_REFS_NOT_DAY_ACCEPTANCE', gate: ref(target),
  positiveControls: 1, negativeControls: mutations.length,
  canonical: 305, pending: 20, remoteCalls: 0, fullDay137Acceptance: false,
});
const files = [];
function walk(p) {
  for (const e of fs.readdirSync(path.join(root, p), { withFileTypes: true })) {
    const child = p + '/' + e.name; if (e.isDirectory()) walk(child); else files.push(ref(child));
  }
}
walk(control); walk(local);
for (const r of [...c.refs, ref(target), gate.report, ref('scripts/qa/day137/publish-day137-preparation-r24.mjs')]) if (!files.some(f => f.path === r.path)) files.push(r);
for (const f of files.filter(f => /\.(json|log)$/.test(f.path))) assert(!/eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_secret_[\w-]+|[?&]token=(?!\[REDACTED\])/u.test(fs.readFileSync(path.join(root, f.path), 'utf8')), 'RAW_SECRET_SCAN');
write(control + '/evidence-manifest.json', { schemaVersion: 1, files, fileCount: files.length,
  sourceFingerprint: source.sourceFingerprint, rawSecretMatches: 0, remoteCalls: 0,
  piiScope: 'synthetic local fixtures only; not comprehensive PII certification', fullDay137Acceptance: false });
files.forEach(verify); source.files.forEach(verify);
write(control + '/freeze-validation.json', { verdict: 'PASS_OFFLINE_PREPARATION_STABLE_SECOND_HASH_READ',
  fileCount: files.length, sourceFiles: source.files.length, manifest: ref(control + '/evidence-manifest.json'),
  frozenAt: new Date().toISOString(), remoteCalls: 0, fullDay137Acceptance: false });
console.log(JSON.stringify({ gate: target, canonical: 305, pending: 20, localTests: 38, remoteCalls: 0, decision: 'BLOCKED' }));
