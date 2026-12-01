import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { validateFinalProviderPacket, REQUIRED, ROLES } from './day137-final-provider-oracle-r24c.mjs';
import { loadEnvelope, validateBudget } from './day137-provider-budget-r26.mjs';
import { findOwnedProcesses } from './close-day137-provider-partial-r24c.mjs';

export function validateClosureConditions({ budget, journal, cleanup, native, runner, now }) {
  assert.equal(budget.envelopeId, 'd137-final-provider-r26'); assert(!budget.closedAt);
  assert.equal(budget.cloud, 45); assert.equal(budget.runtime, 24); assert.equal(budget.cleanup, 13);
  assert.equal(budget.total, 69); assert.equal(budget.deadlineMs, Math.min(Date.parse(budget.startedAt) + 3600000, budget.parentDeadlineMs ?? Infinity));
  assert(!budget.firstFailure, 'FIRST_FAILURE_RETAINED');
  assert(now < budget.deadlineMs, 'CLOSURE_DEADLINE');
  assert.equal(runner.apiExit, 0); assert.equal(native.nativeCases, 15);
  assert.equal(native.verdict, 'PASS_FIFTEEN_NATIVE_CASE_ORACLES_ONLY');
  assert.equal(journal.length, 45); assert.deepEqual(journal.map(j => j.ordinal), Array.from({ length: 45 }, (_, i) => i + 1));
  assert.equal(journal.filter(j => j.cleanup).length, 13);
  assert(journal.slice(0, 32).every(j => !j.cleanup)); assert(journal.slice(32).every(j => j.cleanup));
  for (const j of journal) {
    assert(j.headersRedacted);
    assert(Date.parse(j.startedAt) >= Date.parse(budget.startedAt));
    assert(Date.parse(j.endedAt) >= Date.parse(j.startedAt) && Date.parse(j.endedAt) < budget.deadlineMs);
    assert.equal(j.error, undefined, 'PROVIDER_TRANSPORT_ERROR');
    if (j.operation === 'auth_verify_owned' && j.status !== 200) assert([400, 403].includes(j.status));
    else if (j.operation === 'auth_owned_readback' && j.cleanup) assert.equal(j.status, 404);
    else assert.equal(j.status, 200);
  }
  const tally = Object.fromEntries([...new Set(journal.map(j => j.operation))].map(op => [op, journal.filter(j => j.operation === op).length]));
  assert.deepEqual(tally, { auth_generate_owned_no_email: 5, auth_verify_owned: 10,
    auth_owned_readback: 10, bucket_read_only: 3, owned_signed_ticket: 4,
    owned_original_upload: 1, owned_download: 2, owned_derivative_upload: 1,
    owned_object_delete: 2, auth_owned_delete: 5, owned_objects_readback: 2 });
  assert.equal(cleanup.verdict, 'PASS_EXACT_OWNED_CLEANUP'); assert.equal(cleanup.cloudCalls, 45);
  assert.equal(cleanup.auth.length, 5); assert.equal(new Set(cleanup.auth.map(a => a.id)).size, 5);
  assert(cleanup.auth.every(a => a.remaining === 0));
  assert.equal(cleanup.objects.length, 2); assert(cleanup.objects.every(o => o.remaining === 0));
  return { verdict: 'PASS_SCOPED_CLOSURE_CONDITIONS', fullDay137Acceptance: false };
}

