import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

// A stopped preparation handoff, never a native/provider acceptance finalizer.
const root = path.resolve(import.meta.dirname, '../../..');
const control = 'output-evidence/security/day137/d137-local-readiness-20261007-r27';
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ref = p => { const b = fs.readFileSync(path.join(root, p)); return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; };
const verify = r => assert.deepEqual(ref(r.path), r, 'HASH_DRIFT:' + r.path);
const write = (p, v) => fs.writeFileSync(path.join(root, p), JSON.stringify(v, null, 2) + '\n', { flag: 'wx' });
const summary = read(control + '/summary.json');
assert.equal(summary.verdict, 'PARTIAL_LOCAL_DRAFT_NOT_ACCEPTANCE');
assert.deepEqual(summary.canonicalBindings, { accepted: 305, required: 325, remaining: 20, promoted: 0 });
assert.equal(summary.cloudCalls, 0); assert.equal(summary.localApiCalls, 0); assert.equal(summary.servicesStarted, 0);
assert.equal(summary.independentReviewComplete, false); assert.equal(summary.fullDay137Acceptance, false);
[summary.contract, summary.originalGate, summary.sourceManifest, ...summary.scripts].forEach(verify);
const contract = read(summary.contract.path); assert(Date.now() < Date.parse(contract.absoluteDeadline));
const source = read(summary.sourceManifest.path); source.files.forEach(verify); assert.equal(source.files.length, 1107);
const previous = read(summary.originalGate.path);
const queue = read(control + '/remaining-twenty.json');
assert.equal(queue.required, 20); assert.equal(queue.acceptedThisRun, 0);
assert.equal(queue.cases.length, 20); assert.equal(new Set(queue.cases.map(c => c.id)).size, 20);
assert(queue.cases.every(c => c.verdict === 'NOT_RUN' && c.canonicalAccepted === false));
const review = read(control + '/review-unavailable.json'); assert.equal(review.reportProduced, false);
const noemit = summary.checks.find(c => c.id === 'photo-noemit'); assert.equal(noemit.exitCode, 2);
summary.checks.forEach(c => { verify(c.stdout); verify(c.stderr); });
const unit = summary.checks.find(c => c.id === 'boundary-sdk-unit'); assert.equal(unit.exitCode, 0);
assert.match(fs.readFileSync(path.join(root, unit.stdout.path), 'utf8'), /tests 4[\s\S]*pass 4[\s\S]*fail 0[\s\S]*skipped 0/);
const shell = 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
const ps = "$ErrorActionPreference='Stop'; $p=@(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object {$_.LocalPort -in @(55447,55449,56387,56389)} | Select-Object LocalPort,OwningProcess); " +
  "$w=@(Get-CimInstance Win32_Process | Where-Object {$_.ProcessId -notin @($PID," + process.pid + ") -and $_.CommandLine -match '(day137-review-photo-proof-r27\\.ts|Invoke-Day137ReviewPhoto-r27\\.ps1|d137-final-provider-20261007-r27-r26)'} | Select-Object ProcessId,CreationDate); " +
  "[pscustomobject]@{observedAt=[DateTimeOffset]::UtcNow.ToString('o');listeners=$p;matchingR27Writers=$w;servicesStartedByThisRun=0;remoteFixturesCreatedByThisRun=0} | ConvertTo-Json -Depth 5 -Compress";
