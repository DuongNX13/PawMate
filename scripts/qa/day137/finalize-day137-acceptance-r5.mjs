import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { sha256 } from './validate-day137-pack.mjs';
import { revalidateAcceptance } from './aggregate-day137-acceptance-r5.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const folder = 'output-evidence/security/day137/d137-acceptance-local-20261002-r1/';
const out = path.join(root, folder);
const contractPath = 'scripts/qa/day137/day137-acceptance-handoff-contract-r5.json';
const read = p => JSON.parse(fs.readFileSync(path.resolve(root, p), 'utf8'));
const reference = p => { const b = fs.readFileSync(path.resolve(root, p)); return { path: p, bytes: b.length, sha256: sha256(b) }; };
const write = (p, v) => fs.writeFileSync(path.resolve(root, p), JSON.stringify(v, null, 2) + '\n', { flag: 'wx' });
assert(!fs.existsSync(path.join(out, 'evidence-manifest.json')), 'ALREADY_FROZEN_NO_RETRY');
const contract = read(contractPath), priorPath = contract.requiredPriorGate, prior = read(priorPath);
const actual = revalidateAcceptance(root); // No product/API execution; immutable files only.
assert.deepEqual(actual.summary, read(folder + 'summary.json'));
const final = read(folder + 'identity-correction-validation.json');
const correctionPath = 'output-evidence/security/day137/d137-independent-acceptance-20261002-r1/focused-r5-correction.md';
const reviewerText = fs.readFileSync(path.join(root, correctionPath), 'utf8');
assert(reviewerText.includes('F3-R5-01: RESOLVED') && reviewerText.includes('NO MATERIAL FINDINGS'));
assert(reviewerText.includes(final.sourceSha256) && reviewerText.includes(final.testsSha256));
assert.equal(reference('scripts/qa/day137/validate-day137-completion-r5.mjs').sha256, final.sourceSha256);
assert.equal(reference('scripts/qa/day137/validate-day137-completion-r5.test.mjs').sha256, final.testsSha256);

const ps = "$items=@(Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^node' -and $_.CommandLine -match 'run-day137-(completion-r5|identity-correction-r5|local-regression-final-r5|acceptance-local-r5)\\.mjs' } | Select-Object ProcessId,Name,CreationDate); ConvertTo-Json -InputObject $items -Compress";
const writers = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 30000 }).trim());
assert(Array.isArray(writers) && writers.length === 0, 'OWNED_WRITER_STILL_ACTIVE');
const review = { reviewer: '/root/day137_acceptance_review', freshContext: true, inheritedImplementationHistory: false,
  modelIndependenceClaim: false, verdict: 'FULL_DAY_CHANGES_REQUESTED_CORRECTIONS_ACCEPTED_ONLY',
  initial: reference('output-evidence/security/day137/d137-independent-acceptance-20261002-r1/report.md'),
  focused: reference('output-evidence/security/day137/d137-independent-acceptance-20261002-r1/focused-r5.md'),
  correction: reference(correctionPath), findings: [{ id: 'F1', disposition: 'ACCEPTED_OPEN' },
    { id: 'F2', disposition: 'ACCEPTED_OPEN' }, { id: 'F3', disposition: 'RESOLVED_ORIGINAL_COUNTEREXAMPLE_ONLY' },
    { id: 'F3-R5-01', disposition: 'RESOLVED_CONCRETE_IDENTITY_SCOPE_ONLY' }] };
write(folder + 'review-disposition.json', review);
write(folder + 'acceptance-validation.json', { verdict: 'PARTIAL', exitGatePassed: false,
  aggregate: 'PASS_SCOPED_REVALIDATION', baselineStatusCompatible: 325, baselineCompleteExplicitFieldBinding: 0,
  revoked: { required: 184, accepted: 184 }, flagOff: { required: 40, accepted: 40, newExecutions: 0 },
  resourceStateContractComplete: false, fullSemanticFieldAcceptance: false, independentReview: reference(folder + 'review-disposition.json'),
  remaining: ['CONCRETE_APPLICABILITY_FIELD_EFFECT_CONTRACT', 'INDEPENDENT_HEALTH_REMINDER_PERSISTED_ROW_PROJECTIONS', 'FULL_PROOF_AND_DELTA_SIGNOFF'],
  positiveDiskBackedCompletePack: 'NOT_CREATED_OR_EXECUTED', notNewProductRuntime: true });
