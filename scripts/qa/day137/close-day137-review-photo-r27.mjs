import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { validatePhotoRun, validatePhotoCleanup } from './day137-review-photo-oracle-r27.mjs';
import { loadEnvelope, validateBudget, closeBudget } from '../../../backend/scripts/day137-review-photo-budget-r27.mjs';
import { artifact, verifyReference } from './day137-provider-budget-r26.mjs';
import { findOwnedProcesses } from './close-day137-provider-partial-r24c.mjs';

export function validatePhotoClosure({ budget, contract, parent, envelopeHash, packet, fixture, journal, producerHash,
  local, processes, provider, readback, terminal, proofExit, now }) {
  validateBudget(budget, contract, envelopeHash, parent);
  assert(now < budget.deadlineMs, 'CLOSURE_DEADLINE');
  assert(!budget.firstFailure, 'FIRST_FAILURE_RETAINED');
  assert.equal(terminal.runId, packet.runId); assert.equal(terminal.producerHash, producerHash);
  assert.equal(terminal.exitCode, 0); assert.equal(proofExit.exit, 0); assert.equal(proofExit.directImport, true);
  assert.equal(budget.cloud, 10); assert.equal(budget.runtime, 9); assert.equal(budget.cleanup, 2);
  const native = validatePhotoRun(packet, fixture, journal, contract.sourceFingerprint, producerHash);
  validatePhotoCleanup(local, processes, provider, packet, readback);
  const start = Date.parse(budget.startedAt);
  for (const c of packet.cases) assert(Date.parse(c.startedAt) >= start && Date.parse(c.endedAt) < budget.deadlineMs, 'LATE_CASE');
  for (const e of journal.cloudJournal) assert(Date.parse(e.startedAt) >= start && Date.parse(e.endedAt) < budget.deadlineMs, 'LATE_JOURNAL');
  return native;
}

