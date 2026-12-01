import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { REQUIRED } from './day137-final-provider-oracle-r24.mjs';

const RUN = 'd137-final-provider-20261006-r24';
const CONTROL = 'output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized';
const EVIDENCE = 'output-evidence/security/day137/' + RUN;
const SOURCE = 'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json';
const FINGERPRINT = 'a4e523ba131b824ef6ae1a2619e13b677acc847ec6a2e7330273ad813959731a';
const FAILURE_ID = 'D137-C053-owner_adopter-baseline';
const SHELL = 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';

export function validateStoppedPacket(packet, budget, runner, now) {
  assert.equal(packet.runId, RUN);
  assert.equal(packet.sourceFingerprint, FINGERPRINT);
  assert.deepEqual(packet.requiredCaseIds, REQUIRED);
  assert.equal(packet.cases.length, 7);
  assert.deepEqual(packet.cases.map(c => c.id), REQUIRED.slice(0, 7));
  assert(packet.cases.every(c => c.runId === RUN && c.sourceFingerprint === FINGERPRINT));
  assert(packet.cases.slice(0, 6).every(c => c.verdict === 'PASS'));
  const failure = packet.cases[6];
  assert.equal(failure.id, FAILURE_ID);
  assert.equal(failure.verdict, 'FAIL', 'FIRST_FAILURE_MUST_NOT_BE_PROMOTED');
  assert.equal(failure.actions[0].status, 201);
  assert.equal(runner.apiExit, 1);
  assert.equal(budget.envelopeId, 'd137-final-provider-r24');
  assert.equal(budget.startedAt, '2026-10-06T09:11:18.417Z');
  assert.equal(budget.deadlineMs, Date.parse(budget.startedAt) + 3600000);
  assert(now < budget.deadlineMs, 'PARTIAL_CLOSURE_DEADLINE');
  assert(!budget.closedAt, 'ALREADY_CLOSED');
  assert.deepEqual([budget.total, budget.runtime, budget.cloud, budget.cleanup], [50, 16, 34, 10]);
  return REQUIRED.map(id => {
    const item = packet.cases.find(c => c.id === id);
    return { id, rawVerdict: item?.verdict ?? 'NOT_RUN',
      disposition: id === FAILURE_ID ? 'TEST_DEFECT_SQL_TIMESTAMP' : (item?.verdict ?? 'NOT_RUN'),
      canonicalPromoted: false, checkpoint: item?.checkpointRef ?? null };
  });
}

export function validateOwnedCleanup(owned, cleanup, journal, fixture, local, fresh, packet) {
  assert.equal(owned.runId, RUN);
  assert.equal(cleanup.runId, RUN);
  assert.equal(owned.authIds.length, 5);
  assert.equal(new Set(owned.authIds).size, 5);
  const providerCases = packet.cases.filter(c => c.canonicalRequirementId.startsWith('D137-C011-'));
  assert.equal(providerCases.length, 5);
  const providerIds = providerCases.map(c => {
    assert(c.native.provider.email.startsWith(RUN + '-verify-') && c.native.provider.email.endsWith('@pawmate.test'));
    return c.native.provider.userId;
  });
  assert.equal(new Set(providerIds).size, 5);
  assert.deepEqual([...owned.authIds].sort(), [...providerIds].sort(), 'CHECKPOINT_OWNERSHIP_BINDING');
  assert.deepEqual([...cleanup.auth.map(a => a.id)].sort(), [...owned.authIds].sort());
  assert(cleanup.auth.every(a => a.remaining === 0));
  assert.equal(cleanup.verdict, 'PASS_EXACT_OWNED_CLEANUP');
  assert.equal(cleanup.cloudCalls, 34);
  assert.deepEqual(owned.objectPaths, []);
  assert.deepEqual(cleanup.objects, []);
  assert.equal(journal.length, 34);
  assert.deepEqual(journal.map(j => j.ordinal), Array.from({ length: 34 }, (_, i) => i + 1));
  assert(journal.slice(0, 24).every(j => !j.cleanup));
  assert(journal.slice(24).every(j => j.cleanup));
  for (const id of owned.authIds) {
    const ordinaryReadbacks = journal.filter(j => !j.cleanup && j.operation === 'auth_owned_readback'
      && j.path === '/auth/v1/admin/users/' + id);
    assert.equal(ordinaryReadbacks.length, 1, 'ORIGINAL_PROVIDER_READBACK_BINDING');
    assert.equal(ordinaryReadbacks[0].status, 200);
    const calls = journal.filter(j => j.cleanup && j.path === '/auth/v1/admin/users/' + id);
    assert.deepEqual(calls.map(j => [j.operation, j.method, j.status]), [
      ['auth_owned_delete', 'DELETE', 200], ['auth_owned_readback', 'GET', 404],
    ]);
  }
  assert(journal.every(j => j.runId === RUN && j.headersRedacted && !j.error));
  assert(journal.every(j => Date.parse(j.endedAt) >= Date.parse(j.startedAt)));
  assert(!journal.some(j => /owned_(original|derivative)_upload/.test(j.operation)));
  assert.equal(fixture.verdict, 'PASS');
  assert.deepEqual([fixture.remainingRows, fixture.redisRemaining], [0, 0]);
  assert.equal(Object.keys(fixture.sqlAfter).length, 28);
  assert(Object.values(fixture.sqlAfter).every(t => t.count === 0));
  assert.equal(Object.keys(local).length, 6);
  assert(Object.values(local).every(v => v === true));
  assert.deepEqual(fresh.ports, []);
  assert.equal(fresh.dataExists, false);
  assert.deepEqual(fresh.ownedProcesses, []);
  assert.deepEqual(fresh.activeWriters, []);
  return { verdict: 'PASS_EXACT_OWNED_CLEANUP_ONLY', authRemaining: 0, objectsCreated: 0,
    fixtureRows: 0, redisKeys: 0, fullDay137Acceptance: false };
}

