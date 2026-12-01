import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const localRoot = join(repository, 'output-evidence/security/day134/d134-local-20260928-r3');
const mediaRoot = join(repository, 'output-evidence/security/day-132/d132-d134-20260928-r1');
const closureRunId = 'closure-20260928-r3';
const closureRoot = join(repository, `output-evidence/security/day134/${closureRunId}`);
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const fail = (message) => { throw new Error(message); };
const listFiles = (root) => {
  const result = [];
  const visit = (path) => {
    for (const name of readdirSync(path)) {
      const next = join(path, name);
      if (statSync(next).isDirectory()) visit(next);
      else result.push(next);
    }
  };
  visit(root);
  return result.sort();
};
const clone = (value) => structuredClone(value);

const loadSnapshot = () => ({
  entryGate: readJson(join(repository, 'docs/management/gates/D134-ENTRY-20260928.json')),
  localMatrix: readJson(join(localRoot, 'auth-abuse-matrix.json')),
  localSummary: readJson(join(localRoot, 'auth-abuse-summary.json')),
  localCommands: readJson(join(localRoot, 'command-results.json')),
  localStateCleanup: readJson(join(localRoot, 'local-state-cleanup.json')),
  localEnvironmentCleanup: readJson(join(localRoot, 'environment-cleanup.json')),
  sourcePost: readJson(join(localRoot, 'source-revalidation-post.json')),
  productionStartup: readJson(join(localRoot, 'production-startup.json')),
  mediaMatrix: readJson(join(mediaRoot, 'live-matrix.json')),
  mediaSummary: readJson(join(mediaRoot, 'acceptance-summary.json')),
  mediaCloudCleanup: readJson(join(mediaRoot, 'cloud-cleanup.json')),
  mediaEnvironmentCleanup: readJson(join(mediaRoot, 'environment-cleanup.json')),
  flutterLog: readFileSync(join(localRoot, 'runtime/flutter-live-logout.stdout.log'), 'utf8'),
  dbLog: readFileSync(join(localRoot, 'runtime/required-db-integrations.stderr.log'), 'utf8'),
  apiLogs: ['api-a-1.stdout.log', 'api-b-1.stdout.log', 'api-b-2.stdout.log']
    .map((name) => readFileSync(join(localRoot, 'runtime', name), 'utf8')).join('\n'),
});