export function close(runId, envelopePath) {
  const root = path.resolve(import.meta.dirname, '../../..');
  const approved = loadEnvelope(envelopePath, root), { contract, parent, source, envelopeRef } = approved;
  assert.equal(runId, contract.runId);
  const control = path.relative(root, path.dirname(envelopePath)).replaceAll('\\', '/');
  const record = 'output-evidence/security/day137/' + runId;
  const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
  const ref = p => artifact(root, p);
  const write = (name, value) => fs.writeFileSync(path.join(root, control, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
  const producer = ref('backend/scripts/day137-review-photo-proof-r27.ts');
  const packet = read(record + '/state-results.json'), fixture = read(record + '/fixture.json');
  for (const c of packet.cases) {
    verifyReference(root, c.checkpointRef);
    const copy = { ...c }; delete copy.checkpointRef;
    assert.deepEqual(read(c.checkpointRef.path), copy, 'CHECKPOINT_CONTENT');
  }
  read(record + '/harness-provenance.json').files.forEach(r => verifyReference(root, r));
  assert(!fs.existsSync(path.join(root, record, 'first-failure.json')) && !fs.existsSync(path.join(root, record, 'runner-first-failure.json')), 'FIRST_FAILURE_RETAINED');
  const own = read(record + '/process-ownership.json');
  // Query only owned identities/ports. A reused PID is not evidence of an owned writer.
  for (const port of [own.postgres.port, own.redis.port]) assert(Number.isInteger(port) && port > 0 && port < 65536);
  const shell = 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
  const command = `$ErrorActionPreference='Stop';$all=@(Get-CimInstance Win32_Process);$ports=@(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue|Where-Object{$_.LocalPort -in @(${own.postgres.port},${own.redis.port})}|Select-Object LocalPort,OwningProcess);$prior=@($all|Where-Object{$_.ProcessId -in @(${own.postgres.pid},${own.redis.pid})}|ForEach-Object{[pscustomobject]@{ProcessId=$_.ProcessId;CreationDate=$_.CreationDate.ToUniversalTime().ToString('o');ExecutablePath=$_.ExecutablePath;CommandLine=$_.CommandLine}});$writers=@($all|Where-Object{$_.Name -eq 'node.exe' -and $_.CommandLine -like '*day137-review-photo-proof-r27.ts*'}|Select-Object ProcessId,CommandLine);[pscustomobject]@{capturedAt=[DateTimeOffset]::UtcNow.ToString('o');ports=$ports;prior=$prior;writers=$writers;dataExists=(Test-Path -LiteralPath '${path.join(root, record, 'runtime/postgres-data').replaceAll('\\', '/')}')}|ConvertTo-Json -Depth 6 -Compress`;
  const readback = JSON.parse(execFileSync(shell, ['-NoProfile', '-Command', command], { encoding: 'utf8', timeout: 20000 }));
  readback.ownedLive = findOwnedProcesses(readback.prior, own);
  write('fresh-cleanup-readback.json', readback);
  const input = { budget: read(control + '/request-budget.json'), contract, parent, envelopeHash: envelopeRef.sha256,
    packet, fixture, journal: read(record + '/provider-journal.json'), producerHash: producer.sha256,
    local: read(record + '/fixture-cleanup.json'), processes: read(record + '/cleanup.json'),
    provider: read(record + '/provider-cleanup.json'), terminal: read(record + '/producer-terminal.json'),
    proofExit: read(record + '/proof-exit.json'), readback, now: Date.now() };
  const native = validatePhotoClosure(input);
  const queue = read(contract.queueManifest.path); verifyReference(root, contract.queueManifest);
  assert.equal(queue.sourceFingerprint, source.sourceFingerprint, 'QUEUE_SOURCE_DRIFT');
  const bindings = packet.cases.map(c => {
    const id = 'D137-C060-' + c.actions[0].role + '-baseline', row = queue.rows.find(r => r.id === id);
    assert(row); assert.equal(row.declaredExpectedStatus, c.actions[0].status);
    return { canonicalRequirementId: id, caseId: c.id, runId, role: row.role, method: row.method, path: row.path,
      expectedStatus: row.declaredExpectedStatus, checkpoint: c.checkpointRef, source: row.basis, finalSourceFingerprint: source.sourceFingerprint };
  });
  assert(Date.now() < input.budget.deadlineMs, 'CLOSURE_DEADLINE');
  write('acceptance-validation.json', { ...native, verdict: 'PASS_FIVE_SCOPED_NATIVE_REVIEW_PHOTO_CASES', runId,
    sourceFingerprint: source.sourceFingerprint, producer, packet: ref(record + '/state-results.json'), fullDay137Acceptance: false });
  write('cleanup-provenance-validation.json', { verdict: 'PASS_EXACT_OWNED_CLEANUP_AND_PROVENANCE', sourceFingerprint: source.sourceFingerprint,
    sourceFiles: source.files.length, fixtureRows: 0, redisKeys: 0, remainingOwnedPrefixEntries: 0,
    freshReadback: ref(control + '/fresh-cleanup-readback.json'), fullDay137Acceptance: false });
  write('canonical-bindings.json', { sourceFingerprint: source.sourceFingerprint, newBindings: 5, bindings, fullDay137Acceptance: false });
  closeBudget(envelopePath, 'FIVE_NATIVE_REVIEW_PHOTO_BASELINES');
  const inputs = [record + '/state-results.json', record + '/fixture.json', record + '/provider-journal.json',
    record + '/harness-provenance.json', record + '/fixture-cleanup.json', record + '/cleanup.json',
    record + '/provider-cleanup.json', record + '/producer-terminal.json', record + '/proof-exit.json',
    control + '/fresh-cleanup-readback.json', control + '/acceptance-validation.json',
    control + '/cleanup-provenance-validation.json', control + '/canonical-bindings.json', control + '/request-budget.json'];
  write('closure-receipt.json', { runId, sourceFingerprint: source.sourceFingerprint, closedAt: new Date().toISOString(),
    deadlineMs: input.budget.deadlineMs, files: inputs.map(ref), fullDay137Acceptance: false });
  // The wrapper must finish redirected logs and write its own exit before freeze.
  console.log(JSON.stringify({ verdict: 'SCOPED_CLOSURE_VALIDATED_PENDING_FREEZE', fullDay137Acceptance: false }));
}

export function freezePhotoArtifacts({ root, record, control, runId, sourceFingerprint, refs, now = Date.now() }) {
  const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
  const ref = p => artifact(root, p);
  const write = (name, value) => fs.writeFileSync(path.join(root, control, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
  const receipt = read(control + '/closure-receipt.json');
  assert.equal(receipt.runId, runId); assert.equal(receipt.sourceFingerprint, sourceFingerprint);
  assert.equal(receipt.fullDay137Acceptance, false);
  assert(Array.isArray(receipt.files) && receipt.files.length > 0);
  assert.equal(new Set(receipt.files.map(f => f.path)).size, receipt.files.length);
  receipt.files.forEach(f => verifyReference(root, f));
  const exit = read(record + '/closure-exit.json'), proof = read(record + '/proof-exit.json');
  assert.equal(exit.exit, 0, 'CLOSER_NONZERO'); assert.equal(exit.runnerSucceeded, true, 'RUNNER_FAILED');
  assert.equal(proof.exit, 0, 'PROOF_NONZERO'); assert.equal(proof.directImport, true);
  const budget = read(control + '/request-budget.json');
  assert.equal(budget.runId, runId); assert(budget.closedAt && budget.newRequestsAllowed === false, 'BUDGET_NOT_CLOSED');
  assert.equal(budget.closure, 'FIVE_NATIVE_REVIEW_PHOTO_BASELINES');
  assert(!budget.firstFailure, 'FIRST_FAILURE_RETAINED');
  assert.equal(receipt.deadlineMs, budget.deadlineMs);
  assert(Number.isFinite(Date.parse(exit.at)) && Date.parse(exit.at) >= Date.parse(budget.closedAt), 'EXIT_BEFORE_CLOSE');
  assert(Date.parse(exit.at) <= now && now < budget.deadlineMs, 'FREEZE_DEADLINE');
  for (const file of ['first-failure.json', 'runner-first-failure.json']) assert(!fs.existsSync(path.join(root, record, file)), 'FIRST_FAILURE_RETAINED');
  for (const file of ['evidence-manifest.json', 'freeze-validation.json']) assert(!fs.existsSync(path.join(root, control, file)), 'ALREADY_FROZEN');
  const files = [], add = p => { if (!files.some(f => f.path === p)) files.push(ref(p)); };
  const walk = p => { for (const e of fs.readdirSync(path.join(root, p), { withFileTypes: true })) {
    assert(!e.isSymbolicLink(), 'SYMLINK_EVIDENCE');
    const next = p + '/' + e.name; if (e.isDirectory()) walk(next); else { assert(e.isFile()); add(next); }
  } };
  walk(record); walk(control); refs.forEach(r => { verifyReference(root, r); add(r.path); });
  for (const f of files.filter(f => f.path.startsWith(record + '/'))) {
    if (!/\.(json|log|txt)$/.test(f.path)) continue;
    const text = fs.readFileSync(path.join(root, f.path), 'utf8');
    assert(!/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+|sb_secret_[A-Za-z0-9_-]+/u.test(text), 'SECRET_SCAN');
  }
  files.forEach(r => verifyReference(root, r));
  assert(Date.now() < budget.deadlineMs, 'FREEZE_DEADLINE');
  write('evidence-manifest.json', { runId, sourceFingerprint, fileCount: files.length, files });
  files.forEach(r => verifyReference(root, r));
  write('freeze-validation.json', { verdict: 'PASS_STABLE_SECOND_HASH_READ', frozenAt: new Date().toISOString(),
    manifest: ref(control + '/evidence-manifest.json'), fullDay137Acceptance: false });
  return { verdict: 'PASS_FIVE_SCOPED_NATIVE_REVIEW_PHOTO_CASES', fullDay137Acceptance: false };
}

export function freeze(runId, envelopePath) {
  const root = path.resolve(import.meta.dirname, '../../..');
  const { contract, source, parent, envelopeRef } = loadEnvelope(envelopePath, root);
  assert.equal(runId, contract.runId);
  const control = path.relative(root, path.dirname(envelopePath)).replaceAll('\\', '/');
  const record = 'output-evidence/security/day137/' + runId;
  const budget = JSON.parse(fs.readFileSync(path.join(root, control, 'request-budget.json'), 'utf8'));
  validateBudget({ ...budget, closedAt: undefined, newRequestsAllowed: true }, contract, envelopeRef.sha256, parent);
  const result = freezePhotoArtifacts({ root, record, control, runId, sourceFingerprint: source.sourceFingerprint,
    refs: [...contract.refs, contract.sourceManifest, envelopeRef, artifact(root, 'backend/scripts/day137-review-photo-proof-r27.ts')] });
  console.log(JSON.stringify(result));
  return result;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  if (process.argv[2] === 'freeze') freeze(process.argv[3], process.argv[4]);
  else close(process.argv[2], process.argv[3]);
}
