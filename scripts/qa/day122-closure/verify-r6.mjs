// R6 local readiness receipts. This is deliberately not an Android gate closer.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync, execFileSync} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';

const rel = 'output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r6';
const out = path.join(ROOT, rel);
const write = (name, value) => fs.writeFileSync(path.join(out, name),
  JSON.stringify(value, null, 2) + '\n', {flag: 'wx'});
const baseline = read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const pins = inventory();
const protectedFiles = pins.filter(pin => baseline.source.some(old => old.path === pin.path));
assert.equal(protectedFiles.length, 852);
assert.equal(fingerprint(protectedFiles), baseline.source_fingerprint);
assert(pins.filter(pin => !baseline.source.some(old => old.path === pin.path)).every(pin => [
  'mobile/test/qa/day122_closure_recipe_test.dart',
  'mobile/test/qa/day122_closure_journey_test.dart',
].includes(pin.path)), 'Unexpected protected-inventory additions');
assert(!fs.existsSync(path.join(ROOT, 'mobile/.day122-closure-flutter.lock')), 'Flutter writer still active');

function checkPin(pin) {
  assert.deepEqual(ref(pin.path), pin, `Artifact drift: ${pin.path}`);
}

function receipt(name, expected, signal) {
  const file = `${rel}/local/${name}.json`;
  const value = read(file);
  assert.equal(value.scope, 'LOCAL_QA_ONLY_NOT_TALKBACK_ACCEPTANCE');
  assert.equal(value.exit_code, expected);
  assert.equal(value.expected_exit_code, expected);
  assert.equal(value.error, null);
  assert.equal(value.native_dispatched, false);
  assert.equal(value.protected_fingerprint, baseline.source_fingerprint);
  assert(Date.parse(value.finished_at) > Date.parse(value.started_at));
  value.inputs.forEach(checkPin);
  value.logs.forEach(checkPin);
  const stdout = fs.readFileSync(path.join(ROOT, value.logs[0].path), 'utf8');
  assert(stdout.includes(signal), `Missing behavioral oracle: ${name}`);
  if (expected === 1) {
    assert(stdout.includes('+12 -2: Some tests failed.'), 'Only the two mutated cases may fail');
    assert(!stdout.includes('Compilation failed'), 'Compile failure is not a counterfactual');
  }
  return ref(file);
}

// Every current-input receipt uses the same final QA source, including the REDs.
const receipts = [
  receipt('seven-journeys-locked-selection-red', 1, 'Marker action must expose selected card'),
  receipt('seven-journeys-locked-pet-red', 1, "Actual: 'mochi'"),
  receipt('seven-journeys-locked-green', 0, '+22: All tests passed!'),
  receipt('seven-journeys-final-analyze-c1', 0, 'No issues found!'),
];
const r5Manifest = ref('output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r5/manifest.json');
assert.equal(r5Manifest.sha256, '9bf63466153b3a08823118ed45111a717743ae1316c33a546458a94d0f2913a4');
assert.equal(read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r5/runtime-result.json')
  .finalization.execution_status, 'FAIL', 'Preserve historical first failure');