export function validateNoPromotion(disposition) {
  assert.equal(disposition.decision, 'BLOCKED');
  assert.equal(disposition.runStatus, 'STOPPED_TEST_DEFECT');
  assert.equal(disposition.canonicalAccepted, 305);
  assert.equal(disposition.canonicalBindingsAdded, 0);
  assert.equal(disposition.fullDay137Acceptance, false);
  assert.equal(disposition.newRequestsAllowed, false);
  assert.equal(disposition.nextDayStarted, false);
  assert.deepEqual(disposition.counts, { passed: 6, failed: 1, notRun: 8, required: 15 });
  return true;
}

function artifact(root, relative) {
  assert(!path.isAbsolute(relative) && !relative.split(/[\\/]/).includes('..'));
  const bytes = fs.readFileSync(path.join(root, relative));
  return { path: relative, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
}

function verify(root, reference) {
  assert.deepEqual(artifact(root, reference.path), reference, 'ARTIFACT_HASH_DRIFT');
}

function read(root, relative) {
  return JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
}

function write(root, name, value) {
  fs.writeFileSync(path.join(root, CONTROL, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
}

const normalizeWindowsPath = value => path.win32.normalize(value).replaceAll('\\', '/').toLowerCase();

export function findOwnedProcesses(processes, ownership) {
  return processes.filter(process => {
    const redis = process.ProcessId === ownership.redis.pid;
    const postgres = process.ProcessId === ownership.postgres.pid;
    if (!redis && !postgres) return false;
    const expectedStart = redis ? ownership.redis.startTime : ownership.postgres.creationDate;
    const actualTime = Date.parse(process.CreationDate), expectedTime = Date.parse(expectedStart);
    assert(Number.isFinite(actualTime) && Number.isFinite(expectedTime), 'PROCESS_START_TIME_UNVERIFIED');
    if (actualTime !== expectedTime) return false; // Explicitly observed PID reuse.
    if (redis) {
      assert.equal(normalizeWindowsPath(process.ExecutablePath), normalizeWindowsPath(ownership.redis.executable), 'REDIS_EXECUTABLE_IDENTITY');
      assert(process.CommandLine.includes(String(ownership.redis.port)), 'REDIS_COMMAND_IDENTITY');
    } else {
      assert(normalizeWindowsPath(process.CommandLine).includes(normalizeWindowsPath(ownership.postgres.data)), 'POSTGRES_COMMAND_IDENTITY');
    }
    return true;
  });
}

function captureLocalReadback(root, ownership) {
  const data = path.join(root, EVIDENCE, 'runtime/postgres-data').replaceAll('\\', '/');
  const script = `$ErrorActionPreference='Stop'; $ports=@(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -in @(55449,56389) } | Select-Object LocalPort,OwningProcess); $all=@(Get-CimInstance Win32_Process); $processes=@($all | Where-Object { $_.ProcessId -in @(${ownership.postgres.pid},${ownership.redis.pid}) } | ForEach-Object { [pscustomobject]@{ProcessId=$_.ProcessId;CreationDate=$_.CreationDate.ToUniversalTime().ToString('o');ExecutablePath=$_.ExecutablePath;CommandLine=$_.CommandLine} }); $writers=@($all | Where-Object { $_.ProcessId -ne $PID -and (($_.Name -eq 'node.exe' -and $_.CommandLine -like '*day137-final-provider-proof-r24.ts*') -or ($_.Name -eq 'pwsh.exe' -and $_.CommandLine -like '*Invoke-Day137FinalProvider-r24*.ps1*' -and $_.CommandLine -like '*${RUN}*')) } | Select-Object ProcessId,CreationDate,ExecutablePath,CommandLine); [pscustomobject]@{capturedAt=(Get-Date).ToUniversalTime().ToString('o');ports=$ports;priorPidReadback=$processes;activeWriters=$writers;dataExists=(Test-Path -LiteralPath '${data}')} | ConvertTo-Json -Depth 5 -Compress`;
  const result = JSON.parse(execFileSync(SHELL, ['-NoProfile', '-Command', script], { encoding: 'utf8', timeout: 20000 }));
  return { ...result, ownedProcesses: findOwnedProcesses(result.priorPidReadback, ownership) };
}

function collectArtifacts(root, folders, references) {
  const found = new Map();
  const visit = folder => {
    for (const entry of fs.readdirSync(path.join(root, folder), { withFileTypes: true })) {
      const file = folder + '/' + entry.name;
      if (entry.isDirectory()) visit(file);
      else found.set(file, artifact(root, file));
    }
  };
  folders.forEach(visit);
  references.forEach(r => found.set(r.path, artifact(root, r.path)));
  return [...found.values()].sort((a, b) => a.path.localeCompare(b.path));
}

function scanRuntime(root, files) {
  for (const file of files.filter(f => /\.(json|log)$/.test(f.path))) {
    const text = fs.readFileSync(path.join(root, file.path), 'utf8');
    assert(!/eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_secret_[\w-]+|[?&]token=(?!\[REDACTED\])/u.test(text), 'RAW_SECRET_SCAN');
  }
}

export function closePartial() {
  const root = path.resolve(import.meta.dirname, '../../..');
  assert(!fs.existsSync(path.join(root, CONTROL, 'partial-disposition.json')));
  assert(!fs.existsSync(path.join(root, CONTROL, 'canonical-bindings.json')));
  const source = read(root, SOURCE);
  assert.equal(source.sourceFingerprint, FINGERPRINT);
  source.files.forEach(r => verify(root, r));
  const contract = read(root, CONTROL + '/contract.json');
  contract.refs.forEach(r => verify(root, r));
  const packet = read(root, EVIDENCE + '/state-results.json');
  const budget = read(root, CONTROL + '/request-budget.json');
  const runner = read(root, EVIDENCE + '/runner-result.json');
  const matrix = validateStoppedPacket(packet, budget, runner, Date.now());
  for (const item of packet.cases) {
    verify(root, item.checkpointRef);
    const copy = { ...item }; delete copy.checkpointRef;
    assert.deepEqual(read(root, item.checkpointRef.path), copy);
  }
  const firstFailure = artifact(root, EVIDENCE + '/first-failure.json');
  const runnerFailure = artifact(root, EVIDENCE + '/runner-first-failure.json');
  read(root, EVIDENCE + '/harness-provenance.json').files.forEach(r => verify(root, r));
  const fresh = captureLocalReadback(root, read(root, EVIDENCE + '/process-ownership.json'));
  const journal = read(root, EVIDENCE + '/provider-journal.json');
  assert(journal.every(j => Date.parse(j.startedAt) >= Date.parse(budget.startedAt) && Date.parse(j.endedAt) < budget.deadlineMs));
  const cleanup = validateOwnedCleanup(read(root, EVIDENCE + '/owned-provider-fixtures.json'),
    read(root, EVIDENCE + '/provider-cleanup.json'), journal, read(root, EVIDENCE + '/fixture-cleanup.json'),
    read(root, EVIDENCE + '/cleanup.json'), fresh, packet);
  write(root, 'fresh-partial-cleanup-readback.json', fresh);
  write(root, 'partial-cleanup-validation.json', { ...cleanup, sourceFiles: source.files.length,
    sourceFingerprint: FINGERPRINT, cloudCalls: 34, runtimeApiCalls: 16,
    providerOracle: 'recorded exact delete200/readback404; no new provider calls at closure',
    freshReadback: artifact(root, CONTROL + '/fresh-partial-cleanup-readback.json') });
  const disposition = { schemaVersion: 1, generatedAt: new Date().toISOString(), runId: RUN,
    decision: 'BLOCKED', runStatus: 'STOPPED_TEST_DEFECT', failureClass: 'sql_naive_timestamp_interpreted_in_host_timezone',
    canonicalAccepted: 305, canonicalBindingsAdded: 0, fullDay137Acceptance: false,
    newRequestsAllowed: false, nextDayStarted: false, counts: { passed: 6, failed: 1, notRun: 8, required: 15 },
    sourceFingerprint: FINGERPRINT, matrix, firstFailure, runnerFailure,
    acceptance: 'FAIL_INCOMPLETE_PACKET; raw FAIL retained; no canonical bindings promoted',
    ordinaryCloudCalls: 24, cleanupCloudCalls: 10, unusedCloudCapacity: 11,
    restartForbidden: 'cleanup already entered; ordinary cloud cap32, current total34; no clock reset or additional tranche' };
  validateNoPromotion(disposition);
  write(root, 'partial-disposition.json', disposition);
  write(root, 'partial-acceptance-validation.json', { verdict: 'FAIL_INCOMPLETE_NATIVE_PROVIDER_PACKET',
    dispositionValidated: true, fullDay137Acceptance: false, canonicalBindingsAdded: 0,
    caseCounts: disposition.counts, firstFailure, packet: artifact(root, EVIDENCE + '/state-results.json') });
  write(root, 'budget-before-partial-close.json', budget);
  assert(Date.now() < budget.deadlineMs, 'PARTIAL_CLOSURE_DEADLINE');
  const closed = { ...budget, closedAt: new Date().toISOString(), closure: 'STOPPED_TEST_DEFECT_SQL_TIMESTAMP', newRequestsAllowed: false };
  fs.writeFileSync(path.join(root, CONTROL, 'request-budget.json'), JSON.stringify(closed, null, 2) + '\n');
  const refs = [...contract.refs, artifact(root, SOURCE), artifact(root, 'scripts/qa/day137/close-day137-provider-partial-r24c.mjs'),
    artifact(root, 'scripts/qa/day137/close-day137-provider-partial-r24c.test.mjs')];
  const files = collectArtifacts(root, [CONTROL, EVIDENCE], refs);
  scanRuntime(root, files);
  files.forEach(r => verify(root, r));
  write(root, 'partial-evidence-manifest.json', { schemaVersion: 1, files, fileCount: files.length,
    sourceFingerprint: FINGERPRINT, rawSecretMatches: 0, piiScope: 'synthetic @pawmate.test only; not a comprehensive PII certification',
    fullDay137Acceptance: false });
  files.forEach(r => verify(root, r));
  assert(Date.now() < budget.deadlineMs, 'PARTIAL_FREEZE_DEADLINE');
  write(root, 'partial-freeze-validation.json', { verdict: 'PASS_PARTIAL_DISPOSITION_PROVENANCE_FREEZE_ONLY',
    frozenAt: new Date().toISOString(), fileCount: files.length,
    manifest: artifact(root, CONTROL + '/partial-evidence-manifest.json'),
    acceptanceVerdict: 'FAIL_INCOMPLETE_NATIVE_PROVIDER_PACKET', fullDay137Acceptance: false });
  console.log(JSON.stringify({ runStatus: disposition.runStatus, counts: disposition.counts,
    cleanup: cleanup.verdict, files: files.length, canonical: 305, fullDay137Acceptance: false }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) closePartial();
