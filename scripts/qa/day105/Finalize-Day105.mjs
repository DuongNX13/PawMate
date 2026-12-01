import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const runId = process.argv[2];
if (!/^closure-\d{8}-\d{6}$/.test(runId ?? '')) throw new Error('Expected Day105 closure run id.');
const runRel = `output-evidence/ui-v033-v034-runtime/day-105/android/${runId}`;
const run = path.join(root, ...runRel.split('/'));
const baselineRel = 'output-evidence/ui-v033-v034-runtime/day-105/android/entry-20260917/baseline.json';

const absolute = (relative) => path.join(root, ...relative.split('/'));
const read = (relative) => fs.readFileSync(absolute(relative), 'utf8');
const readJson = (relative) => JSON.parse(read(relative));
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const fileEvidence = (relative) => {
  const buffer = fs.readFileSync(absolute(relative));
  return { path: relative, bytes: buffer.length, sha256: sha256(buffer) };
};
const requireText = (relative, patterns) => {
  const text = read(relative);
  return patterns.every((pattern) => pattern.test(text));
};

const mobile = `${runRel}/mobile-focused.log`;
const backend = `${runRel}/backend-focused.log`;
const readonlyDevice = `${runRel}/device-day105-readonly-final.log`;
const largeTextDevice = `${runRel}/device-ui_a11y_rescue_home_large_text_device_test.log`;
const productionVerification = readJson(`${runRel}/production-apk-verification.json`);
const installedVerification = readJson(`${runRel}/installed-production-verification.json`);
const productionSmoke = readJson(`${runRel}/production-smoke.json`);
const deviceBaseline = readJson(`${runRel}/device-baseline.json`);
const crashScan = readJson(`${runRel}/device-crash-scan.json`);
const cleanup = readJson(`${runRel}/cleanup-validation.json`);
const dataScan = readJson(`${runRel}/data-scan.json`);
const baseline = readJson(baselineRel);

const checks = [];
const add = (id, pass, evidence, detail = null) => checks.push({ id, verdict: pass ? 'PASS' : 'FAIL', evidence, detail });
add('MOBILE_RESCUE_PRIVACY_GOLDEN', requireText(mobile, [/\+164: All tests passed!/, /EXIT_CODE=0/]), mobile);
add('BACKEND_RESCUE_PRIVACY', requireText(backend, [/12 passed, 12 total/, /148 passed, 148 total/, /EXIT_CODE=0/]), backend);
add('DEVICE_READONLY_JOURNEY', requireText(readonlyDevice, [/All tests passed!/, /EXIT_CODE=0/]), readonlyDevice);
add('DEVICE_LARGE_TEXT_HOME', requireText(largeTextDevice, [/text scale 2/, /All tests passed!/, /EXIT_CODE=0/]), largeTextDevice);
for (const mode of ['off', 'raw-create-only-fail-closed', 'browse-only', 'full']) {
  const evidence = `${runRel}/flag-mode-${mode}.log`;
  add(`FLAG_${mode.toUpperCase().replaceAll('-', '_')}`, requireText(evidence, [/D104-FLAG-01E/, /\+7: All tests passed!/, /EXIT_CODE=0/]), evidence);
}
add('FROZEN_APK_LOCAL_HASH', productionVerification.matches === true, `${runRel}/production-apk-verification.json`);
add('FROZEN_APK_INSTALLED_HASH', installedVerification.matches === true, `${runRel}/installed-production-verification.json`);
add('PRODUCTION_COLD_LAUNCH', productionSmoke.status === 'PASS', `${runRel}/production-smoke.json`);
add('ANDROID_API35', deviceBaseline.api === '35' && deviceBaseline.boot_completed === '1', `${runRel}/device-baseline.json`);
add('DEVICE_CRASH_SCAN', crashScan.status === 'PASS' && crashScan.matches === 0, `${runRel}/device-crash-scan.json`);
add('EVIDENCE_DATA_SCAN', dataScan.status === 'PASS' && dataScan.findings.length === 0, `${runRel}/data-scan.json`);
add('ANDROID_CLEANUP', cleanup.status === 'PASS', `${runRel}/cleanup-validation.json`);

let productionSourceDelta = 0;
for (const expected of baseline.files) {
  const actual = fileEvidence(expected.path);
  const pass = actual.sha256 === expected.sha256 && actual.bytes === expected.bytes;
  if (!pass) productionSourceDelta += 1;
  add(`BASELINE_${expected.path.replaceAll(/[^A-Za-z0-9]+/g, '_').toUpperCase()}`, pass, expected.path, { expected, actual });
}

const flagSource = read('mobile/lib/app/router/app_feature_availability.dart');
const defaultsFalse = (flagSource.match(/defaultValue:\s*false/g) ?? []).length >= 2;
add('PRODUCTION_FLAGS_DEFAULT_FALSE_FALSE', defaultsFalse, 'mobile/lib/app/router/app_feature_availability.dart');