const validate = (snapshot) => {
  const errors = [];
  const require = (condition, code) => { if (!condition) errors.push(code); };
  require(snapshot.entryGate.gate_id === 'D134-ENTRY-20260928' && snapshot.entryGate.decision === 'PASS', 'ENTRY_GATE');
  require(snapshot.sourcePost.verdict === 'PASS' && snapshot.sourcePost.stage === 'post' && snapshot.sourcePost.mismatches?.length === 0, 'SOURCE_HASH');
  require(snapshot.localMatrix.source?.startsWith('production-mode local HTTP'), 'LOCAL_PROOF_NOT_HTTP');
  require(snapshot.localMatrix.secretsPersisted === false, 'LOCAL_SECRET_PERSISTENCE');
  require(snapshot.localMatrix.requestCount <= 300 && snapshot.localMatrix.requestCount > 0, 'REQUEST_BUDGET');
  const localCases = snapshot.localMatrix.cases ?? [];
  require(localCases.length === 2 && new Set(localCases.map((item) => item.id)).size === 2, 'LOCAL_CASE_IDENTITY');
  for (const id of ['D134-V01', 'D134-V02']) {
    const item = localCases.find((candidate) => candidate.id === id);
    require(item?.verdict === 'PASS' && item.checks?.length > 0 && item.checks.every((entry) => entry.pass === true), `${id}_VERDICT`);
  }
  const v01Checks = new Set(localCases.find((item) => item.id === 'D134-V01')?.checks.map((item) => item.name));
  for (const name of ['two_production_instances_ready', 'tampered_access_rejected', 'delayed_refresh_replay_rejected', 'distributed_n_plus_one_quota', 'rejected_request_has_no_session_side_effect']) require(v01Checks.has(name), `D134_V01_MISSING_${name}`);
  const v02Checks = new Set(localCases.find((item) => item.id === 'D134-V02')?.checks.map((item) => item.name));
  for (const name of ['two_client_sessions_created', 'other_client_refresh_revoked', 'both_access_tokens_revoked', 'logout_revokes_all_active_sessions']) require(v02Checks.has(name), `D134_V02_MISSING_${name}`);
  require(snapshot.localSummary.verdict === 'PASS' && snapshot.localSummary.quotaKeysRemaining === 0 && snapshot.localSummary.sessionRecordsRemaining === 0, 'LOCAL_SUMMARY');
  require(snapshot.productionStartup.nodeEnv === 'production' && snapshot.productionStartup.weakConfigRejected === true && snapshot.productionStartup.instances?.length === 3 && snapshot.productionStartup.restart?.oldPid !== snapshot.productionStartup.restart?.newPid && snapshot.productionStartup.restart?.ready === true, 'PRODUCTION_STARTUP_RESTART');

  const requiredCommands = ['source-revalidation', 'prisma-db-push', 'backend-build', 'seed-auth-user', 'seed-mobile-user', 'auth-abuse-proof', 'flutter-live-logout', 'required-db-integrations', 'local-state-cleanup', 'source-revalidation-post'];
  for (const command of requiredCommands) require(snapshot.localCommands.results?.[command]?.exitCode === 0, `COMMAND_${command}`);
  require(snapshot.localCommands.results?.['weak-production-startup']?.exitCode === 1 && snapshot.localCommands.results?.['weak-production-startup']?.expectedCodeObserved === true, 'WEAK_CONFIG_NEGATIVE_CONTROL');
  require(snapshot.flutterLog.includes('production logout revokes refresh and access tokens across sessions') && snapshot.flutterLog.includes('All tests passed!') && !snapshot.flutterLog.includes('SKIP'), 'FLUTTER_LIVE_LOGOUT');
  require(snapshot.dbLog.includes('Test Suites: 4 passed, 4 total') && snapshot.dbLog.includes('Tests:       10 passed, 10 total') && !snapshot.dbLog.includes('skipped'), 'DB_INTEGRATION_REQUIRED');

  require(snapshot.mediaMatrix.source === 'live Supabase Storage and local disposable Postgres/Redis', 'MEDIA_PROOF_NOT_LIVE');
  const mediaCases = snapshot.mediaMatrix.cases ?? [];
  require(mediaCases.length === 4 && new Set(mediaCases.map((item) => item.id)).size === 4 && mediaCases.every((item) => item.verdict === 'PASS' && item.checks?.every((check) => check.pass === true)), 'MEDIA_CASES');
  const mediaCheckNames = new Set(mediaCases.flatMap((item) => item.checks.map((check) => check.name)));
  for (const name of ['direct_anon_get_and_list_denied', 'direct_authenticated_outsider_get_and_list_denied', 'same_token_revoked_immediately', 'rejected_requests_no_db_or_outbox_side_effect', 'old_public_path_denied_before_declaring_cutover']) require(mediaCheckNames.has(name), `MEDIA_MISSING_${name}`);
  require(snapshot.mediaSummary.verdict === 'PASS' && snapshot.mediaSummary.cloudCleanup === 'PASS', 'MEDIA_SUMMARY');

  require(snapshot.localStateCleanup.verdict === 'PASS' && snapshot.localStateCleanup.fixtureUsersRemaining === 0 && snapshot.localStateCleanup.redisKeysRemaining === 0 && snapshot.localStateCleanup.applicationRowsRemaining?.length === 0, 'LOCAL_STATE_CLEANUP');
  require(snapshot.localEnvironmentCleanup.exitCode === 0 && Object.values(snapshot.localEnvironmentCleanup.cleanup ?? {}).every((value) => value === true), 'LOCAL_ENV_CLEANUP');
  require(snapshot.mediaCloudCleanup.verdict === 'PASS' && snapshot.mediaCloudCleanup.objects?.length > 0 && snapshot.mediaCloudCleanup.objects.every((item) => item.removed === true && item.readbackDenied === true) && snapshot.mediaCloudCleanup.authUser?.removed === true && snapshot.mediaCloudCleanup.authUser?.readbackDenied === true, 'MEDIA_CLOUD_CLEANUP');
  require(snapshot.mediaEnvironmentCleanup.runnerExit === 0 && Object.entries(snapshot.mediaEnvironmentCleanup.cleanup ?? {}).filter(([key]) => key !== 'runtimePreserved').every(([, value]) => value === true), 'MEDIA_ENV_CLEANUP');
  require(!/Unhandled request error|STARTUP_FAILED|FATAL EXCEPTION|\bANR\b/.test(snapshot.apiLogs), 'API_FATAL_SCAN');
  return errors;
};

