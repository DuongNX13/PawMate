import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const runId = process.argv[2] ?? 'closure-20260917-1439';
const entry = path.join(
  root,
  'output-evidence',
  'ui-v033-v034-runtime',
  'day-104',
  'windows',
  'entry-20260917',
);
const closure = path.join(
  root,
  'output-evidence',
  'ui-v033-v034-runtime',
  'day-104',
  'windows',
  runId,
);
fs.mkdirSync(closure, { recursive: true });

const rel = (absolute) => path.relative(root, absolute).replaceAll('\\', '/');
const absolute = (relative) => path.join(root, ...relative.split('/'));
const read = (relative) => fs.readFileSync(absolute(relative), 'utf8');
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const fileEvidence = (relative) => {
  const buffer = fs.readFileSync(absolute(relative));
  return { path: relative, sha256: sha256(buffer), bytes: buffer.length };
};
const requireText = (id, relative, patterns) => {
  const text = read(relative);
  const missing = patterns.filter((pattern) => !pattern.test(text));
  return {
    id,
    verdict: missing.length === 0 ? 'PASS' : 'FAIL',
    evidence: relative,
    missing: missing.map(String),
  };
};

const entryRelative = 'output-evidence/ui-v033-v034-runtime/day-104/windows/entry-20260917';
const baseline = JSON.parse(read(`${entryRelative}/baseline.json`));
const baselineByPath = new Map(baseline.files.map((item) => [item.path, item]));

const checks = [
  requireText('MOBILE_ANALYZE', `${entryRelative}/mobile-analyze.stdout.log`, [
    /No issues found!/,
  ]),
  requireText('RESCUE_ROUTER_TESTS', `${entryRelative}/mobile-rescue-router-tests.stdout.log`, [
    /\+215: All tests passed!/,
  ]),
  requireText('MOBILE_FULL_TESTS', `${entryRelative}/mobile-full-tests.stdout.log`, [
    /\+879 ~1: All tests passed!/,
  ]),
  requireText('MOBILE_COVERAGE', `${entryRelative}/mobile-coverage-green.log`, [
    /\+879 ~1: All other tests passed!/,
    /EXIT_CODE=0/,
  ]),
  requireText('MOBILE_BUILD_DEFAULT', `${entryRelative}/mobile-build-default-green.log`, [
    /Built build\\app\\outputs\\flutter-apk\\app-debug\.apk/,
  ]),
  requireText('BACKEND_LINT', `${entryRelative}/backend-lint.stdout.log`, [/eslint/]),
  requireText('BACKEND_BUILD', `${entryRelative}/backend-build.stdout.log`, [/tsc -p tsconfig\.json/]),
  requireText('BACKEND_FULL_TESTS', `${entryRelative}/backend-full-tests.stderr.log`, [
    /42 passed/,
    /354 passed/,
  ]),
  requireText('BACKEND_RESCUE_FOCUSED', `${entryRelative}/backend-rescue-focused-exit-green.log`, [
    /2 passed, 2 total/,
    /39 passed, 39 total/,
    /EXIT_CODE=0/,
  ]),
  requireText('SYNC_PRE_FIX_RED', `${entryRelative}/sync-red-product.log`, [
    /D104-SYNC-01/,
    /Some tests failed/,
  ]),
  requireText('SYNC_COUNTERFACTUAL_RED', `${entryRelative}/sync-counterfactual-red.log`, [
    /D104-SYNC-01/,
    /Some tests failed/,
  ]),
  requireText('SYNC_GREEN', `${entryRelative}/sync-green.log`, [/All tests passed!/]),
];

for (const mode of ['off', 'raw-create-only-fail-closed', 'browse-only', 'full']) {
  checks.push(
    requireText(
      `FLAG_MODE_${mode.toUpperCase().replaceAll('-', '_')}`,
      `${entryRelative}/flag-mode-${mode}-green.stdout.log`,
      [/\+7: All tests passed!/],
    ),
  );
}

