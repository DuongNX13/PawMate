import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repository = resolve(scriptDirectory, '../../..');
const runId = 'd133-live-20260928-r2';
const runRoot = join(
  repository,
  'output-evidence/security/day133',
  runId,
);

const fail = (code) => {
  throw new Error(code);
};
const assert = (condition, code) => {
  if (!condition) fail(code);
};
const sha256 = (bytes) =>
  createHash('sha256').update(bytes).digest('hex');
const read = (path) => readFileSync(path);
const text = (path) => read(path).toString('utf8');
const json = (path) => JSON.parse(text(path));
const parsePrefixedJson = (path) => {
  const content = text(path);
  const payload = /^\{\r?\n\s*"runId"\s*:/m.exec(content);
  const start = payload?.index ?? -1;
  assert(start >= 0, `JSON_PAYLOAD_MISSING:${path}`);
  return JSON.parse(content.slice(start));
};
const requireFile = (path) => {
  assert(existsSync(path) && statSync(path).isFile(), `FILE_MISSING:${path}`);
};
const relativePath = (path) => relative(repository, path).replaceAll('\\', '/');
const reference = (path) => {
  requireFile(path);
  const bytes = read(path);
  return {
    path: relativePath(path),
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
};

const expectedHistorical = [
  {
    path: 'docs/management/gates/D132-SECURITY-EXIT-20260925.json',
    bytes: 5052,
    sha256: '3c4e9c0c3b9201ed1b387cf24e1c5dc2da20b867577747ad3584d3f312611a5e',
  },
  {
    path: 'docs/management/gates/D133-ENTRY-20260925.json',
    bytes: 2985,
    sha256: 'fd3536db7f64132c77a622135aed4526c73de6f113a541c7814ad76ddb84aaa4',
  },
  {
    path: 'docs/qa/security/day133/DAY133_DEC03_QUOTA_REQUEST_CONTRACT.md',
    bytes: 7205,
    sha256: '7c250a5bf923e37ec83daf0b9d0b9561555d44ea486e43a5ac2a8f255bbdb568',
  },
  {
    path: 'docs/qa/security/day133/DAY133_SESSION_STATE_CONTRACT.md',
    bytes: 1408,
    sha256: '013d455b19e63394ad8ea1e3fc96be7934823ebe2d450239ce46d8d86ac132ef',
  },
];

const evidencePaths = [
  'backend/src/app.ts',
  'backend/src/security/bounded-provider-operation.ts',
  'backend/src/security/distributed-action-quota.ts',
  'backend/src/security/quota-email-verification-gateway.ts',
  'backend/src/security/quota-store-error.ts',
  'backend/src/security/redis-action-quota-store.ts',
  'backend/src/repositories/redis-auth-session-store.ts',
  'backend/src/services/auth/auth-service.ts',
  'backend/src/integrations/oauth-verifier.ts',
  'backend/src/routes/auth.ts',
  'backend/src/routes/adoption.ts',
  'backend/src/routes/adoption-chat.ts',
  'backend/src/routes/rescue.ts',
  'backend/src/routes/vets.ts',
  'backend/tests/day133.action-quota.test.ts',
  'backend/tests/day133.auth-enumeration.test.ts',
  'backend/tests/day133.provider-timeout.test.ts',
  'backend/tests/day133.redis-action-quota-store.test.ts',
  'backend/tests/day133.route-quota.test.ts',
  'backend/tests/day133.session-race.test.ts',
  'backend/scripts/day133-auth-session-proof.ts',
  'backend/scripts/day133-redis-proof.ts',
  'mobile/lib/core/network/app_dio.dart',
  'mobile/lib/features/auth/data/auth_api.dart',
  'mobile/test/core/network/day133_bounded_retry_test.dart',
  'mobile/integration_test/day112_adoption_chat_preferences_device_test.dart',
  'mobile/integration_test/ui_a11y_adoption_request_chat_large_text_device_test.dart',
  'scripts/qa/day133/day133-controlled-counterfactual.mjs',
  'docs/qa/security/day133/DAY133_SCOPE_CORRECTION.md',
  'docs/qa/security/day133/DAY133_ACTION_QUOTA_MATRIX.md',
  'docs/qa/security/day133/DAY133_DEC03_QUOTA_REQUEST_CONTRACT.md',
  'docs/qa/security/day133/DAY133_SESSION_STATE_CONTRACT.md',
  `output-evidence/security/day133/${runId}/quota-proof.stdout.json`,
  `output-evidence/security/day133/${runId}/quota-proof.stderr.log`,
  `output-evidence/security/day133/${runId}/session-proof.stdout.json`,
  `output-evidence/security/day133/${runId}/session-proof.stderr.log`,
  `output-evidence/security/day133/${runId}/final-command-results.json`,
  `output-evidence/security/day133/${runId}/redis-cleanup-observation.json`,
  `output-evidence/security/day133/${runId}/final-gates/backend-lint.stdout.log`,
  `output-evidence/security/day133/${runId}/final-gates/backend-lint.stderr.log`,
  `output-evidence/security/day133/${runId}/final-gates/backend-build.stdout.log`,
  `output-evidence/security/day133/${runId}/final-gates/backend-build.stderr.log`,
  `output-evidence/security/day133/${runId}/final-gates/backend-prisma-validate.stdout.log`,
  `output-evidence/security/day133/${runId}/final-gates/backend-prisma-validate.stderr.log`,
  `output-evidence/security/day133/${runId}/final-gates/backend-audit.stdout.log`,
  `output-evidence/security/day133/${runId}/final-gates/backend-audit.stderr.log`,
  `output-evidence/security/day133/${runId}/final-gates/backend-test-coverage.stdout.log`,
  `output-evidence/security/day133/${runId}/final-gates/backend-test-coverage.stderr.log`,
  `output-evidence/security/day133/${runId}/final-gates/counterfactual-red.stdout.json`,
  `output-evidence/security/day133/${runId}/final-gates/counterfactual-red.stderr.log`,
  `output-evidence/security/day133/${runId}/final-gates/day133-focused-green.stdout.log`,
  `output-evidence/security/day133/${runId}/final-gates/day133-focused-green.stderr.log`,
  `output-evidence/security/day133/${runId}/final-gates/mobile-analyze.stdout.log`,
  `output-evidence/security/day133/${runId}/final-gates/mobile-analyze.stderr.log`,
  `output-evidence/security/day133/${runId}/final-gates/mobile-test.stdout.log`,
  `output-evidence/security/day133/${runId}/final-gates/mobile-test.stderr.log`,
  `output-evidence/security/day133/${runId}/final-gates/mobile-test-correction.stdout.log`,
  `output-evidence/security/day133/${runId}/final-gates/mobile-test-correction.stderr.log`,
  `output-evidence/security/day133/${runId}/final-gates/mobile-build-apk-debug-correction.stdout.log`,
  `output-evidence/security/day133/${runId}/final-gates/mobile-build-apk-debug-correction.stderr.log`,
  'mobile/build/app/outputs/flutter-apk/app-debug.apk',
];

const validateAcceptance = () => {
  const quota = parsePrefixedJson(join(runRoot, 'quota-proof.stdout.json'));
  const session = parsePrefixedJson(join(runRoot, 'session-proof.stdout.json'));
  const commands = json(join(runRoot, 'final-command-results.json'));
  const command = (id) => commands.commands.find((item) => item.id === id);
  const red = json(join(runRoot, 'final-gates/counterfactual-red.stdout.json'));
  const backendSummary = text(
    join(runRoot, 'final-gates/backend-test-coverage.stderr.log'),
  );
  const mobileSummary = text(
    join(runRoot, 'final-gates/mobile-test-correction.stdout.log'),
  );

  assert(quota.verdict === 'PASS', 'QUOTA_PROOF_NOT_PASS');
  assert(quota.redis?.pingA === 'PONG' && quota.redis?.pingB === 'PONG', 'REDIS_TWO_CLIENTS_MISSING');
  assert(quota.concurrent?.accepted === 3 && quota.concurrent?.rejected === 9, 'CONCURRENT_LIMIT_MISMATCH');
  assert(quota.accountRotation?.distinctAccountsAcceptedFromOneIp === 10 && quota.accountRotation?.eleventhRejectedByIp === true, 'ACCOUNT_ROTATION_NOT_BOUNDED');
  assert(quota.concurrentBytes?.accepted === 1 && quota.concurrentBytes?.rejected === 1, 'BYTE_RACE_NOT_BOUNDED');
  assert(quota.idempotency?.replayDidNotDoubleCharge === true, 'IDEMPOTENCY_DOUBLE_CHARGE');
  assert(quota.uploadConcurrency?.maximumOpenLeases === 3 && quota.uploadConcurrency?.fourthRejected === true && quota.uploadConcurrency?.releaseRecoveredCapacity === true, 'LEASE_BOUNDARY_MISMATCH');
  assert(quota.providerBudgetWarning?.emittedOnceAtPercent === 80 && quota.providerBudgetWarning?.nonSecret === true, 'PROVIDER_WARNING_MISMATCH');
  assert(quota.twoApiInstances?.firstTenStatus === 401 && quota.twoApiInstances?.eleventhStatus === 429 && Number(quota.twoApiInstances?.retryAfter) > 0, 'TWO_INSTANCE_BOUNDARY_MISMATCH');
  assert(quota.reset?.blockedRetryAfterSeconds === 2 && quota.reset?.recovered === true, 'RESET_RECOVERY_MISMATCH');
  assert(quota.identityLeakScan === 'PASS' && quota.outageFailClosed === 'PASS' && quota.recoveryAfterClientOutage === 'PASS', 'OUTAGE_OR_PRIVACY_MISMATCH');

  assert(session.verdict === 'PASS', 'SESSION_PROOF_NOT_PASS');
  assert(session.concurrentRefresh?.success === 1 && session.concurrentRefresh?.duplicateRejected === 1 && session.concurrentRefresh?.duplicateCode === 'AUTH_007' && session.concurrentRefresh?.winnerUsableAcrossInstance === true, 'SESSION_SINGLE_WINNER_MISMATCH');
  assert(session.delayedReplay?.code === 'AUTH_009' && session.delayedReplay?.allSessionsRevoked === true, 'SESSION_REPLAY_MISMATCH');
  assert(session.logout?.accessRejectedAcrossInstance === true, 'LOGOUT_REVOCATION_MISMATCH');

  assert(red.verdict === 'RED_DEFECT_REPRODUCED' && red.mutations?.perProcessQuotaInsteadOfDistributed?.defectReproduced === true && red.mutations?.providerCallWithoutDeadline?.defectReproduced === true, 'COUNTERFACTUAL_RED_MISSING');
  for (const id of ['backend-lint', 'backend-build', 'backend-prisma-validate', 'backend-audit-high', 'backend-test-coverage', 'day133-focused-green', 'mobile-analyze', 'mobile-test-correction', 'mobile-build-apk-debug-correction']) {
    assert(command(id)?.exitCode === 0, `COMMAND_NOT_GREEN:${id}`);
  }
  assert(command('day133-controlled-counterfactual-red')?.exitCode === 1 && command('day133-controlled-counterfactual-red')?.expectedExitCode === 1, 'RED_EXIT_MISMATCH');
  assert(command('mobile-test-first-attempt')?.exitCode === 1 && command('mobile-test-first-attempt')?.countedAsAcceptance === false, 'FIRST_FAILURE_NOT_PRESERVED');
  assert(/51 passed/.test(backendSummary) && /437 passed/.test(backendSummary) && /10 skipped/.test(backendSummary), 'BACKEND_REGRESSION_SUMMARY_MISMATCH');
  assert(/\+902 ~1: All tests passed!/.test(mobileSummary), 'MOBILE_REGRESSION_SUMMARY_MISMATCH');
  assert(text(join(runRoot, 'final-gates/mobile-analyze.stdout.log')).includes('No issues found!'), 'MOBILE_ANALYZE_MISMATCH');
  assert(text(join(runRoot, 'final-gates/backend-audit.stdout.log')).includes('found 0 vulnerabilities'), 'DEPENDENCY_AUDIT_MISMATCH');

  const apk = join(repository, commands.apk.path);
  const apkRef = reference(apk);
  assert(apkRef.bytes === commands.apk.bytes && apkRef.sha256 === commands.apk.sha256, 'APK_FINGERPRINT_MISMATCH');

  return {
    verdict: 'PASS',
    checks: ['D133-V01', 'D133-V02', 'D133-V03', 'D133-V04', 'MOBILE-RECOVERY', 'RED-GREEN', 'FULL-REGRESSION'],
    backend: { passed: 437, conditionalSkipped: 10, requiredSkipped: 0 },
    mobile: { passed: 902, conditionalSkipped: 1, requiredSkipped: 0 },
    apk: apkRef,
  };
};

const powershellSnapshot = () => {
  const command = [
    "$p=@(Get-CimInstance Win32_Process -Filter \"Name='redis-server.exe'\" -ErrorAction SilentlyContinue | Select-Object ProcessId,ExecutablePath,CreationDate,CommandLine)",
    "$l=@(Get-NetTCPConnection -State Listen -LocalPort 56381 -ErrorAction SilentlyContinue | Select-Object OwningProcess,LocalAddress,LocalPort)",
    '[pscustomobject]@{redisProcesses=$p;listeners=$l}|ConvertTo-Json -Depth 5 -Compress',
  ].join(';');
  const output = execFileSync(
    'powershell.exe',
    ['-NoProfile', '-Command', command],
    { encoding: 'utf8' },
  ).trim();
  return JSON.parse(output);
};

const validateCleanup = () => {
  const quota = parsePrefixedJson(join(runRoot, 'quota-proof.stdout.json'));
  const session = parsePrefixedJson(join(runRoot, 'session-proof.stdout.json'));
  const observation = json(join(runRoot, 'redis-cleanup-observation.json'));
  const live = powershellSnapshot();

  assert(quota.cleanup?.remainingKeys === 0, 'QUOTA_KEYS_REMAIN');
  assert(session.cleanup?.remaining === 0, 'SESSION_KEYS_REMAIN');
  assert(observation.verdict === 'PASS' && observation.beforeStop?.dbsize === 0 && observation.afterStop?.ownedPidStopped === true && observation.afterStop?.portClear === true && observation.afterStop?.redisProcessesRemaining === 0, 'RECORDED_CLEANUP_MISMATCH');
  assert(Array.isArray(live.redisProcesses) && live.redisProcesses.length === 0, 'REDIS_PROCESS_REMAINS');
  assert(Array.isArray(live.listeners) && live.listeners.length === 0, 'REDIS_PORT_REMAINS');

  for (const expected of expectedHistorical) {
    const actual = reference(join(repository, expected.path));
    assert(actual.bytes === expected.bytes && actual.sha256 === expected.sha256, `HISTORICAL_DRIFT:${expected.path}`);
  }

  const evidenceTextPaths = evidencePaths
    .filter((path) => path.startsWith('output-evidence/') && !path.endsWith('.apk'))
    .map((path) => join(repository, path));
  const forbidden = [
    /eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}/,
    /(?:service_role|refresh_token|access_token|client_secret)\s*[:=]\s*["']?[A-Za-z0-9._-]{12,}/i,
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  ];
  for (const path of evidenceTextPaths) {
    const content = text(path);
    assert(!forbidden.some((pattern) => pattern.test(content)), `SECRET_PATTERN:${relativePath(path)}`);
  }

  return {
    verdict: 'PASS',
    quotaKeysRemaining: 0,
    sessionKeysRemaining: 0,
    redisProcessesRemaining: 0,
    port56381Listeners: 0,
    historicalReferencesVerified: expectedHistorical.length,
    secretPatternsFound: 0,
  };
};

const validateReference = (candidate, actual) => {
  assert(candidate.path === actual.path, 'REFERENCE_PATH');
  assert(candidate.bytes === actual.bytes, 'REFERENCE_BYTES');
  assert(candidate.sha256 === actual.sha256, 'REFERENCE_HASH');
};

const runSelfTest = () => {
  const actual = { path: 'a', bytes: 1, sha256: 'a'.repeat(64) };
  validateReference({ ...actual }, actual);
  const rejected = [];
  for (const mutation of [
    { ...actual, path: 'b' },
    { ...actual, bytes: 2 },
    { ...actual, sha256: 'b'.repeat(64) },
  ]) {
    try {
      validateReference(mutation, actual);
    } catch {
      rejected.push(true);
    }
  }
  assert(rejected.length === 3, 'NEGATIVE_REFERENCE_FIXTURES_NOT_REJECTED');
  process.stdout.write(`${JSON.stringify({ verdict: 'PASS', positiveFixtures: 1, negativeFixturesRejected: 3 })}\n`);
};

if (process.argv.includes('--self-test')) {
  runSelfTest();
} else {
  const acceptancePath = join(runRoot, 'acceptance-validation.json');
  const cleanupPath = join(runRoot, 'cleanup-provenance-validation.json');
  const manifestPath = join(runRoot, 'evidence-manifest.json');
  let acceptance;
  let cleanup;
  try {
    acceptance = validateAcceptance();
  } catch (error) {
    acceptance = { verdict: 'FAIL', reason: error.message };
  }
  try {
    cleanup = validateCleanup();
  } catch (error) {
    cleanup = { verdict: 'FAIL', reason: error.message };
  }
  const capturedAt = new Date().toISOString();
  writeFileSync(acceptancePath, `${JSON.stringify({ schemaVersion: 1, runId, capturedAt, ...acceptance }, null, 2)}\n`);
  writeFileSync(cleanupPath, `${JSON.stringify({ schemaVersion: 1, runId, capturedAt, ...cleanup }, null, 2)}\n`);
  assert(acceptance.verdict === 'PASS', `ACCEPTANCE_${acceptance.reason ?? 'FAIL'}`);
  assert(cleanup.verdict === 'PASS', `CLEANUP_${cleanup.reason ?? 'FAIL'}`);

  const sources = evidencePaths.map((path) => reference(join(repository, path)));
  sources.push(reference(acceptancePath), reference(cleanupPath));
  const unique = new Set(sources.map((item) => item.path));
  assert(unique.size === sources.length, 'MANIFEST_DUPLICATE_PATH');
  const statusBytes = execFileSync('git', ['status', '--porcelain=v1', '-z'], {
    cwd: repository,
  });
  const manifest = {
    schemaVersion: 1,
    runId,
    capturedAt,
    gitHead: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repository, encoding: 'utf8' }).trim(),
    dirtyFingerprintSha256: sha256(statusBytes),
    files: sources,
  };
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify({ verdict: 'PASS', runId, acceptance: 'PASS', cleanup: 'PASS', manifestFiles: sources.length })}\n`);
}