write(folder + 'local-boundary-validation.json', { verdict: 'PASS_LOCAL_BOUNDARY', runtimeCalls: 0, cloudCalls: 0,
  remoteFixtureWrites: 0, productionMutations: 0, oldProviderEnvelope: 'CLOSED_FROZEN_DO_NOT_REUSE',
  laneProcessesAtPreFreeze: writers, stoppedOwnedWriters: true, newDependencies: 0, toolchainChanges: 0,
  cleanupBasis: 'PRIOR_REMOTE_CLEANUP_REVALIDATED_NO_NEW_LIVE_READBACK', sourceFingerprint: prior.source_fingerprint });

const sources = ['day137-acceptance-local-contract-r1.json','day137-acceptance-handoff-contract-r5.json',
  'inventory-day137-fields.mjs','inventory-day137-fields.test.mjs','aggregate-day137-acceptance-r5.mjs','aggregate-day137-acceptance-r5.test.mjs',
  'run-day137-acceptance-local-r5.mjs','run-day137-completion-r5.mjs','run-day137-local-regression-final-r5.mjs',
  'run-day137-identity-correction-r5.mjs','validate-day137-completion-r5.mjs','validate-day137-completion-r5.test.mjs',
  'finalize-day137-acceptance-r5.mjs','validate-day137-handoff-r5.mjs'];
const reportPath = 'docs/qa/security/day137/DAY137_CONTINUATION_20261002_R5.md';
const names = fs.readdirSync(out).filter(n => fs.statSync(path.join(out, n)).isFile()).map(n => folder + n);
const files = [...names, ...sources.map(n => 'scripts/qa/day137/' + n), reportPath, contract.sharedCheckpointPath,
  review.initial.path, review.focused.path, review.correction.path].sort();
assert.equal(new Set(files).size, files.length);
const secretPatterns = [new RegExp('sb_' + 'secret_[A-Za-z0-9_-]{10,}'), /\bsk_live_[A-Za-z0-9]{10,}/,
  /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{12,}/, /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/];
assert(secretPatterns.some(re => re.test('sb_' + 'secret_' + 'x'.repeat(20))), 'SECRET_SCAN_POSITIVE_CONTROL');
for (const p of files) assert(!secretPatterns.some(re => re.test(fs.readFileSync(path.resolve(root, p), 'utf8'))), 'SECRET_PATTERN:'+p);
const manifest = { schemaVersion: 1, kind: 'DAY137_LOCAL_ACCEPTANCE_FREEZE_NOT_FULL_ACCEPTANCE', sourceFingerprint: prior.source_fingerprint,
  createdAt: new Date().toISOString(), fileCount: files.length, files: files.map(reference), priorGate: reference(priorPath),
  priorFrozenManifest: prior.manifest, runtimeCalls: 0, cloudCalls: 0, activePriorRunWriters: 0,
  secretScan: { positiveControl: true, scannedFiles: files.length, detectedSecrets: 0, noUpload: true },
  excludes: ['self', 'integrity-validation.json', 'new progress gate', 'final handoff validation receipt', 'mutable append-only ledger'] };
write(folder + 'evidence-manifest.json', manifest);
for (const r of manifest.files) assert.deepEqual(reference(r.path), r, 'POST_FREEZE_DRIFT:'+r.path);
write(folder + 'integrity-validation.json', { verdict: 'PASS_STABLE_HASHES', files: files.length,
  manifest: reference(folder + 'evidence-manifest.json'), secondReadVerified: true, ownedWritersStopped: true,
  historicalFilesVerified: 679, protectedFilesVerified: 1105, secretScan: manifest.secretScan, verifiedAt: new Date().toISOString() });