const snapshot = loadSnapshot();
if (process.argv.includes('--self-test')) {
  const baseline = validate(snapshot);
  if (baseline.length) fail(`SELF_TEST_BASELINE_INVALID:${baseline.join(',')}`);
  const mutations = [
    ['missing_case', (value) => { value.localMatrix.cases.pop(); }],
    ['mock_only', (value) => { value.mediaMatrix.source = 'mock-only'; }],
    ['stale_hash', (value) => { value.sourcePost.mismatches.push({ path: 'drift' }); }],
    ['required_skip', (value) => { value.flutterLog = 'SKIP'; }],
    ['residual_fixture', (value) => { value.localStateCleanup.redisKeysRemaining = 1; }],
    ['request_budget', (value) => { value.localMatrix.requestCount = 301; }],
  ];
  const outcomes = mutations.map(([name, mutate]) => {
    const changed = clone(snapshot);
    mutate(changed);
    return { name, rejected: validate(changed).length > 0 };
  });
  if (!outcomes.every((item) => item.rejected)) fail('NEGATIVE_FIXTURE_ACCEPTED');
  process.stdout.write(`${JSON.stringify({ verdict: 'PASS', baseline: 'PASS', negativeFixtures: outcomes })}\n`);
  process.exit(0);
}

if (existsSync(closureRoot)) fail('CLOSURE_ROOT_ALREADY_EXISTS');
const errors = validate(snapshot);
if (errors.length) fail(`ACCEPTANCE_FAILED:${errors.join(',')}`);
mkdirSync(closureRoot, { recursive: true });