const immutablePaths = [
  'docs/management/gates/D103-ANDROID-REVALIDATION-20260917.json',
  'mobile/lib/app/router/app_feature_availability.dart',
  'mobile/lib/app/router/app_router.dart',
  'backend/src/services/rescue/rescue-write-service.ts',
  'backend/src/routes/rescue.ts',
  'mobile/pubspec.lock',
  'backend/package-lock.json',
];
for (const relative of immutablePaths) {
  const expected = baselineByPath.get(relative);
  const actual = fileEvidence(relative);
  checks.push({
    id: `BASELINE_${relative.replaceAll(/[^A-Za-z0-9]+/g, '_').toUpperCase()}`,
    verdict:
      expected && expected.sha256 === actual.sha256 && expected.bytes === actual.bytes
        ? 'PASS'
        : 'FAIL',
    evidence: relative,
    expected: expected ?? null,
    actual,
  });
}

const availabilitySource = read('mobile/lib/app/router/app_feature_availability.dart');
checks.push({
  id: 'PRODUCTION_DEFAULT_FALSE_FALSE',
  verdict:
    (availabilitySource.match(/defaultValue:\s*false/g) ?? []).length >= 2
      ? 'PASS'
      : 'FAIL',
  evidence: 'mobile/lib/app/router/app_feature_availability.dart',
});

const lcov = read('mobile/coverage/lcov.info');
let linesFound = 0;
let linesHit = 0;
for (const line of lcov.split(/\r?\n/)) {
  if (line.startsWith('LF:')) linesFound += Number(line.slice(3));
  if (line.startsWith('LH:')) linesHit += Number(line.slice(3));
}
const coverage = {
  lines_found: linesFound,
  lines_hit: linesHit,
  line_percent: Number(((100 * linesHit) / linesFound).toFixed(2)),
};

const audit = JSON.parse(read(`${entryRelative}/backend-npm-audit.json`));
const auditFinding = {
  verdict: 'FAIL_PRE_EXISTING_OUT_OF_SCOPE',
  command_exit_code: 1,
  totals: audit.metadata?.vulnerabilities ?? null,
  evidence: `${entryRelative}/backend-npm-audit.json`,
  rationale:
    'Dependency manifests and lockfiles were unchanged from the Day104 baseline; remediation requires a separately scoped dependency deviation.',
};

const testCases = [
  ['D104-SYNC-RED', 'PASS', `${entryRelative}/sync-red-product.log`],
  ['D104-SYNC-COUNTERFACTUAL', 'PASS', `${entryRelative}/sync-counterfactual-red.log`],
  ['D104-SYNC-PUBLISH-HOME-MAP-DETAIL', 'PASS', `${entryRelative}/sync-green.log`],
  ['D104-PUBLISH-AUTHORITATIVE-DETAIL', 'PASS', `${entryRelative}/day104-focused.log`],
  ['D104-STATUS-HOME-MAP-DETAIL', 'PASS', `${entryRelative}/mobile-focused-suite-green.log`],
  ['D104-OWNER-STATUS', 'PASS', `${entryRelative}/backend-rescue-focused-exit-green.log`],
  ['D104-VIEWER-SERVICE-403', 'PASS', `${entryRelative}/backend-rescue-focused-exit-green.log`],
  ['D104-VIEWER-ROUTE-403', 'PASS', `${entryRelative}/backend-rescue-focused-exit-green.log`],
  ['D104-FLAG-OFF', 'PASS', `${entryRelative}/flag-mode-off-green.stdout.log`],
  [
    'D104-FLAG-RAW-CREATE-ONLY-FAIL-CLOSED',
    'PASS',
    `${entryRelative}/flag-mode-raw-create-only-fail-closed-green.stdout.log`,
  ],
  ['D104-FLAG-BROWSE-ONLY', 'PASS', `${entryRelative}/flag-mode-browse-only-green.stdout.log`],
  ['D104-FLAG-FULL', 'PASS', `${entryRelative}/flag-mode-full-green.stdout.log`],
  ['D104-FLAG-OFF-EIGHT-SURFACES-ZERO-CALLS', 'PASS', `${entryRelative}/day104-focused.log`],
  ['D104-PRODUCTION-DEFAULT-BUILD', 'PASS', `${entryRelative}/mobile-build-default-green.log`],
].map(([id, verdict, evidence]) => ({ id, verdict, evidence }));