if (process.argv[2] === 'seal') {
  const verification = read(`${rel}/local-verification.json`);
  assert.equal(verification.local_checks, 'PASS');
  verification.evidence.forEach(checkPin);
  verification.local_node_tests.inputs.forEach(checkPin);
  const docs = [
    'docs/qa/day122/DAY122_CLOSURE_R6_PROGRESS_20261021.md',
    'docs/goals/day122-android-closure/state.yaml',
    'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
    'scripts/qa/day122-closure/verify-r6.mjs',
  ].map(ref);
  const walk = directory => fs.readdirSync(directory, {withFileTypes: true})
    .flatMap(item => item.isDirectory() ? walk(path.join(directory, item.name)) : [path.join(directory, item.name)]);
  const files = walk(out).sort();
  const artifacts = files.map(ref);
  const secretPattern = /(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
  for (const file of files.filter(file => /\.(json|log|txt|md|info)$/.test(file))) {
    assert(!secretPattern.test(fs.readFileSync(file, 'utf8')), 'Potential credential: stop publication');
  }
  await new Promise(resolve => setTimeout(resolve, 200));
  artifacts.forEach(checkPin);
  write('manifest.json', {at: new Date().toISOString(), scope: 'R6_LOCAL_READINESS_ONLY',
    artifacts, outside_run_refs: docs, acceptance: 'BLOCKED', native_dispatched: false,
    writer_stability_checked: true, secret_scan: 'Bounded credential patterns only; not a full PII audit; no upload'});
  const manifest = ref(`${rel}/manifest.json`);
  write('publication-validation.json', {at: new Date().toISOString(), decision: 'PASS_LOCAL_MANIFEST_ONLY',
    manifest, artifacts: artifacts.length, docs: docs.length, acceptance: 'BLOCKED', day123: 'NOT_STARTED'});
  checkPin(manifest);
  console.log(JSON.stringify({local_manifest: 'PASS', artifacts: artifacts.length, acceptance: 'BLOCKED', manifest}));
} else {
  assert.equal(process.argv[2], undefined, 'Only default verification or seal allowed');
  assert(!fs.existsSync(path.join(out, 'local-verification.json')), 'Do not overwrite verification');
  const args = ['--experimental-test-coverage', '--test',
    'scripts/qa/day122-closure/checkpoint.test.mjs',
    'scripts/qa/day122-closure/runtime-guards.test.mjs',
    'scripts/qa/day122-closure/process-lifecycle.test.mjs'];
  const started = new Date().toISOString();
  const result = spawnSync(process.execPath, args, {cwd: ROOT, encoding: 'utf8', timeout: 30000, windowsHide: true});
  for (const stream of ['stdout', 'stderr']) {
    fs.writeFileSync(path.join(out, `local/regression-56.${stream}.log`), result[stream] ?? '', {flag: 'wx'});
  }
  const localNodeTests = {command: [process.execPath, ...args], started_at: started,
    finished_at: new Date().toISOString(), exit_code: result.status, error: result.error ? String(result.error) : null,
    inputs: ['checkpoint.mjs', 'checkpoint.test.mjs', 'runtime-guards.mjs', 'runtime-guards.test.mjs',
      'process-lifecycle.mjs', 'process-lifecycle.test.mjs'].map(file => ref(`scripts/qa/day122-closure/${file}`)),
    logs: ['stdout', 'stderr'].map(stream => ref(`${rel}/local/regression-56.${stream}.log`))};
  write('local/regression-56.json', localNodeTests);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /tests\s+56/);
  assert.match(result.stdout, /fail\s+0/);

  const lcov = `${rel}/local/coverage/lcov.info`;
  const lines = fs.readFileSync(path.join(ROOT, lcov), 'utf8').split(/\r?\n/);
  const sum = prefix => lines.filter(line => line.startsWith(prefix))
    .reduce((total, line) => total + Number(line.slice(prefix.length)), 0);
  const found = sum('LF:'), hit = sum('LH:');
  assert(found > 0 && hit > 0 && hit <= found);
  const devices = execFileSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',
    ['devices', '-l'], {encoding: 'utf8', timeout: 10000, windowsHide: true});
  assert(!/^emulator-5556\s/m.test(devices), 'Lane serial unexpectedly active');
  write('local/device-readback.json', {at: new Date().toISOString(), command: ['adb', 'devices', '-l'],
    stdout: devices, exit_code: 0, native_dispatched: false,
    cleanup_scope: 'No device or system settings changed by R6; not a new device cleanup claim'});
  write('local-verification.json', {at: new Date().toISOString(), local_checks: 'PASS', task: 'T003',
    task_status: 'IN_PROGRESS', acceptance: 'BLOCKED', day123: 'NOT_STARTED',
    protected_source: {files: 852, fingerprint: fingerprint(protectedFiles), unchanged: true},
    flutter: {journey_tests: 14, previous_recipe_tests: 8, combined_pass: 22, fail: 0, analyze: 'PASS',
      viewports: ['360x800', '430x932'], journey_font_scale: 1,
      counterfactuals: ['omitted marker selection', 'wrong selected pet'],
      coverage: {lines_found: found, lines_hit: hit, percent: 100 * hit / found,
        scope: 'Filtered production lib lines exercised by local tests; not full app or QA harness coverage'}},
    local_node_tests: {...localNodeTests, pass: 56, fail: 0,
      coverage_scope: 'Node built-in coverage table in retained stdout; not device evidence'},
    native_dispatched: false, r5_unchanged: r5Manifest,
    evidence: [...receipts, ref(lcov), ref(`${rel}/local/regression-56.json`), ...localNodeTests.logs,
      ref(`${rel}/local/device-readback.json`)],
    remaining: ['Native metrics/IME/Back and stage capture wiring', 'Artifact-linked collector/input/video readiness',
      '23 standard missing capture rows and 8 stress proofs', 'Severity triage of visual defects',
      '5 native permission cases', '7 genuine TalkBack journeys', 'Complete diagnostic intervals and final validators'],
    limitations: ['Widget tap/enterText/router pop are not native TalkBack/IME/system Back',
      'Synthetic API/auth/location/map fixtures are not cloud/GPS/network proof',
      'No new APK, build, image or visual/native acceptance result in R6',
      'No full app regression, dependency audit, release acceptance or independent review claim']});
  console.log(JSON.stringify({local: 'PASS', widget_tests: 22, node_tests: 56,
    source852: 'UNCHANGED', native_dispatched: false, acceptance: 'BLOCKED'}));
}
