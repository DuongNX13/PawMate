import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const ref = path => { const b = fs.readFileSync(path); return { path, bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex') }; };
const roots = ['d137-completion-20261005-r13', 'd137-authlocal-20261005-r14', 'd137-adoptionlocal-20261005-r15'].map(n => `output-evidence/security/day137/${n}`);
for (const dir of roots) for (const f of read(`${dir}/evidence-manifest.json`).files) assert.deepEqual(ref(f.path), f);
const c = read(`${roots[2]}/canonical-bindings.json`), a = read(`${roots[2]}/acceptance-validation.json`);
assert.equal(c.explicitBaselineBound, 245); assert.equal(a.verdict, 'PASS_ADOPTIONLOCAL_SLICE');
const gate = { schema_version: 1, day: 137, scope: 'Review/dependency remediation + Vet/Auth/Adoption local; full Day incomplete', decision: 'BLOCKED', execution_status: 'IN_PROGRESS', exit_gate_passed: false, source_fingerprint: c.sourceFingerprint, previous_progress_gate: ref('docs/management/gates/D137-SECURITY-PROGRESS-20261005-R14.json'), dependency_gate: ref('docs/management/gates/D136-SECURITY-EXIT-20261001.json'), report: ref('docs/qa/security/day137/DAY137_CONTINUATION_20261005_R15.md'), slices: roots.map(dir => ({ manifest: ref(`${dir}/evidence-manifest.json`), acceptance: ref(`${dir}/acceptance-validation.json`), cleanup: ref(`${dir}/cleanup-provenance-validation.json`), freeze: ref(`${dir}/freeze-validation.json`) })), canonical_bindings: ref(`${roots[2]}/canonical-bindings.json`), remaining_queue: ref(`${roots[2]}/remaining-queue.json`), current_results: { explicit_baseline_slice_bound: 245, baseline_required: 325, other_baseline_bindings_remaining: 80, vet_recipes: 125, auth_local_recipes: 75, adoption_local_recipes: 150, adoption_assertions: a.assertions, full_state_contract_complete: false, full_day_acceptance: false }, quality: ref(`${roots[0]}/quality-validation.json`), blockers: ['80 canonical bindings not yet accepted', 'full applicable state/field/effect/privacy contract not complete', 'provider verification/media proof must be reconciled', 'security signoff and D113-D126 delta incomplete'], next_day_started: false, history_overwritten: false, generated_at: new Date().toISOString() };
function validate(g) {
  assert.equal(g.schema_version, 1); assert.equal(g.day, 137); assert.equal(g.decision, 'BLOCKED'); assert.equal(g.execution_status, 'IN_PROGRESS'); assert.equal(g.exit_gate_passed, false); assert.match(g.source_fingerprint, /^[a-f0-9]{64}$/); assert.equal(g.current_results.explicit_baseline_slice_bound + g.current_results.other_baseline_bindings_remaining, g.current_results.baseline_required); assert.equal(g.current_results.full_day_acceptance, false); assert.equal(g.next_day_started, false);
  const walk = v => { if (!v || typeof v !== 'object') return; if ('sha256' in v) { assert.equal(typeof v.path, 'string'); assert.equal(typeof v.bytes, 'number'); assert.match(v.sha256, /^[a-f0-9]{64}$/); assert.deepEqual(ref(v.path), v); } else Object.values(v).forEach(walk); }; walk(g);
}
validate(gate);
for (const mutate of [g => g.exit_gate_passed = true, g => g.current_results.other_baseline_bindings_remaining = 0, g => g.report.sha256 = '0'.repeat(64), g => g.next_day_started = true]) { const g = structuredClone(gate); mutate(g); assert.throws(() => validate(g)); }
const output = 'docs/management/gates/D137-SECURITY-PROGRESS-20261005-R15.json';
fs.writeFileSync(output, JSON.stringify(gate, null, 2) + '\n', { flag: 'wx' }); validate(read(output));
fs.writeFileSync('docs/qa/security/day137/DAY137_PROGRESS_R15_VALIDATION.json', JSON.stringify({ verdict: 'PASS_PROGRESS_SCHEMA_AND_REF_READBACK', gate: ref(output), positive: 1, negative: 4, fullDay137Acceptance: false }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ canonical: 245, remaining: 80, gate: output, dayPass: false }));
