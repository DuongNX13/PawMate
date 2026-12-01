import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const ref = path => { const b = fs.readFileSync(path); return { path, bytes: b.length,
  sha256: crypto.createHash('sha256').update(b).digest('hex') }; };
const previous = 'docs/management/gates/D137-SECURITY-PROGRESS-20261005-R17.json';
const gate = structuredClone(read(previous));
const r18 = 'output-evidence/security/day137/d137-mediabytes-20261005-r18';
const r19 = 'output-evidence/security/day137/d137-provider-reconciliation-20261005-r19';
for (const d of [r18, r19]) read(d + '/evidence-manifest.json').files.forEach(f => assert.deepEqual(ref(f.path), f));
assert.equal(read(r18 + '/acceptance-validation.json').verdict, 'BLOCKED_TEST_HARNESS');
assert.equal(read(r18 + '/envelope-closure.json').status, 'STOPPED_CORRECTION_BUDGET_EXHAUSTED');
assert.equal(read(r19 + '/reconciliation.json').addedCanonicalBindings, 0);
gate.scope = 'Final-source local slices; R18 stopped harness defect and R19 offline provider reconciliation; full Day incomplete';
gate.previous_progress_gate = ref(previous);
gate.report = ref('docs/qa/security/day137/DAY137_CONTINUATION_20261005_R19.md');
gate.bounded_attempts = [{ name: 'R18', acceptance: ref(r18 + '/acceptance-validation.json'),
  cleanup: ref(r18 + '/cleanup-provenance-validation.json'), envelope: ref(r18 + '/envelope-closure.json'),
  manifest: ref(r18 + '/evidence-manifest.json'), freeze: ref(r18 + '/freeze-validation.json'),
  productCasesAccepted: 0, cloudRequests: 0 }];
gate.offline_reconciliation = { manifest: ref(r19 + '/evidence-manifest.json'),
  reconciliation: ref(r19 + '/reconciliation.json'), validation: ref(r19 + '/validation.json'),
  remaining_work: ref(r19 + '/remaining-work.json'), historical_files_verified: 612,
  runtime_dependencies_unchanged: 123, added_canonical_bindings: 0 };
gate.blockers.push('R18 same harness configuration failure after one correction: no retry or reset',
  'quality coverage branches 69.13% below 80%; complexity/LSP unavailable');
gate.generated_at = new Date().toISOString();
function validate(g) {
  assert.equal(g.schema_version, 1); assert.equal(g.day, 137);
  assert.equal(g.decision, 'BLOCKED'); assert.equal(g.execution_status, 'IN_PROGRESS');
  assert.equal(g.exit_gate_passed, false); assert.equal(g.next_day_started, false);
  assert.equal(g.current_results.explicit_baseline_slice_bound, 300);
  assert.equal(g.current_results.other_baseline_bindings_remaining, 25);
  assert.equal(g.current_results.full_day_acceptance, false);
  assert.equal(g.bounded_attempts[0].productCasesAccepted, 0);
  assert.equal(g.offline_reconciliation.added_canonical_bindings, 0);
  const walk = v => {
    if (!v || typeof v !== 'object') return;
    if ('sha256' in v) {
      assert.equal(typeof v.path, 'string'); assert.equal(typeof v.bytes, 'number');
      assert.match(v.sha256, /^[a-f0-9]{64}$/); assert.deepEqual(ref(v.path), v);
    } else Object.values(v).forEach(walk);
  };
  walk(g);
}
validate(gate);
const negatives = [g => g.exit_gate_passed = true, g => g.next_day_started = true,
  g => g.current_results.other_baseline_bindings_remaining = 0,
  g => g.bounded_attempts[0].productCasesAccepted = 50,
  g => g.offline_reconciliation.added_canonical_bindings = 25,
  g => g.report.sha256 = '0'.repeat(64)];
for (const m of negatives) { const g = structuredClone(gate); m(g); assert.throws(() => validate(g)); }
const output = 'docs/management/gates/D137-SECURITY-PROGRESS-20261005-R19.json';
fs.writeFileSync(output, JSON.stringify(gate, null, 2) + '\n', { flag: 'wx' });
validate(read(output));
fs.writeFileSync('docs/qa/security/day137/DAY137_PROGRESS_R19_VALIDATION.json',
  JSON.stringify({ verdict: 'PASS_PROGRESS_SCHEMA_AND_REF_READBACK', gate: ref(output),
    positive: 1, negativesRejected: negatives.length, fullDay137Acceptance: false }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ canonical: 300, remaining: 25, dayPass: false, gate: output }));
