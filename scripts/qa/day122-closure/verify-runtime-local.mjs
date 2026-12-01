import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ROOT, ref, read, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {inspectApk, requiredRepoAssets} from './runtime-guards.mjs';
const rel = 'output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4';
const output = `${rel}/local/runtime-wiring-verification.json`;
assert(!fs.existsSync(path.join(ROOT, output)), 'Exclusive verification receipt');
const requirements = requiredRepoAssets(ROOT);
const historical = 'output-evidence/ui-v033-v034-runtime/day-122/onboarding-20261020-r3/instrumented.apk';
const historicalPin = ref(historical);
assert.equal(historicalPin.sha256, 'bc8694ab01638d055ad4f7c398319bbee494da88e02231b8056f1cdaa98828a1');
const positive = inspectApk(fs.readFileSync(path.join(ROOT, historical)), requirements);
const bad = `${rel}/device-canary/instrumented.apk`;
let rejected = null;
try { inspectApk(fs.readFileSync(path.join(ROOT, bad)), requirements); }
catch (error) {rejected = error.message;}
assert(rejected?.startsWith('Missing APK asset:'), 'Actual bad APK must reject on asset requirement');
const commands = [
  ['canary.mjs', ['run']], ['canary.mjs', ['pin']], ['canary.mjs', ['run-correction']],
  ['local.mjs', ['forbidden-build-probe', '0', 'build', 'apk', '--debug', '--no-pub']],
];
const stopped = commands.map(([script, args]) => {
  let code = 0, stdout = '', stderr = '';
  try {stdout = execFileSync(process.execPath, [`scripts/qa/day122-closure/${script}`, ...args],
    {cwd:ROOT, encoding:'utf8', timeout:10000, stdio:['ignore', 'pipe', 'pipe']});}
  catch (error) {code = error.status ?? -1; stdout = error.stdout ?? ''; stderr = error.stderr ?? '';}
  const name = `${script.replace('.mjs', '')}-${args[0]}`;
  for (const [kind, text] of [['stdout', stdout], ['stderr', stderr]]) {
    fs.writeFileSync(path.join(ROOT, rel, 'local', `${name}-stop.${kind}.log`), text, {flag:'wx'});
  }
  assert.equal(code, 1); assert(/correction.*exhausted|correction budget exhausted/i.test(stderr), 'Must stop on locked branch, before ADB/build');
  return {command:[process.execPath, script, ...args], exit_code:code, expected_exit_code:1,
    evidence:['stdout', 'stderr'].map(kind => ref(`${rel}/local/${name}-stop.${kind}.log`))};
});
const tests = [
  ['checkpoint-regression', ['--test', 'scripts/qa/day122-closure/checkpoint.test.mjs']],
  ['runtime-regression', ['--test', '--experimental-test-coverage', 'scripts/qa/day122-closure/runtime-guards.test.mjs']],
  ...['canary', 'local', 'runtime-guards', 'runtime-guards.test', 'local-runtime', 'verify-runtime-local']
    .map(name => [`syntax-${name}`, ['--check', `scripts/qa/day122-closure/${name}.mjs`]]),
].map(([name, args]) => {
  let exit = 0, stdout = '', stderr = '';
  try {stdout = execFileSync(process.execPath, args, {cwd:ROOT, encoding:'utf8', timeout:30000, stdio:['ignore', 'pipe', 'pipe']});}
  catch (error) {exit = error.status ?? -1; stdout = error.stdout ?? ''; stderr = error.stderr ?? '';}
  const paths = ['stdout', 'stderr'].map(kind => `${rel}/local/wiring-${name}.${kind}.log`);
  paths.forEach((file, index) => fs.writeFileSync(path.join(ROOT, file), [stdout, stderr][index], {flag:'wx'}));
  assert.equal(exit, 0, name);
  return {name, command:[process.execPath, ...args], exit_code:exit, evidence:paths.map(ref)};
});
const baseline = read(`${rel}/baseline.json`), all = inventory();
const originals = all.filter(file => baseline.source.some(pin => pin.path === file.path));
assert.equal(originals.length, 852); assert.equal(fingerprint(originals), baseline.source_fingerprint);
const added = all.filter(file => !baseline.source.some(pin => pin.path === file.path));
assert(added.every(file => file.path === 'mobile/test/qa/day122_closure_recipe_test.dart'));
assert(!fs.existsSync(path.join(ROOT, 'mobile/.day122-closure-flutter.lock')));
for (const name of ['sweep-complete-green', 'sweep-complete-analyze']) {
  const receipt = read(`${rel}/local/${name}.json`); assert.equal(receipt.exit_code, 0);
  receipt.inputs.forEach(pin => assert.deepEqual(ref(pin.path), pin, 'QA input drift since Flutter verification'));
}
const result = {at:new Date().toISOString(), scope:'LOCAL_ONLY_NOT_DAY122_ACCEPTANCE',
  packaging:{historical_apk:historicalPin, historical_positive:positive, bad_apk:ref(bad), bad_rejection:rejected},
  commands:stopped, tests, protected_source:{files:originals.length, fingerprint:fingerprint(originals), unchanged:true},
  inputs:['canary', 'local', 'runtime-guards', 'runtime-guards.test', 'local-runtime', 'verify-runtime-local']
    .map(name => ref(`scripts/qa/day122-closure/${name}.mjs`)),
  native_finalizer_revalidation:'NOT_RUN', new_visual_pass:0, day122:'BLOCKED', day123:'NOT_STARTED'};
fs.writeFileSync(path.join(ROOT, output), JSON.stringify(result, null, 2) + '\n', {flag:'wx'});
console.log(JSON.stringify({receipt:ref(output), historical_assets:positive.verified.length, stopped:stopped.length, tests:tests.length, day122:'BLOCKED'}));
