import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../../..');
const controls = 'output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized/';
const out = 'output-evidence/security/day137/d137-progress-20261006-r24c/';
const gatePath = 'docs/management/gates/D137-SECURITY-PROGRESS-20261006-R24C.json';
const previousPath = 'docs/management/gates/D137-SECURITY-PROGRESS-20261006-R24.json';
const reportPath = 'docs/qa/security/day137/DAY137_CONTINUATION_20261006_R24C.md';
const fingerprint = 'a4e523ba131b824ef6ae1a2619e13b677acc847ec6a2e7330273ad813959731a';
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const ref = file => {
  assert(!path.isAbsolute(file) && !file.split(/[\\/]/).includes('..'));
  const bytes = fs.readFileSync(path.join(root, file));
  return { path: file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
};
const verify = r => assert.deepEqual(ref(r.path), r, 'HASH_DRIFT');
const write = (file, value) => fs.writeFileSync(path.join(root, file), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });

export function validateProgress(gate) {
  assert.deepEqual(Object.keys(gate).sort(), ['schema_version', 'day', 'decision', 'execution_status', 'scope',
    'exit_gate_passed', 'next_day_started', 'history_overwritten', 'generated_at', 'source_fingerprint',
    'previous_progress_gate', 'dependency_gate', 'report', 'canonical_bindings', 'remaining_queue',
    'current_results', 'latest_run', 'offline_corrections', 'independent_review', 'quality', 'blockers'].sort());
  assert.equal(gate.schema_version, 1);
  assert.equal(gate.day, 137);
  assert.equal(gate.decision, 'BLOCKED');
  assert.equal(gate.execution_status, 'IN_PROGRESS');
  assert.equal(gate.exit_gate_passed, false);
  assert.equal(gate.next_day_started, false);
  assert.equal(gate.history_overwritten, false);
  assert.equal(gate.source_fingerprint, fingerprint);
  assert(Number.isFinite(Date.parse(gate.generated_at)));
  assert.equal(typeof gate.scope, 'string');
  assert.deepEqual([gate.current_results.explicit_baseline_slice_bound, gate.current_results.baseline_required,
    gate.current_results.other_baseline_bindings_remaining], [305, 325, 20]);
  assert.equal(gate.current_results.full_state_contract_complete, false);
  assert.equal(gate.current_results.full_day_acceptance, false);
  assert.deepEqual(gate.latest_run.case_counts, { passed: 6, failed: 1, not_run: 8, required: 15 });
  assert.equal(gate.latest_run.authority_status, 'APPROVED_EXACT_SCOPE');
  assert.equal(gate.latest_run.status, 'STOPPED_TEST_DEFECT');
  assert.equal(gate.latest_run.acceptance_verdict, 'FAIL_INCOMPLETE_NATIVE_PROVIDER_PACKET');
  assert.equal(gate.latest_run.canonical_bindings_added, 0);
  assert.equal(gate.latest_run.cloud_calls, 34);
  assert.equal(gate.latest_run.local_api_calls, 16);
  assert.equal(gate.latest_run.new_requests_allowed, false);
  assert.equal(gate.offline_corrections.provider_retested, false);
  assert.deepEqual(gate.offline_corrections.tests, { passed: 65, failed: 0, skipped: 0 });
  assert.equal(gate.quality.complexity.verdict, 'FAIL');
  assert.equal(gate.quality.complexity.violations, 35);
  assert.equal(gate.quality.all_mandatory_quality_gates_passed, false);
  assert(Array.isArray(gate.blockers) && gate.blockers.length === 4 && gate.blockers.every(b => typeof b === 'string'));
  return true;
}

