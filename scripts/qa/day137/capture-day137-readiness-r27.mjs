import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

// Local collection only. No producer, credential loader, API or provider is run.
const root = path.resolve(import.meta.dirname, '../../..');
const rel = 'output-evidence/security/day137/d137-local-readiness-20261007-r27';
const out = path.join(root, rel);
assert(!fs.existsSync(out), 'IMMUTABLE_READINESS_RUN');
fs.mkdirSync(out, { recursive: true });
const sha = b => createHash('sha256').update(b).digest('hex');
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ref = p => { const b = fs.readFileSync(path.join(root, p)); return { path: p, bytes: b.length, sha256: sha(b) }; };
const write = (name, value) => fs.writeFileSync(path.join(out, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const contractPath = 'output-evidence/security/day137/d137-complete20-controls-20261007-r27/preparation-contract.json';
const contract = read(contractPath);
assert(Date.now() < Date.parse(contract.absoluteDeadline), 'PARENT_DEADLINE');
assert.equal(contract.authorityStatus, 'PENDING_CORRECTED_EXACT_SCOPE');
const scripts = [
  'backend/scripts/day137-review-photo-vet-factory-r27.ts',
  'backend/scripts/day137-review-photo-sdk-preflight-r27.test.ts',
  'backend/scripts/day137-review-photo-proof-r27.ts',
  'backend/scripts/day137-review-photo-boundary-r27.ts',
  'backend/scripts/day137-review-photo-boundary-r27.test.ts',
  'scripts/qa/day137/Invoke-Day137ReviewPhoto-r27.ps1',
  'scripts/qa/day137/day137-twenty-bindings-r27.mjs',
  'scripts/qa/day137/day137-review-photo-oracle-r27.mjs',
  'scripts/qa/day137/capture-day137-readiness-r27.mjs',
];
const missing = [
  'backend/scripts/day137-review-photo-budget-r27.mjs',
  'scripts/qa/day137/close-day137-review-photo-r27.mjs',
  'scripts/qa/day137/day137-twenty-bindings-r27.test.mjs',
  'scripts/qa/day137/day137-review-photo-oracle-r27.test.mjs',
].filter(p => !fs.existsSync(path.join(root, p)));
const shell = 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
const loader = new URL('file:///' + path.join(root, 'backend/node_modules/tsx/dist/loader.mjs').replaceAll('\\', '/')).href;
const checks = [];
function run(id, exe, args, cwd = root) {
  assert(Date.now() < Date.parse(contract.absoluteDeadline));
  const startedAt = new Date().toISOString();
  const r = spawnSync(exe, args, { cwd, encoding: 'utf8', timeout: 60000, windowsHide: true, maxBuffer: 4 * 1024 * 1024 });
  for (const channel of ['stdout', 'stderr']) fs.writeFileSync(path.join(out, id + '.' + channel + '.log'), r[channel] ?? '', { flag: 'wx' });
  const item = { id, command: [exe, ...args], cwd: path.relative(root, cwd).replaceAll('\\', '/') || '.', startedAt,
    endedAt: new Date().toISOString(), exitCode: r.status, signal: r.signal, error: r.error?.message,
    verdict: r.status === 0 && !r.error ? 'LOCAL_COMMAND_SUCCEEDED' : 'LOCAL_COMMAND_FAILED',
    stdout: ref(rel + '/' + id + '.stdout.log'), stderr: ref(rel + '/' + id + '.stderr.log'), nativeAcceptance: false };
  checks.push(item); write(id + '.command.json', item); return item;
}
run('boundary-sdk-unit', process.execPath, ['--import', loader, '--test',
  'backend/scripts/day137-review-photo-boundary-r27.test.ts', 'backend/scripts/day137-review-photo-sdk-preflight-r27.test.ts']);
run('twenty-syntax', process.execPath, ['--check', 'scripts/qa/day137/day137-twenty-bindings-r27.mjs']);
run('photo-oracle-syntax', process.execPath, ['--check', 'scripts/qa/day137/day137-review-photo-oracle-r27.mjs']);
const parser = "$e=$null; $t=$null; [void][System.Management.Automation.Language.Parser]::ParseFile('" +
  path.join(root, 'scripts/qa/day137/Invoke-Day137ReviewPhoto-r27.ps1').replaceAll('\\', '/') +
  "',[ref]$t,[ref]$e); if($e.Count){$e | ForEach-Object {$_.Message}; exit 1}; 'PARSE_OK'; exit 0";
run('photo-runner-parse', shell, ['-NoProfile', '-Command', parser]);
run('photo-noemit', process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit', '--pretty', 'false',
  '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--esModuleInterop',
  '--strict', '--skipLibCheck', '--types', 'node', 'scripts/day137-review-photo-proof-r27.ts'], path.join(root, 'backend'));
const sourcePath = 'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json';
const source = read(sourcePath);
assert.equal(source.files.length, 1107);
for (const f of source.files) assert.deepEqual(ref(f.path), f, 'SOURCE_CHANGED:' + f.path);
const gatePath = 'docs/management/gates/D137-SECURITY-PROGRESS-20261006-R26.json';
const gate = read(gatePath);
for (const r of [gate.previous_progress_gate, gate.report, gate.canonical_bindings.reference,
  gate.cleanup_regression.reference, gate.pid_proof.reference, gate.independent_review.reference]) assert.deepEqual(ref(r.path), r, 'HISTORY_DRIFT');
const queuePath = 'output-evidence/security/day137/d137-review-photo-controls-20261005-r23/remaining-queue.json';
const queue = read(queuePath); assert.equal(queue.rows.length, 20);
const twentyText = fs.readFileSync(path.join(root, 'scripts/qa/day137/day137-twenty-bindings-r27.mjs'), 'utf8');
const compatibility = { photoOracleImported: twentyText.includes("from './day137-review-photo-oracle-r23.mjs'") ? 'R23' : 'OTHER',
  photoProducerCaseNamespace: 'D137-R27-photo-', status: 'UNVERIFIED_INCOMPATIBLE_DRAFT' };
write('remaining-twenty.json', { runId: 'd137-local-readiness-20261007-r27', sourceFingerprint: source.sourceFingerprint,
  required: 20, acceptedThisRun: 0, cases: queue.rows.map(row => ({ id: row.id, role: row.role, method: row.method,
    path: row.path, verdict: 'NOT_RUN', canonicalAccepted: false, requirementSource: row.basis })), fullDay137Acceptance: false });
write('review-unavailable.json', { recordedAt: new Date().toISOString(), reportProduced: false, acceptanceVerdictObtained: false,
  reviewers: [{ name: '/root/r27_provider_review', freshContext: true, sameModel: true, status: 'ERRORED_WORKSPACE_OUT_OF_CREDITS' }],
  otherWorkers: ['/root/r27_photo_harness', '/root/r27_twenty_binding_validator'],
  exactToolError: 'Your workspace is out of credits. Ask your workspace owner to refill in order to continue.',
  partialMessage: '55/55 local tests reported by reviewer; no raw review report retained; not counted as completed independent review.',
  materialQuestionPending: 'Whether ownership/authority failures in ordinary phase latch before later dispatch; unresolved, not a confirmed finding.',
  restartedOrReplacedReviewer: false });
write('summary.json', { schemaVersion: 1, recordedAt: new Date().toISOString(), verdict: 'PARTIAL_LOCAL_DRAFT_NOT_ACCEPTANCE',
  contract: ref(contractPath), originalGate: ref(gatePath), sourceManifest: ref(sourcePath), sourceFilesUnchanged: 1107,
  sourceFingerprint: source.sourceFingerprint, scripts: scripts.map(ref), missingModulesOrTests: missing,
  compatibility, checks, cloudCalls: 0, localApiCalls: 0, servicesStarted: 0, productionChanged: false,
  freshAuthorityObtained: false, independentReviewComplete: false, providerRetested: false, photoRetested: false,
  canonicalBindings: { accepted: 305, required: 325, remaining: 20, promoted: 0 }, fullDay137Acceptance: false });
console.log(JSON.stringify({ collectorExit: 0, verdict: 'PARTIAL_LOCAL_DRAFT_NOT_ACCEPTANCE',
  nativeAccepted: 0, cloudCalls: 0, missing: missing.length, checks: checks.map(c => ({ id: c.id, exit: c.exitCode })) }));
