import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const control = 'output-evidence/security/day137/d137-mediabytes-20261005-r18';
const attempts = ['d137-local-mediabytes-20261005-r18', 'd137-local-mediabytes-20261005-r18b']
  .map(n => 'output-evidence/security/day137/' + n);
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const ref = p => {
  const b = fs.readFileSync(p);
  return { path: p.replaceAll('\\', '/'), bytes: b.length,
    sha256: crypto.createHash('sha256').update(b).digest('hex') };
};
const verify = f => assert.deepEqual(ref(f.path), f);
const write = (n, v) => fs.writeFileSync(control + '/' + n,
  JSON.stringify(v, null, 2) + '\n', { flag: 'wx' });
assert(!fs.existsSync(control + '/evidence-manifest.json'));
const source = read('output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json');
source.files.forEach(verify);
const priorGate = ref('docs/management/gates/D137-SECURITY-PROGRESS-20261005-R17.json');
const immutable = [
  { path: 'docs/management/gates/D136-SECURITY-EXIT-20261001.json', bytes: 3101,
    sha256: '370e19c1340141013392ec002609d7685db1f76042bf740a7b8c2d9c31e9dd30' },
];
immutable.forEach(verify);
const budget = read(control + '/request-budget.json');
assert.equal(budget.total, 0); assert.equal(budget.cloud, 0);
assert.equal(read(control + '/wiring-correction.json').correctionCycles, 1);
const results = attempts.map(p => {
  const r = read(p + '/cross-role-results.json');
  assert.equal(r.cases.length, 0); assert.equal(r.requestCount, 0);
  assert.equal(r.cloudCalls, 0); assert.equal(r.sourceFingerprint, source.sourceFingerprint);
  assert.equal(r.verdict, 'FAIL');
  const failure = read(p + '/first-failure.json');
  assert.match(failure.error, /Supabase email-verification configuration is required in production/);
  assert(Object.values(read(p + '/cleanup.json')).every(v => v === true));
  const fixture = read(p + '/fixture-cleanup.json');
  assert.equal(fixture.remainingRows, 0); assert.equal(fixture.redisRemaining, 0);
  const db4 = read(p + '/db4-jest.json');
  assert.equal(db4.numPassedTests, 10); assert.equal(db4.numPendingTests, 0);
  read(p + '/harness-provenance.json').files.forEach(verify);
  return { runtime: p, classification: 'TEST_DEFECT', nativeExit: 1,
    completedProductCases: 0, runtimeRequests: 0, cloudCalls: 0,
    firstFailure: ref(p + '/first-failure.json'), results: ref(p + '/cross-role-results.json'),
    cleanup: ref(p + '/cleanup.json'), fixtureCleanup: ref(p + '/fixture-cleanup.json'),
    db4SeparatePassed: 10, db4SeparateSkipped: 0 };
});
const tests = spawnSync(process.execPath, ['backend/node_modules/tsx/dist/cli.mjs', '--test',
  'backend/scripts/day137-config-diagnostic-r18.test.ts'],
  { encoding: 'utf8', timeout: 30000 });
fs.writeFileSync(control + '/config-diagnostic.stdout.log', tests.stdout ?? '', { flag: 'wx' });
fs.writeFileSync(control + '/config-diagnostic.stderr.log', tests.stderr ?? '', { flag: 'wx' });
assert.equal(tests.status, 0, tests.stdout + tests.stderr);
const owners = attempts.map(p => read(p + '/process-ownership.json'));
const pids = owners.flatMap(o => [o.postgres.pid, o.redis.pid]);
const paths = attempts.map(p => p + '/runtime/postgres-data');
const live = spawnSync('C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe',
  ['-NoProfile', '-Command', `$ports=@(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue|Where-Object {$_.LocalPort -in @(55447,56387)}|Select-Object LocalPort,OwningProcess);$prior=@(Get-CimInstance Win32_Process|Where-Object {$_.ProcessId -in @(${pids.join(',')})}|Select-Object ProcessId,CreationDate,CommandLine);$writers=@(Get-CimInstance Win32_Process|Where-Object {($_.ProcessId -ne $PID) -and ($_.Name -match '^(node|postgres|redis-server|pwsh)\\.exe$') -and ($_.CommandLine -match 'day137-mediabytes-proof-r18|Invoke-Day137MediaBytesMatrix-r18')}|Select-Object ProcessId,CreationDate);[ordered]@{checkedAt=(Get-Date).ToUniversalTime().ToString('o');ports=$ports;priorPids=$prior;laneWriters=$writers;postgresDataExists=@(${paths.map(p => `(Test-Path -LiteralPath '${p}')`).join(',')})}|ConvertTo-Json -Depth 5`],
  { encoding: 'utf8', timeout: 30000 });