const evidenceFiles = [
  ...listFiles(join(repository, 'output-evidence/security/day134/entry-20260928-r1')),
  ...listFiles(join(repository, 'output-evidence/security/day134/d134-local-20260928-r1')),
  ...listFiles(join(repository, 'output-evidence/security/day134/d134-local-20260928-r2')),
  ...listFiles(localRoot),
  ...listFiles(mediaRoot),
  join(repository, 'docs/management/gates/D134-ENTRY-20260928.json'),
  join(repository, 'docs/qa/security/day134/DAY134_TEST_ENVELOPE_20260928.md'),
  join(repository, 'docs/qa/security/day134/DAY134_PRELAUNCH_AUTHORIZATION_20260928.json'),
  join(repository, 'scripts/qa/day134/Invoke-Day134LocalAcceptance.ps1'),
  join(repository, 'scripts/qa/day134/day134-local-schema-parity.sql'),
  join(repository, 'scripts/qa/day134/verify-day134-entry.mjs'),
  join(repository, 'backend/scripts/day134-auth-abuse-proof.ts'),
  join(repository, 'backend/scripts/day134-local-cleanup.ts'),
];
const uniqueEvidenceFiles = [...new Set(evidenceFiles.map((item) => resolve(item)))].sort();
const secretPatterns = [
  { name: 'jwt', regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  { name: 'supabase-secret', regex: /\bsb_secret_[A-Za-z0-9_-]{12,}\b/g },
  { name: 'service-role-assignment', regex: /SUPABASE_(?:SECRET_KEY|SERVICE_ROLE_KEY)\s*[:=]\s*["']?[^\s,"'}]+/g },
];
const secretMatches = [];
for (const path of uniqueEvidenceFiles.filter((item) => {
  const relativePath = relative(repository, item).replaceAll('\\', '/');
  return relativePath.startsWith('output-evidence/') || relativePath.startsWith('docs/qa/security/day134/');
})) {
  const bytes = readFileSync(path);
  if (bytes.includes(0)) continue;
  const text = bytes.toString('utf8');
  for (const pattern of secretPatterns) {
    const matches = text.match(pattern.regex) ?? [];
    if (matches.length > 0) secretMatches.push({ path: relative(repository, path).replaceAll('\\', '/'), pattern: pattern.name, count: matches.length });
  }
}
const secretScan = { schemaVersion: 1, verdict: secretMatches.length === 0 ? 'PASS' : 'FAIL', filesScanned: uniqueEvidenceFiles.length, matches: secretMatches };
writeFileSync(join(closureRoot, 'secret-scan.json'), `${JSON.stringify(secretScan, null, 2)}\n`);
if (secretMatches.length) fail('SECRET_SCAN_FAILED');

const acceptance = {
  schemaVersion: 1,
  gate: 'D134',
  verdict: 'PASS',
  requiredSkipped: 0,
  cases: [
    { id: 'D134-V01', verdict: 'PASS', proof: 'production-mode two-instance HTTP auth/tamper/replay/quota and side-effect readback' },
    { id: 'D134-V02', verdict: 'PASS', proof: 'two-client HTTP logout plus fresh Flutter live-backend integration' },
    { id: 'D134-V03', verdict: 'PASS', proof: 'fresh live Supabase private-media path and distributed quota boundary' },
    { id: 'D134-V04', verdict: 'PASS', proof: 'validator self-test plus state/environment cleanup readback' },
  ],
  requestBudget: { actual: snapshot.localMatrix.requestCount, maximum: 300 },
  storageFixtures: { authUsers: 1, objects: snapshot.mediaMatrix.ownedObjectKeys.length, maximumAuthUsers: 2, maximumObjects: 10 },
};
writeFileSync(join(closureRoot, 'acceptance-validation.json'), `${JSON.stringify(acceptance, null, 2)}\n`);
const cleanup = {
  schemaVersion: 1,
  verdict: 'PASS',
  local: snapshot.localEnvironmentCleanup.cleanup,
  localState: {
    fixtureUsersRemaining: snapshot.localStateCleanup.fixtureUsersRemaining,
    redisKeysRemaining: snapshot.localStateCleanup.redisKeysRemaining,
    applicationRowsRemaining: snapshot.localStateCleanup.applicationRowsRemaining.length,
  },
  cloud: {
    objectsRemovedAndDenied: snapshot.mediaCloudCleanup.objects.length,
    authUserRemovedAndDenied: true,
  },
  sourceFingerprint: snapshot.sourcePost.verdict,
};
writeFileSync(join(closureRoot, 'cleanup-provenance-validation.json'), `${JSON.stringify(cleanup, null, 2)}\n`);

const generated = [
  join(closureRoot, 'secret-scan.json'),
  join(closureRoot, 'acceptance-validation.json'),
  join(closureRoot, 'cleanup-provenance-validation.json'),
];
const manifestFiles = [...uniqueEvidenceFiles, ...generated].map((path) => {
  const content = readFileSync(path);
  return { path: relative(repository, path).replaceAll('\\', '/'), bytes: content.length, sha256: sha256(content) };
});
const manifest = { schemaVersion: 1, runId: closureRunId, capturedAt: new Date().toISOString(), files: manifestFiles };
writeFileSync(join(closureRoot, 'evidence-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ verdict: 'PASS', cases: acceptance.cases.length, files: manifestFiles.length, closureRoot: relative(repository, closureRoot).replaceAll('\\', '/') })}\n`);