export function validateExactCleanup(packet, fixture, owned, cleanup, journal) {
  assert.equal(owned.runId, packet.runId); assert.equal(cleanup.runId, packet.runId);
  const auth = packet.cases.filter(c => c.canonicalRequirementId.startsWith('D137-C011-'));
  assert.equal(auth.length, 5);
  const ids = auth.map(c => {
    assert.equal(c.native.provider.email, fixture.emails[ROLES.indexOf(c.actions[0].role)]);
    assert(c.native.provider.email.startsWith(packet.runId + '-verify-') && c.native.provider.email.endsWith('@pawmate.test'));
    return c.native.provider.userId;
  });
  assert.equal(new Set(ids).size, 5);
  assert.deepEqual([...owned.authIds].sort(), [...ids].sort(), 'CHECKPOINT_OWNERSHIP_BINDING');
  assert.deepEqual(cleanup.auth.map(a => a.id).sort(), [...ids].sort());
  assert(cleanup.auth.every(a => a.remaining === 0));
  for (const id of ids) {
    const calls = journal.filter(j => j.path === '/auth/v1/admin/users/' + id);
    assert.deepEqual(calls.map(j => [j.operation, j.method, j.status, j.cleanup]), [
      ['auth_owned_readback', 'GET', 200, false],
      ['auth_owned_delete', 'DELETE', 200, true],
      ['auth_owned_readback', 'GET', 404, true],
    ], 'EXACT_AUTH_READ_DELETE_READ_BINDING');
  }
  const completed = packet.cases.find(c => c.canonicalRequirementId === 'D137-C054-owner_adopter-baseline');
  const expected = [
    { bucket: fixture.buckets[0], key: completed.native.uploadSession.staging_storage_key },
    { bucket: fixture.buckets[1], key: completed.native.expectedStorageKey },
  ];
  const sort = values => [...values].sort((a, b) => (a.bucket + '/' + a.key).localeCompare(b.bucket + '/' + b.key));
  assert.deepEqual(sort(owned.objectPaths), sort(expected), 'EXACT_OBJECT_OWNERSHIP_BINDING');
  assert.deepEqual(sort(cleanup.objects.map(({ bucket, key }) => ({ bucket, key }))), sort(expected));
  assert(cleanup.objects.every(o => o.remaining === 0));
  assert(journal.every(j => j.runId === packet.runId));
  return true;
}

