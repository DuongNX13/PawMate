// Bounded local QA only. Never dispatches an emulator or resets r4/r5 budgets.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {finishWritable} from './process-lifecycle.mjs';

const [name, expected, ...args] = process.argv.slice(2);
assert(/^[a-z0-9-]+$/.test(name));
assert(['0', '1'].includes(expected));
assert(['test', 'analyze'].includes(args[0]), 'No builds or native retry');
assert(args.every(a => /^[a-zA-Z0-9_./=:-]+$/.test(a)));
const tranche = process.env.D122_LOCAL_TRANCHE ?? 'r6';
assert(['r6', 'r7', 'r8', 'r9'].includes(tranche), 'Explicit local tranche required');
const runRoot = `output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-${tranche}`;
assert(!fs.existsSync(path.join(ROOT, runRoot, 'manifest.json')), 'Sealed local evidence is immutable');
if (tranche === 'r7') assert(fs.existsSync(path.join(ROOT, runRoot, 'baseline.json')), 'R7 baseline required');
if (tranche === 'r8') assert(fs.existsSync(path.join(ROOT, runRoot, 'contract.json')), 'R8 contract required');
if (tranche === 'r9') assert(fs.existsSync(path.join(ROOT, runRoot, 'contract.json')), 'R9 local contract required');
const out = path.join(ROOT, runRoot, 'local');
fs.mkdirSync(out, {recursive: true});
const receipt = path.join(out, `${name}.json`);
assert(!fs.existsSync(receipt), 'Do not overwrite a previous attempt');
const baseline = read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
function checkProtected() {
  const files = inventory();
  const additions = files.filter(x => !baseline.source.some(y => y.path === x.path));
  assert(additions.every(x => [
    'mobile/test/qa/day122_closure_recipe_test.dart',
    'mobile/test/qa/day122_closure_journey_test.dart',
    ...(['r7', 'r8', 'r9'].includes(tranche) ? ['mobile/test/qa/day122_closure_stage_test.dart'] : []),
  ].includes(x.path)), 'Unexpected inventory addition');
  assert.equal(fingerprint(files.filter(x => baseline.source.some(y => y.path === x.path))),
    baseline.source_fingerprint, 'Protected baseline changed');
}
checkProtected();
const lock = path.join(ROOT, 'mobile/.day122-closure-flutter.lock');
const fd = fs.openSync(lock, 'wx');
fs.writeFileSync(fd, JSON.stringify({pid: process.pid, at: new Date().toISOString(), name}));
const inputs = [
  'mobile/integration_test/day122_closure_journeys.dart',
  'mobile/test/qa/day122_closure_journey_test.dart',
  'scripts/qa/day122-closure/local-journey.mjs',
  ...(['r7', 'r8', 'r9'].includes(tranche) ? [
    'mobile/integration_test/day122_closure_stages.dart',
    'mobile/integration_test/day122_closure_journey_native_test.dart',
    'mobile/integration_test/day122_closure_checkpoint.dart',
    'mobile/test/qa/day122_closure_stage_test.dart',
  ] : []),
].map(ref);
const started = new Date().toISOString();
let exitCode, error;
try {
  const stdout = fs.createWriteStream(path.join(out, `${name}.stdout.log`), {flags: 'wx'});
  const stderr = fs.createWriteStream(path.join(out, `${name}.stderr.log`), {flags: 'wx'});
  const child = spawn('cmd.exe', ['/d', '/s', '/c',
    `D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`], {
    cwd: path.join(ROOT, 'mobile'), windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  // Keep streams open until the child's close event: exit can precede pipe EOF.
  child.stdout.pipe(stdout, {end: false});
  child.stderr.pipe(stderr, {end: false});
  exitCode = await new Promise((resolve, reject) => {
    child.once('error', reject); child.once('close', resolve);
  });
  await Promise.all([finishWritable(stdout), finishWritable(stderr)]);
  checkProtected();
  assert.equal(exitCode, Number(expected), 'Unexpected local command exit');
} catch (failure) {
  error = String(failure.stack ?? failure);
} finally {
  fs.writeFileSync(receipt, JSON.stringify({
    scope: 'LOCAL_QA_ONLY_NOT_TALKBACK_ACCEPTANCE', command: ['flutter', ...args],
    started_at: started, finished_at: new Date().toISOString(),
    exit_code: exitCode ?? null, expected_exit_code: Number(expected), inputs,
    protected_fingerprint: baseline.source_fingerprint, error: error ?? null,
    native_dispatched: false, day122: 'BLOCKED', day123: 'NOT_STARTED',
    logs: ['stdout', 'stderr'].map(s => ref(path.join(out, `${name}.${s}.log`))),
  }, null, 2) + '\n', {flag: 'wx'});
  fs.closeSync(fd); fs.unlinkSync(lock);
}
if (error) throw new Error(error);
console.log(JSON.stringify({name, exitCode, expected: Number(expected), receipt}));