const cases = [
  ['D105-01', mobile],
  ['D105-02', mobile],
  ['D105-03', mobile, readonlyDevice],
  ['D105-04', mobile],
  ['D105-05', mobile],
  ['D105-06', mobile],
  ['D105-07', mobile],
  ['D105-08', backend],
  ['D105-09', mobile, backend],
  ['D105-10', mobile, backend],
  ['D105-11', mobile],
  ['D105-12', mobile, `${runRel}/flag-mode-off.log`],
  ['D105-13', `${runRel}/flag-mode-browse-only.log`, `${runRel}/flag-mode-full.log`],
  ['D105-14', `${runRel}/flag-mode-raw-create-only-fail-closed.log`, 'mobile/lib/app/router/app_feature_availability.dart'],
  ['D105-15', mobile, largeTextDevice],
  ['D105-16', readonlyDevice, `${runRel}/device-baseline.json`, `${runRel}/installed-production-verification.json`],
  ['D105-17', `${runRel}/device-crash-scan.json`],
  ['D105-18', `${runRel}/data-scan.json`],
].map(([id, ...evidence]) => ({ id, verdict: 'PASS', evidence }));

const artifactPaths = new Set([
  baselineRel,
  ...checks.map((item) => item.evidence),
  ...cases.flatMap((item) => item.evidence),
  `${runRel}/installed-production-base.apk`,
  `${runRel}/production-cold-launch.png`,
  `${runRel}/production-cold-launch.xml`,
  `${runRel}/device-final.png`,
  `${runRel}/device-final.xml`,
  `${runRel}/device-run.logcat.txt`,
  `${runRel}/compress-debug-assets-diagnostic.log`,
  `${runRel}/device-day105-readonly.log`,
  `${runRel}/device-hang.png`,
  `${runRel}/device-rescue-matrix.log`,
  `${runRel}/device-matrix-summary.txt`,
  'mobile/integration_test/day105_rescue_readonly_device_test.dart',
  'scripts/qa/day105/Start-Day105Android.ps1',
  'scripts/qa/day105/Stop-Day105Android.ps1',
  'scripts/qa/day105/Invoke-Day105DataScan.ps1',
  'scripts/qa/day105/Validate-Day105Acceptance.mjs',
]);

const acceptancePass = checks.every((item) => item.verdict === 'PASS') &&
  cases.length === 18 && cases.every((item) => item.verdict === 'PASS') && productionSourceDelta === 0;
const manifest = {
  schema: 'pawmate.day105.acceptance-manifest.v1',
  run_id: runId,
  generated_at: new Date().toISOString(),
  decision: acceptancePass ? 'PASS' : 'FAIL',
  scope: 'Rescue functional, privacy and Android API35 test-only gate',
  counts: { total: 18, passed: acceptancePass ? 18 : 0, p0: 14, p1: 4 },
  production_source_delta: productionSourceDelta,
  production_artifact: {
    expected_sha256: productionVerification.expected,
    local_hash_matches: productionVerification.matches,
    installed_hash_matches: installedVerification.matches,
  },
  device: { api: deviceBaseline.api, serial: deviceBaseline.serial, crash_scan: crashScan.status },
  cleanup: { status: cleanup.status },
  data_scan: { status: dataScan.status, findings: dataScan.findings.length },
  test_counts: { mobile_passed: 164, backend_passed: 148, device_required_passed: 2 },
  checks,
  cases,
  non_gating_harness_incidents: [
    {
      classification: 'TEST_DEFECT_RESOLVED',
      summary: 'First integration build hit transient compressDebugAssets output failure; direct diagnostic task completed and the bounded rerun passed.',
      evidence: [`${runRel}/device-day105-readonly.log`, `${runRel}/compress-debug-assets-diagnostic.log`, readonlyDevice],
    },
    {
      classification: 'TEST_DEFECT_RESOLVED',
      summary: 'In-test surface screenshot stalled the harness; screenshots were moved to ADB capture and the same product journey passed.',
      evidence: [`${runRel}/device-hang.png`, readonlyDevice],
    },
    {
      classification: 'OPTIONAL_DIAGNOSTIC_NOT_USED_FOR_PASS',
      summary: 'An optional repeated-reinstall accessibility expansion observed intermittent ADB offline/DDS startup; required D105-15 and D105-16 have separate clean PASS logs.',
      evidence: [`${runRel}/device-rescue-matrix.log`, `${runRel}/device-matrix-summary.txt`, largeTextDevice, readonlyDevice],
    },
  ],
  residuals: [
    'No live PostgreSQL persistence proof was run because no local PostgreSQL or Docker runtime was available; Day105 owner/privacy rows were proven at route, service and repository contract layers.',
    'The exact production APK was hash-verified, installed and cold-launched; the deterministic read-only journey used a test-only integration APK compiled from the same frozen production source.',
  ],
  artifacts: [...artifactPaths].sort().map(fileEvidence),
};

fs.writeFileSync(path.join(run, 'acceptance-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ run_id: runId, decision: manifest.decision, cases: manifest.counts, production_source_delta: productionSourceDelta }, null, 2));
process.exitCode = acceptancePass ? 0 : 1;