export function close(runId, envelopePath) {
  const root = path.resolve(import.meta.dirname, '../../..');
  assert(/^d137-final-provider-[a-z0-9-]{6,32}$/.test(runId));
  const rel = 'output-evidence/security/day137/' + runId;
  const control = path.relative(root, path.dirname(envelopePath)).replaceAll('\\', '/');
  assert(control.startsWith('output-evidence/security/day137/')); assert(!control.includes('..'));
  const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
  const ref = p => { const b = fs.readFileSync(path.join(root, p)); return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; };
  const verify = r => { assert(r && !path.isAbsolute(r.path) && !r.path.split(/[\\/]/).includes('..')); assert.deepEqual(ref(r.path), r, 'ARTIFACT_HASH_DRIFT'); };
  const write = (n, v) => fs.writeFileSync(path.join(root, control, n), JSON.stringify(v, null, 2) + '\n', { flag: 'wx' });
  assert(!fs.existsSync(path.join(root, control, 'acceptance-validation.json')));
  const approved = loadEnvelope(envelopePath, root);
  const source = read(approved.contract.sourceManifest.path); source.files.forEach(verify);
  const c = approved.contract; assert.equal(c.runId, runId); assert.equal(c.sourceFingerprint, source.sourceFingerprint); assert.deepEqual(c.requiredCaseIds, REQUIRED); c.refs.forEach(verify);
  const producer = ref('backend/scripts/day137-final-provider-proof-r26.ts');
  const packet = read(rel + '/state-results.json');
  const identity = { runId, sourceFingerprint: source.sourceFingerprint, producerHash: producer.sha256 };
  const validated = validateFinalProviderPacket(packet, identity);
  const fixture = read(rel + '/fixture.json'); assert.equal(fixture.runId, runId); assert.equal(fixture.sourceFingerprint, source.sourceFingerprint);
  for (const item of packet.cases) {
    verify(item.checkpointRef); const copy = { ...item }; delete copy.checkpointRef;
    assert.deepEqual(read(item.checkpointRef.path), copy);
    const role = item.actions[0].role;
    if (item.canonicalRequirementId.includes('C011')) {
      assert.equal(item.native.userId, fixture.targets[role]); assert.equal(item.native.verifiedEmail, fixture.emails[ROLES.indexOf(role)]);
      const replay = read(rel + '/verification-replay-' + role + '.json');
      assert.equal(replay.runId, runId); assert.equal(replay.role, role);
      assert.equal(replay.status, 400); assert(['AUTH_015', 'AUTH_017'].includes(replay.code));
      assert.deepEqual(replay.sqlBefore, replay.sqlAfter, 'VERIFY_REPLAY_NO_EFFECT');
    } else if (item.actions[0].status < 400) assert.equal(item.native.callerUserId, fixture.users[role]);
    if (item.canonicalRequirementId === 'D137-C054-owner_adopter-baseline') {
      assert.equal(item.native.derivativeArtifact.path, rel + '/owned-derivative.png');
      verify(item.native.derivativeArtifact);
    }
  }
  const budget = read(control + '/request-budget.json'), journal = read(rel + '/provider-journal.json');
  const cleanup = read(rel + '/provider-cleanup.json'), native = read(rel + '/native-acceptance.json'), runner = read(rel + '/runner-result.json');
  const closure = { budget, journal, cleanup, native, runner, now: Date.now() };
  validateBudget(budget, c, approved.envelopeRef.sha256, approved.parent);
  validateClosureConditions(closure);
  validateExactCleanup(packet, fixture, read(rel + '/owned-provider-fixtures.json'), cleanup, journal);
  for (const mutate of [x => x.now = x.budget.deadlineMs, x => x.journal.pop(), x => x.cleanup.auth[0].remaining = 1, x => x.journal[0].headersRedacted = false, x => x.native.nativeCases = 14, x => x.runner.apiExit = 1]) {
    const copy = structuredClone(closure); mutate(copy); assert.throws(() => validateClosureConditions(copy));
  }
  const fixtures = read(rel + '/fixture-cleanup.json'); assert.equal(fixtures.verdict, 'PASS'); assert.equal(fixtures.remainingRows, 0); assert.equal(fixtures.redisRemaining, 0);
  assert.equal(Object.keys(fixtures.sqlAfter).length, 28); assert(Object.values(fixtures.sqlAfter).every(t => t.count === 0));
  const local = read(rel + '/cleanup.json'); assert.equal(Object.keys(local).length, 6); assert(Object.values(local).every(v => v === true));
  read(rel + '/harness-provenance.json').files.forEach(verify);
  assert(!fs.existsSync(path.join(root, rel, 'first-failure.json'))); assert(!fs.existsSync(path.join(root, rel, 'runner-first-failure.json')));
  const own = read(rel + '/process-ownership.json');
  assert(Number.isSafeInteger(own.postgres.port) && Number.isSafeInteger(own.redis.port));
  const ps = `$ErrorActionPreference='Stop'; $all=@(Get-CimInstance Win32_Process); $ports=@(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -in @(${own.postgres.port},${own.redis.port}) } | Select-Object LocalPort,OwningProcess); $processes=@($all | Where-Object { $_.ProcessId -in @(${own.postgres.pid},${own.redis.pid}) } | ForEach-Object { [pscustomobject]@{ProcessId=$_.ProcessId;CreationDate=$_.CreationDate.ToUniversalTime().ToString('o');ExecutablePath=$_.ExecutablePath;CommandLine=$_.CommandLine} }); $writers=@($all | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -like '*day137-final-provider-proof-r26.ts*' } | Select-Object ProcessId,CommandLine); [pscustomobject]@{capturedAt=(Get-Date).ToUniversalTime().ToString('o');ports=$ports;priorPidReadback=$processes;producerWriters=$writers;dataExists=(Test-Path -LiteralPath '${path.join(root, rel, 'runtime/postgres-data').replaceAll('\\', '/')}')} | ConvertTo-Json -Depth 5 -Compress`;
  const shell = 'C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
  const fresh = JSON.parse(execFileSync(shell, ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 20000 }));
  assert.equal(fresh.ports.length, 0); assert.equal(fresh.dataExists, false);
  assert.deepEqual(findOwnedProcesses(fresh.priorPidReadback, own), []);
  assert.deepEqual(fresh.producerWriters, []);
  write('fresh-cleanup-readback.json', fresh);
  // Recheck deadline after live cleanup validation, before any acceptance writes.
  assert(Date.now() < budget.deadlineMs, 'CLOSURE_DEADLINE');
  write('acceptance-validation.json', { ...validated, sourceFingerprint: source.sourceFingerprint, runId, producer, packet: ref(rel + '/state-results.json'), journal: ref(rel + '/provider-journal.json'), positiveControls: 1, negativeControls: 6, verdict: 'PASS_FIFTEEN_NATIVE_PROVIDER_BASELINES', fullDay137Acceptance: false });
  const previous = read('output-evidence/security/day137/d137-review-photo-controls-20261005-r23/remaining-queue.json');
  const matching = previous.rows.filter(r => REQUIRED.includes(r.id)); assert.equal(matching.length, 15);
  const bindings = matching.map(r => {
    const item = packet.cases.find(x => x.canonicalRequirementId === r.id); assert(item); assert.equal(item.actions[0].status, r.declaredExpectedStatus);
    return { canonicalRequirementId: r.id, caseId: item.id, runId, role: r.role, method: r.method, path: r.path, expectedStatus: r.declaredExpectedStatus, checkpoint: item.checkpointRef, source: r.basis, finalSourceFingerprint: source.sourceFingerprint };
  });
  write('canonical-bindings.json', { sourceFingerprint: source.sourceFingerprint, previousAccepted: 305, newBindings: 15, explicitBaselineBound: 320, baselineRequired: 325, bindings, r23PhotoCandidatesPromoted: false, fullDay137Acceptance: false });
  write('remaining-queue.json', { ...previous, rows: previous.rows.filter(r => !REQUIRED.includes(r.id)), canonicalAccepted: 320, fullDay137Acceptance: false });
  write('cleanup-provenance-validation.json', { verdict: 'PASS_EXACT_OWNED_CLEANUP_AND_PROVENANCE', sourceFiles: source.files.length, sourceFingerprint: source.sourceFingerprint, cloudCalls: 45, fixtureRows: 0, redisKeys: 0, authRemaining: 0, objectRemaining: 0, metadataDiffVerified: false, freshReadback: ref(control + '/fresh-cleanup-readback.json'), fullDay137Acceptance: false });
  budget.closedAt = new Date().toISOString(); budget.closure = 'FIFTEEN_NATIVE_PROVIDER_BASELINES'; budget.newRequestsAllowed = false;
  fs.writeFileSync(path.join(root, control, 'request-budget.json'), JSON.stringify(budget, null, 2) + '\n');
  const files = []; const walk = rel => { for (const e of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) { const p = rel + '/' + e.name; if (e.isDirectory()) walk(p); else files.push(ref(p)); } };
  walk(control); walk(rel); c.refs.forEach(r => { if (!files.some(f => f.path === r.path)) files.push(ref(r.path)); });
  // Source/unit fixtures are hashed separately; scan runtime evidence, not the
  // deliberate malformed-token strings in negative-control source files.
  for (const f of files.filter(f => /\.(json|log)$/.test(f.path))) assert(!/eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_secret_[\w-]+|[?&]token=(?!\[REDACTED\])/u.test(fs.readFileSync(path.join(root, f.path), 'utf8')), 'RAW_SECRET_SCAN');
  write('evidence-manifest.json', { schemaVersion: 1, files, fileCount: files.length, sourceFingerprint: source.sourceFingerprint, rawSecretMatches: 0, piiScope: 'synthetic @pawmate.test only; no comprehensive PII certification', fullDay137Acceptance: false });
  files.forEach(verify); assert(Date.now() < budget.deadlineMs, 'FREEZE_DEADLINE');
  write('freeze-validation.json', { verdict: 'PASS_STABLE_SECOND_HASH_READ', files: files.length, frozenAt: new Date().toISOString(), manifest: ref(control + '/evidence-manifest.json'), fullDay137Acceptance: false });
  console.log(JSON.stringify({ nativeCases: 15, canonical: 320, pendingPhotoCandidates: 5, files: files.length, fullDay137Acceptance: false }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) close(process.argv[2], process.argv[3]);