assert.equal(live.status, 0, live.stderr);
const observation = JSON.parse(live.stdout);
assert.equal(observation.ports.length, 0); assert.equal(observation.priorPids.length, 0);
assert.equal(observation.laneWriters.length, 0);
assert(observation.postgresDataExists.every(v => v === false));
write('acceptance-validation.json', {
  verdict: 'BLOCKED_TEST_HARNESS', classification: 'TEST_DEFECT',
  sourceFingerprint: source.sourceFingerprint, productCasesAccepted: 0,
  attempts: results, correctionCycles: 1, sameFailureRepeated: true,
  diagnosis: 'validateAppConfig requires Supabase in production before dependency wiring; local photo fallback configuration is not supported production configuration',
  configDiagnosticTestsPassed: 3, diagnosticTestExit: tests.status,
  diagnosticIsProductAcceptance: false, priorCanonicalAccepted: 300,
  canonicalRequired: 325, remainingCanonical: 25, fullDay137Acceptance: false,
  prohibitedNextAction: 'No R18 runtime retry, quota reset, production validator weakening, or new Day',
});
write('cleanup-provenance-validation.json', {
  verdict: 'PASS_OWNED_CLEANUP_AND_HASH_READBACK', protectedFiles: source.files.length,
  sourceFingerprint: source.sourceFingerprint, liveReadback: observation,
  fixtureRowsAndRedisRemaining: 0, cloudRequests: 0, cloudObjectsCreated: 0,
  providerReadbackNotApplicable: 'No provider request was dispatched',
  immutable, previousGate: priorGate, fullDay137Acceptance: false,
});
write('envelope-closure.json', {
  status: 'STOPPED_CORRECTION_BUDGET_EXHAUSTED',
  originalStartedAt: budget.startedAt, originalDeadlineMs: budget.deadlineMs,
  runtimeRequests: 0, cloudRequests: 0, modelCalls: 0, correctionCycles: 1,
  reset: false, productResult: 'NOT_RUN', fullDay137Acceptance: false,
});
source.files.forEach(verify); immutable.forEach(verify); verify(priorGate);
const files = [];
const walk = p => { for (const e of fs.readdirSync(p, { withFileTypes: true })) {
  const n = p + '/' + e.name;
  if (e.isDirectory()) walk(n);
  else if (!['evidence-manifest.json', 'freeze-validation.json'].includes(e.name)) files.push(n);
} };
[control, ...attempts].forEach(walk);
for (const dir of ['scripts/qa/day137', 'backend/scripts'])
  for (const n of fs.readdirSync(dir))
    if (/r18b?\.(mjs|ts|ps1|json)$/.test(n)) files.push(dir + '/' + n);
const refs = [...new Set(files)].sort().map(ref);
for (const f of refs) if (/\.(json|mjs|ts|ps1|log)$/.test(f.path))
  assert(!/\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b|\bsb_secret_[A-Za-z0-9]{12,}\b/.test(fs.readFileSync(f.path, 'utf8')), 'SECRET:' + f.path);
write('evidence-manifest.json', { schemaVersion: 1, kind: 'DAY137_R18_BLOCKED_FREEZE',
  files: refs, fileCount: refs.length, sourceFingerprint: source.sourceFingerprint,
  frozenAt: new Date().toISOString(), fullDay137Acceptance: false,
  secretScan: { rawJwtOrSupabaseSecretMatches: 0, comprehensivePiiCertification: false } });
refs.forEach(verify);
write('freeze-validation.json', { verdict: 'PASS_STABLE_HASH_SECOND_READ',
  manifest: ref(control + '/evidence-manifest.json'), files: refs.length,
  productAcceptance: false, fullDay137Acceptance: false });
console.log(JSON.stringify({ verdict: 'BLOCKED_TEST_HARNESS_FROZEN',
  requests: 0, cloud: 0, diagnosticTests: 3, canonical: 300, remaining: 25, files: refs.length }));