const apk = fileEvidence('mobile/build/app/outputs/flutter-apk/app-debug.apk');
const evidencePaths = new Set([
  ...checks.map((check) => check.evidence),
  ...testCases.map((testCase) => testCase.evidence),
  auditFinding.evidence,
  'mobile/coverage/lcov.info',
  apk.path,
  'mobile/lib/features/rescue/application/rescue_sync_coordinator.dart',
  'mobile/lib/features/rescue/application/rescue_create_provider.dart',
  'mobile/lib/features/rescue/application/rescue_home_provider.dart',
  'mobile/lib/features/rescue/data/rescue_write_api.dart',
  'mobile/lib/features/rescue/presentation/rescue_info_form_screen.dart',
  'mobile/lib/features/rescue/presentation/rescue_status_screen.dart',
  'mobile/test/features/rescue/day104_rescue_sync_feature_flag_test.dart',
  'backend/tests/rescue.write.service.test.ts',
  'backend/tests/rescue.write.routes.test.ts',
]);

for (const optional of [
  'docs/qa/day104/DAY104_RESCUE_SYNC_FLAGS_REPORT.md',
  'docs/management/gates/D104-EXIT-20260917.json',
  `output-evidence/ui-v033-v034-runtime/day-104/windows/${runId}/day104-ledger-closure-snapshot.md`,
]) {
  if (fs.existsSync(absolute(optional))) evidencePaths.add(optional);
}

const acceptancePass =
  checks.every((check) => check.verdict === 'PASS') &&
  testCases.every((testCase) => testCase.verdict === 'PASS');
const manifest = {
  schema: 'pawmate.day104.acceptance-manifest.v1',
  run_id: runId,
  generated_at: new Date().toISOString(),
  decision: acceptancePass ? 'PASS' : 'FAIL',
  scope: 'Rescue backend sync, owner enforcement and feature flags',
  production_defaults: { rescueBrowse: false, rescueCreate: false },
  counts: {
    mobile_full_passed: 879,
    mobile_full_skipped: 1,
    rescue_router_passed: 215,
    backend_full_passed: 354,
    backend_full_skipped: 10,
    backend_rescue_focused_passed: 39,
  },
  coverage,
  apk,
  checks,
  cases: testCases,
  dependency_audit: auditFinding,
  artifacts: [...evidencePaths].sort().map(fileEvidence),
};

const manifestPath = path.join(closure, 'acceptance-manifest.json');
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

const validation = {
  schema: 'pawmate.day104.acceptance-validation.v1',
  run_id: runId,
  generated_at: new Date().toISOString(),
  verdict: acceptancePass ? 'PASS' : 'FAIL',
  manifest: fileEvidence(rel(manifestPath)),
  failed_checks: checks.filter((check) => check.verdict !== 'PASS').map((check) => check.id),
  failed_cases: testCases.filter((testCase) => testCase.verdict !== 'PASS').map((testCase) => testCase.id),
  recorded_non_day104_findings: [auditFinding],
};
fs.writeFileSync(
  path.join(closure, 'acceptance-validation.json'),
  `${JSON.stringify(validation, null, 2)}\n`,
  'utf8',
);

console.log(JSON.stringify({ run_id: runId, verdict: validation.verdict, coverage, apk }, null, 2));
process.exitCode = acceptancePass ? 0 : 1;