export function publish() {
  fs.mkdirSync(path.join(root, out), { recursive: false });
  const previous = read(previousPath), frozen = read(controls + 'partial-freeze-validation.json');
  const manifest = read(controls + 'partial-evidence-manifest.json');
  verify(frozen.manifest); manifest.files.forEach(verify);
  const source = read('output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json');
  source.files.forEach(verify); assert.equal(source.sourceFingerprint, fingerprint);
  verify(previous.dependency_gate); verify(previous.canonical_bindings); verify(previous.remaining_queue);
  const closed = read(controls + 'request-budget.json');
  assert.equal(closed.closure, 'STOPPED_TEST_DEFECT_SQL_TIMESTAMP');
  assert.equal(closed.newRequestsAllowed, false);
  assert(Date.parse(closed.closedAt) < closed.deadlineMs);
  assert(Date.parse(frozen.frozenAt) < closed.deadlineMs);
  assert(Date.now() < closed.deadlineMs, 'PUBLICATION_WITHIN_ORIGINAL_ENVELOPE');
  const local = read('output-evidence/security/day137/d137-local-corrections-20261006-r24c-final/validation.json');
  local.prepared.forEach(verify);
  local.commands.forEach(c => { verify(c.stdout); verify(c.stderr); assert.equal(c.exitCode, 0); });
  const complexity = read('output-evidence/security/day137/d137-quality-measurement-20261006-r24c/measurement.json');
  assert.equal(complexity.measurementStatus, 'VALID'); assert.equal(complexity.complexityGate, 'FAIL');
  assert.equal(complexity.complexityViolationCount, 35); assert.equal(complexity.validation.sourceUnchanged, true);
  const review = 'output-evidence/security/day137/d137-partial-closure-review-20261006-r24c/review-followup.md';
  const reviewText = fs.readFileSync(path.join(root, review), 'utf8').toLowerCase();
  for (const file of ['scripts/qa/day137/close-day137-provider-partial-r24c.mjs', 'scripts/qa/day137/close-day137-provider-partial-r24c.test.mjs']) {
    assert(reviewText.includes(ref(file).sha256), 'FOCUSED_REVIEW_SOURCE_DRIFT');
  }
  const report = fs.readFileSync(path.join(root, reportPath), 'utf8');
  const links = [...report.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g)].map(m => m[1]);
  assert(links.length > 10 && links.every(file => fs.existsSync(file)), 'LOCAL_ARTIFACT_LINK_MISSING');
  const gate = {
    schema_version: 1, day: 137, decision: 'BLOCKED', execution_status: 'IN_PROGRESS',
    scope: 'R24 authorized provider run stopped with native partial evidence; R24C local corrections and cleanup closure only',
    exit_gate_passed: false, next_day_started: false, history_overwritten: false, generated_at: new Date().toISOString(),
    source_fingerprint: fingerprint, previous_progress_gate: ref(previousPath), dependency_gate: previous.dependency_gate,
    report: ref(reportPath), canonical_bindings: previous.canonical_bindings, remaining_queue: previous.remaining_queue,
    current_results: { ...previous.current_results },
    latest_run: {
      run_id: 'd137-final-provider-20261006-r24', authority_status: 'APPROVED_EXACT_SCOPE',
      authority: ref(controls + 'authority-approval.json'), status: 'STOPPED_TEST_DEFECT',
      case_counts: { passed: 6, failed: 1, not_run: 8, required: 15 }, canonical_bindings_added: 0,
      cloud_calls: 34, ordinary_cloud_calls: 24, cleanup_cloud_calls: 10, local_api_calls: 16,
      started_at: closed.startedAt, deadline_ms: closed.deadlineMs, closed_at: closed.closedAt, clock_reset: false,
      new_requests_allowed: false, acceptance_verdict: 'FAIL_INCOMPLETE_NATIVE_PROVIDER_PACKET',
      disposition: ref(controls + 'partial-disposition.json'), acceptance: ref(controls + 'partial-acceptance-validation.json'),
      cleanup: ref(controls + 'partial-cleanup-validation.json'), fresh_cleanup: ref(controls + 'fresh-partial-cleanup-readback.json'),
      freeze: ref(controls + 'partial-freeze-validation.json'), artifact_count: manifest.fileCount,
    },
    offline_corrections: {
      tests: local.tests, validation: ref('output-evidence/security/day137/d137-local-corrections-20261006-r24c-final/validation.json'),
      timestamp_red_green: ref('output-evidence/security/day137/d137-final-provider-timestamp-20261006-r24c/validation.json'),
      provider_retested: false, production_changed: false,
      new_producer_oracle_status: 'LOCAL_VALIDATED_NOT_WIRED_TO_FRESH_PROVIDER_CONTRACT',
    },
    independent_review: {
      reviewer: '/root/r24_partial_closure_review', initial_context: 'fork_turns=none, same model',
      initial: ref('output-evidence/security/day137/d137-partial-closure-review-20261006-r24c/review.md'),
      followup: ref(review), findings: 'F1/F2 resolved within scoped followup artifact',
      final_worker_handoff: 'AUTH_401_FAILED; final independent stability step pending; current hashes reverified by coordinator',
      scope: 'partial cleanup validator and UTC decoder only; not full Day or new provider integration signoff',
    },
    quality: {
      historical_validation: previous.quality,
      historical_coverage: previous.quality_interpretation.metrics,
      coverage_policy: 'generic>=80; branch69.13%; final coverage-policy disposition remains open',
      complexity: { verdict: 'FAIL', command_exit: 1, files: 69, violations: 35, affected_files: 15, max: 62,
        evidence: ref('output-evidence/security/day137/d137-quality-measurement-20261006-r24c/measurement.json') },
      all_mandatory_quality_gates_passed: false, ci_run: false,
    },
    blockers: [
      '15provider baseline packet incomplete:6PASS/1TEST_DEFECT/8NOT_RUN; new UTC producer/oracle needs contract/wiring/review and fresh bounded provider execution',
      'Photo5 R23 staged after late closure, not promoted; needs compliant fresh execution/closure without reopening historical budget',
      'Full59state/field/effect/privacy, current private public-path bypass, early-security signoff/delta checklist and full acceptance review incomplete',
      'Production complexity gate FAIL35functions/15files; scoped production deviation and mandatory quality/coverage-policy disposition required',
    ],
  };
  validateProgress(gate);
  const mutations = [g => g.decision = 'PASS', g => g.current_results.explicit_baseline_slice_bound = 311,
    g => g.latest_run.acceptance_verdict = 'PASS', g => g.latest_run.new_requests_allowed = true,
    g => g.next_day_started = true, g => g.quality.complexity.verdict = 'PASS',
    g => g.offline_corrections.provider_retested = true, g => g.latest_run.case_counts.not_run = 0];
  for (const mutation of mutations) { const copy = structuredClone(gate); mutation(copy); assert.throws(() => validateProgress(copy)); }
  write(gatePath, gate);
  validateProgress(read(gatePath));
  write(out + 'publication-validation.json', { verdict: 'PASS_PROGRESS_DISPOSITION_VALIDATION_ONLY',
    generatedAt: new Date().toISOString(), positiveControls: 1, negativeControls: mutations.length,
    gate: ref(gatePath), report: ref(reportPath), localLinksVerified: links.length,
    sourceFiles: source.files.length, sourceFingerprint: fingerprint, frozenRunArtifacts: manifest.fileCount,
    acceptanceVerdict: 'BLOCKED', canonicalAccepted: 305, newBindings: 0, fullDay137Acceptance: false });
  console.log(JSON.stringify({ gate: gatePath, sourceFiles: source.files.length, originalRunFrozen: manifest.fileCount,
    decision: 'BLOCKED', canonical: 305, positive: 1, negative: mutations.length, fullDay137Acceptance: false }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) publish();
