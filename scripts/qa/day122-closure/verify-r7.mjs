// Local stage wiring verification and immutable publication. Not a Day122 closer.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync, execFileSync} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {journeys, journeyPlan, validateStageMetadata} from './journey-contract.mjs';

const rel = 'output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r7';
const out = path.join(ROOT, rel);
const write = (name, value) => fs.writeFileSync(path.join(out, name),
  JSON.stringify(value, null, 2) + '\n', {flag: 'wx'});
assert(!fs.existsSync(path.join(out, 'manifest.json')), 'Sealed evidence is immutable');
const baseline = read(`${rel}/baseline.json`);
const original = read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const pins = inventory();
const protectedFiles = pins.filter(pin => original.source.some(old => old.path === pin.path));
assert.equal(protectedFiles.length, 852);
assert.equal(fingerprint(protectedFiles), baseline.protected_fingerprint);
assert(pins.filter(pin => !original.source.some(old => old.path === pin.path)).every(pin => [
  'mobile/test/qa/day122_closure_recipe_test.dart',
  'mobile/test/qa/day122_closure_journey_test.dart',
  'mobile/test/qa/day122_closure_stage_test.dart',
].includes(pin.path)), 'Unexpected inventory addition');
assert(!fs.existsSync(path.join(ROOT, 'mobile/.day122-closure-flutter.lock')), 'Flutter writer active');
const checkPin = pin => assert.deepEqual(ref(pin.path), pin, `Changed artifact ${pin.path}`);
baseline.historical_manifests.forEach(checkPin);
assert.equal(read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r5/runtime-result.json')
  .finalization.execution_status, 'FAIL');
assert.equal(baseline.native_dispatches, 0);

function checkReceipt(name, exit, signal) {
  const file = `${rel}/local/${name}.json`, receipt = read(file);
  assert.equal(receipt.exit_code, exit);
  assert.equal(receipt.expected_exit_code, exit);
  assert.equal(receipt.error, null);
  assert.equal(receipt.native_dispatched, false);
  assert.equal(receipt.protected_fingerprint, baseline.protected_fingerprint);
  receipt.inputs.forEach(checkPin); receipt.logs.forEach(checkPin);
  const stdout = fs.readFileSync(path.join(ROOT, receipt.logs[0].path), 'utf8');
  assert(stdout.includes(signal), `Behavioral oracle absent: ${name}`);
  assert(!stdout.includes('Compilation failed'));
  return {pin: ref(file), stdout};
}
const metricsRed = checkReceipt('stage-final-metrics-red', 1, '+3 -7: Some tests failed.');
assert.equal(metricsRed.stdout.split('Every journey must restore final metrics before actions').length - 1, 7);
const overlayRed = checkReceipt('stage-final-overlay-red', 1, '+8 -2: Some tests failed.');
assert(overlayRed.stdout.includes('review-list-scroll') && overlayRed.stdout.includes('reminder-create-sheet-viewport'));
const green = checkReceipt('final-combined-green', 0, '+32: All tests passed!');
const analyze = checkReceipt('final-analyze', 0, 'No issues found!');
const receipts = [metricsRed.pin, overlayRed.pin, green.pin, analyze.pin];
const suffix = process.argv[2] === 'final' || process.argv[2] === 'seal' ? '-c1' : '';