const live = JSON.parse(execFileSync(shell, ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 30000, windowsHide: true }));
assert.equal(live.matchingR27Writers.length, 0, 'WRITER_ACTIVE');
assert.equal(live.listeners.length, 0, 'TARGET_PORT_OCCUPIED_NO_CLEANUP_CLAIM');
write(control + '/fresh-local-readback.json', { ...live, verdict: 'NO_R27_RUNTIME_STARTED_OR_ACTIVE', nativeCleanupAcceptance: false });
const report = 'docs/qa/security/day137/DAY137_CONTINUATION_20261007_R27.md';
const checkpoint = 'Knowledge log/knowledge_16-53_07-10-2026.md';
const gatePath = 'docs/management/gates/D137-SECURITY-PROGRESS-20261007-R27.json';
const gate = {
  schema_version: 1, day: 137, decision: 'BLOCKED', execution_status: 'IN_PROGRESS',
  run_status: 'STOPPED_PREREQUISITES_NOT_MET', generated_at: new Date().toISOString(),
  scope: 'Exactly20remaining baseline preparation; incomplete draft, no provider retest or native acceptance',
  exit_gate_passed: false, next_day_started: false, previous_progress_gate: summary.originalGate,
  report: ref(report), readiness: ref(control + '/summary.json'), remaining_twenty: ref(control + '/remaining-twenty.json'),
  source_fingerprint: source.sourceFingerprint, source_files_unchanged: 1107, history_overwritten: false,
  cloud_calls: 0, local_api_calls: 0, services_started: 0, model_evaluation_calls: 0, production_changed: false,
  canonical_bindings: summary.canonicalBindings,
  local_tests: { passed: 4, failed: 0, skipped: 0, scope: 'Guard and installed SDK mocked transport only' },
  compile_exit: 2, parser_exit: 0, provider_retested: false, photo_retested: false,
  fresh_authority: { status: 'PENDING_CORRECTED_EXACT_SCOPE', obtained: false, proposed_object_keys: 6,
    max_cloud_calls: 55, max_local_api_calls: 120, max_auth_fixtures: 5, absolute_deadline: contract.absoluteDeadline },
  independent_review: { status: 'UNAVAILABLE_NOT_COMPLETED_WORKSPACE_OUT_OF_CREDITS', reviewer: '/root/r27_provider_review',
    fresh_context: true, same_model: true, report_produced: false, reference: ref(control + '/review-unavailable.json') },
  missing_modules_or_tests: summary.missingModulesOrTests, draft_compatibility: summary.compatibility,
  state_reconciliation: previous.state_reconciliation, quality: previous.quality,
  blockers: [
    'Fresh isolated provider reviewer and two implementation workers errored workspace out of credits; no independent report',
    'Corrected exact6owned-key scope approval unanswered; old closed provider/photo budgets not reusable',
    'Photo R27 draft lacks budget/closer/newtests and noEmit2; twenty draft imports incompatible R23 photo oracle',
    'No new native15provider or5photo acceptance/cleanup/freeze; exactly20 remain NOT_RUN',
    'WholeDay59state/privacy/signoff/complexity35/coverage-policy gates remain open, outside this twenty-only lane',
  ], full_day137_acceptance: false,
};
assert.equal(gate.canonical_bindings.accepted + gate.canonical_bindings.remaining, gate.canonical_bindings.required);
write(gatePath, gate);
const ledgerPath = 'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md';
const ledger = fs.readFileSync(path.join(root, ledgerPath), 'utf8');
const marker = '### D137-R27 — EXACT TWENTY PREPARATION INTERRUPTED / DAY STILL BLOCKED';
assert(ledger.includes(marker));
fs.writeFileSync(path.join(root, control, 'ledger-r27-entry.md'), ledger.slice(ledger.indexOf(marker)), { flag: 'wx' });
const files = [];
for (const name of fs.readdirSync(path.join(root, control))) {
  assert(fs.statSync(path.join(root, control, name)).isFile(), 'UNEXPECTED_DIRECTORY');
  files.push(ref(control + '/' + name));
}
files.push(...summary.scripts, ref('scripts/qa/day137/finalize-day137-readiness-r27.mjs'), ref(report), ref(gatePath), ref(checkpoint), summary.contract);
assert.equal(new Set(files.map(f => f.path)).size, files.length);
for (const f of files) {
  const text = fs.readFileSync(path.join(root, f.path), 'utf8');
  assert(!/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+|sb_secret_[A-Za-z0-9_-]+/.test(text), 'SECRET_PATTERN');
}
write(control + '/handoff-manifest.json', { schemaVersion: 1, files, fileCount: files.length,
  sourceFingerprint: source.sourceFingerprint, fullDay137Acceptance: false, scope: 'Stopped local preparation; not native evidence' });
files.forEach(verify);
write(control + '/handoff-validation.json', { verdict: 'PASS_HANDOFF_INTEGRITY_ONLY', checkedAt: new Date().toISOString(),
  files: files.length, sourceFilesVerified: 1107, secondHashRead: true, twentyIdsUnique: true,
  allTwentyNotRun: true, nativeAcceptance: false, cleanupAcceptance: false, fullDay137Acceptance: false,
  manifest: ref(control + '/handoff-manifest.json'), freshLocalReadback: ref(control + '/fresh-local-readback.json'),
  report: ref(report), gate: ref(gatePath), checkpoint: ref(checkpoint) });
console.log(JSON.stringify({ verdict: 'PASS_HANDOFF_INTEGRITY_ONLY', day137: 'BLOCKED', canonical: 305,
  pending: 20, nativeAccepted: 0, cloudCalls: 0, sourceFilesVerified: 1107, files: files.length }));