const gate = { schema_version: 1, day: 137, scope: 'D137-T01..T05/V01..V04 full acceptance remains incomplete; R5 local evidence/harness repairs',
  decision: 'PARTIAL', execution_status: 'IN_PROGRESS', exit_gate_passed: false, source_fingerprint: prior.source_fingerprint,
  dependency_gate: prior.dependency_gate, previous_progress_gate: reference(priorPath), report: reference(reportPath),
  manifest: reference(folder + 'evidence-manifest.json'), acceptance_validation: reference(folder + 'acceptance-validation.json'),
  cleanup_validation: reference(folder + 'cleanup-provenance-validation.json'), integrity_validation: reference(folder + 'integrity-validation.json'),
  independent_review: reference(folder + 'review-disposition.json'),
  current_results: { assertion_executions: 688, independent_field_assertions: 179, baseline_status_compatible: 325,
    baseline_required: 325, complete_explicit_baseline_field_bindings: 0, revoked_bound: 184, revoked_required: 184,
    flag_off_bound: 40, flag_off_required: 40, flag_bindings_are_new_execution: false,
    resource_state_contract_complete: false, state_families: 8, named_states: 59,
    local_tests_pass: 183, local_tests_skip: 0, new_pure_harness_coverage: final.coverage,
    coverage_scope: ['aggregate-day137-acceptance-r5.mjs','inventory-day137-fields.mjs','validate-day137-completion-r5.mjs'],
    historical_backend_branch_pct: 68.25, branch_80_hard_gate_authority: 'NOT_ESTABLISHED_KEEP_METRIC_NOT_A_FALSE_PASS',
    provider_scope: 'PASS_PROVIDER_SUBSET_PRIOR_FROZEN', auth_whole_run: 'FAIL_TEST_DEFECT_RETAINED',
    aggregation: 'PASS_NEW_VERSION_WITH_RED_GREEN', field_validator: 'PASS_SCOPED_CORRECTION_REVIEW_NOT_FULL_PACK' },
  blockers: [{ id: 'D137-B02', status: 'OPEN', classification: 'FULL_APPLICABLE_STATE_FIELD_EFFECT_AND_PERSISTED_ORACLES' },
    { id: 'D137-B05', status: 'CLOSED_NEW_VERSION_ONLY', classification: 'AGGREGATE_INVENTORY_RED_GREEN_OLD_FAILURES_IMMUTABLE' },
    { id: 'F3', status: 'RESOLVED_SCOPED', classification: 'INDEPENDENT_EXPECTATION_ANCHOR' },
    { id: 'F3-R5-01', status: 'RESOLVED_SCOPED', classification: 'EXACT_CONCRETE_PROJECTION_IDENTITY_REVIEWED' }],
  next_day: { D113: 'NOT_STARTED_ENTRY_NOT_SATISFIED', D138: 'NOT_STARTED_ENTRY_NOT_SATISFIED' },
  scope_budget: { status: 'COMPLETE_LOCAL_ONLY', runtimeCalls: 0, cloudCalls: 0, remoteFixtureWrites: 0,
    maxCorrectionsPerFailureClass: 1, previousProviderEnvelope: 'CLOSED_FROZEN_DO_NOT_REUSE' },
  protected_changes: { production: false, policyBucket: false, oldGates: false, protectedFiles: 1105, historicalFrozenFiles: 679 },
  knowledge_checkpoint: reference(contract.sharedCheckpointPath) };
write(contract.gatePath, gate);
console.log(JSON.stringify({ verdict: 'FROZEN_LOCAL_ACCEPTANCE_PARTIAL', fileCount: manifest.fileCount,
  gate: contract.gatePath, runtimeCalls: 0, cloudCalls: 0 }));