if (process.argv[2] === 'seal') {
  const verification = read(`${rel}/local-verification${suffix}.json`);
  assert.equal(verification.local_checks, 'PASS');
  assert.equal(verification.acceptance, 'BLOCKED');
  verification.evidence.forEach(checkPin);
  verification.node.inputs.forEach(checkPin);
  const docs = ['docs/qa/day122/DAY122_CLOSURE_R7_PROGRESS_20261021.md',
    'docs/goals/day122-android-closure/state.yaml',
    'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
    'scripts/qa/day122-closure/verify-r7.mjs'].map(ref);
  const walk = directory => fs.readdirSync(directory, {withFileTypes: true}).flatMap(item =>
    item.isDirectory() ? walk(path.join(directory, item.name)) : [path.join(directory, item.name)]);
  const files = walk(out).sort(), artifacts = files.map(ref);
  const secret = /(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
  for (const file of files.filter(file => /\.(json|log|txt|md|info)$/.test(file))) {
    assert(!secret.test(fs.readFileSync(file, 'utf8')), 'Potential secret: stop publication');
  }
  await new Promise(resolve => setTimeout(resolve, 200));
  artifacts.forEach(checkPin);
  write('manifest.json', {at: new Date().toISOString(), scope: 'R7_LOCAL_STAGE_WIRING_ONLY',
    artifacts, outside_run_refs: docs, acceptance: 'BLOCKED', native_dispatched: false,
    writer_stability_checked: true, secret_scan: 'Bounded credential patterns; not full PII audit; no upload'});
  const manifest = ref(`${rel}/manifest.json`);
  write('publication-validation.json', {at: new Date().toISOString(), decision: 'PASS_LOCAL_MANIFEST_ONLY',
    manifest, artifacts: artifacts.length, acceptance: 'BLOCKED', day123: 'NOT_STARTED'});
  checkPin(manifest);
  console.log(JSON.stringify({manifest, artifacts: artifacts.length, acceptance: 'BLOCKED'}));
} else {
  assert([undefined, 'final'].includes(process.argv[2]));
  assert(!fs.existsSync(path.join(out, `local-verification${suffix}.json`)), 'Do not overwrite verification');
  const stages = green.stdout.split(/\r?\n/).filter(line => line.startsWith('D122_STAGE '))
    .map(line => JSON.parse(line.slice('D122_STAGE '.length)));
  assert.equal(stages.length, 41, 'Require all real local stage callbacks, not only catalog rows');
  const fixtureId = '11111111-1111-4111-8111-111111111111';
  const metrics = {physical: [860, 1864], dpr: 2, padding: [0, 48, 0, 68],
    view_padding: [0, 48, 0, 68], view_insets: [0, 0, 0, 0]};
  for (const id of Object.keys(journeys)) {
    const actual = stages.filter(stage => stage.journey === id), plan = journeyPlan(id, fixtureId);
    assert.deepEqual(actual.map(value => value.stage), plan.map(value => value.stage));
    actual.forEach((value, index) => validateStageMetadata(value, plan[index], id, metrics));
  }
  write(`local/stage-catalog-validation${suffix}.json`, {at: new Date().toISOString(),
    decision: 'PASS_LOCAL_DART_HOST_CATALOG_PARITY', families: 7, checkpoints: stages.length,
    actual_callbacks: stages, fixture_id: fixtureId, metrics_scope: 'Local fixture; NOT Android readback',
    source: green.pin, talkback_acceptance: false, visual_review: 'NOT_RUN'});
  const tests = ['checkpoint.test.mjs', 'runtime-guards.test.mjs', 'process-lifecycle.test.mjs', 'journey-contract.test.mjs'];
  const args = ['--experimental-test-coverage', '--test', ...tests.map(file => `scripts/qa/day122-closure/${file}`)];
  const started = new Date().toISOString();
  const result = spawnSync(process.execPath, args, {cwd: ROOT, encoding: 'utf8', timeout: 30000, windowsHide: true});
  for (const stream of ['stdout', 'stderr']) fs.writeFileSync(path.join(out, `local/node-final${suffix}.${stream}.log`),
    result[stream] ?? '', {flag: 'wx'});
  const node = {command: [process.execPath, ...args], started_at: started, finished_at: new Date().toISOString(),
    exit_code: result.status, error: result.error ? String(result.error) : null,
    inputs: [...tests, 'checkpoint.mjs', 'runtime-guards.mjs', 'process-lifecycle.mjs', 'journey-contract.mjs']
      .map(file => ref(`scripts/qa/day122-closure/${file}`)),
    logs: ['stdout', 'stderr'].map(stream => ref(`${rel}/local/node-final${suffix}.${stream}.log`))};
  write(`local/node-final${suffix}.json`, node);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /tests\s+84/);
  assert.match(result.stdout, /fail\s+0/);
  const lcov = `${rel}/local/coverage/lcov.info`;
  const lines = fs.readFileSync(path.join(ROOT, lcov), 'utf8').split(/\r?\n/);
  const sum = prefix => lines.filter(line => line.startsWith(prefix))
    .reduce((total, line) => total + Number(line.slice(prefix.length)), 0);
  const found = sum('LF:'), hit = sum('LH:');
  assert(found > 0 && hit > 0 && hit <= found);
  const devices = execFileSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',
    ['devices', '-l'], {encoding: 'utf8', timeout: 10000, windowsHide: true});
  assert(!/^emulator-5556\s/m.test(devices), 'Unexpected active lane serial');
  write(`local/device-readback${suffix}.json`, {at: new Date().toISOString(), exit_code: 0, stdout: devices,
    command: ['adb', 'devices', '-l'], cleanup_scope: 'R7 made no device/settings changes; no new native cleanup claim'});
  if (!fs.existsSync(path.join(out, 'local/command-preflight-failure.json'))) write('local/command-preflight-failure.json', {observed_in_current_tool_output: true,
    command: 'node scripts/qa/day122-closure/local-journey.mjs stage-final-metrics-red ...',
    cwd: 'D:/My Playground/PawMate/mobile', exit_code: 1, classification: 'TEST_COMMAND_DEFECT',
    actual: 'MODULE_NOT_FOUND before runner or Flutter dispatch',
    correction: 'Same command from repository root; stage-final-metrics-red.json retains actual RED',
    exact_start_time: null, preserved_without_inventing_command_timestamp: true});
  write(`local-verification${suffix}.json`, {at: new Date().toISOString(), local_checks: 'PASS',
    acceptance: 'BLOCKED', day123: 'NOT_STARTED', task: 'T003', task_status: 'IN_PROGRESS',
    protected_source: {files: 852, fingerprint: fingerprint(protectedFiles), unchanged: true},
    flutter: {pass: 32, fail: 0, analyze: 'PASS', stage_checks: 41, stage_families: 7,
      counterfactuals: ['Skipped metric restoration: exactly 7 expected failures', 'Nullable overlay keys: exactly 2 expected failures'],
      coverage: {lines_found: found, lines_hit: hit, percent: 100 * hit / found,
        scope: 'Focused production lib coverage; NOT full app or QA integration module coverage'}},
    node: {...node, pass: 84, fail: 0, coverage_scope: 'Local imported Node modules; retained table; NOT native proof'},
    native_dispatches: 0, builds: 0, model_api_calls: 0,
    evidence: [...receipts, ref(`${rel}/local/stage-catalog-validation${suffix}.json`), ref(lcov),
      ref(`${rel}/local/node-final${suffix}.json`), ...node.logs, ref(`${rel}/local/device-readback${suffix}.json`)],
    historical_manifests: baseline.historical_manifests,
    remaining: ['Host execution adapter for new journey entry + independent device metrics readback',
      'Artifact-linked collector/input/video readiness; genuine native IME/system Back',
      '23 standard missing captures and eight stress dispositions', 'Visual-defect native severity triage',
      'Five native permission cases', 'Seven genuine TalkBack journeys',
      'Complete diagnostic intervals and final acceptance/provenance/cleanup validators'],
    limitations: ['32 local widget tests are not 7 genuine TalkBack journeys',
      'No new APK, emulator, native pixels or visual acceptance in R7',
      'No cloud, GPS/system permission or real network proof',
      'No full app regression/build/dependency audit/CI/independent review; no dependency or production changes']});
  console.log(JSON.stringify({local: 'PASS', flutter: 32, node: 84, stages: 41, source852: 'UNCHANGED', acceptance: 'BLOCKED'}));
}
