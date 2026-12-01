import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ROOT, ref} from '../day113/reconcile.mjs';
const rel = 'output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/local';
for (const [name, env, expected, symptom] of [
  ['apk-guard-red', {D122_MUTATE_APK_GUARD:'1'}, 1, 'Missing assets must block before install'],
  ['finalizer-guard-red', {D122_MUTATE_FINALIZER:'1'}, 1, 'taskkill exit128'],
  ['runtime-guards-green', {}, 0, null],
]) {
  assert(!fs.existsSync(path.join(ROOT, rel, `${name}.json`)), 'Never overwrite prior run');
  const args = ['--test', '--experimental-test-coverage', 'scripts/qa/day122-closure/runtime-guards.test.mjs'];
  const started = new Date().toISOString(); let stdout = '', stderr = '', code = 0;
  try { stdout = execFileSync(process.execPath, args, {cwd:ROOT, env:{...process.env, ...env}, encoding:'utf8', timeout:30000, stdio:['ignore', 'pipe', 'pipe']}); }
  catch (error) {stdout = error.stdout ?? ''; stderr = error.stderr ?? ''; code = error.status ?? -1;}
  for (const [suffix, text] of [['stdout.log', stdout], ['stderr.log', stderr]]) {
    fs.writeFileSync(path.join(ROOT, rel, `${name}.${suffix}`), text, {flag:'wx'});
  }
  const receipt = {started_at:started, finished_at:new Date().toISOString(), command:[process.execPath, ...args], env,
    exit_code:code, expected_exit_code:expected, inputs:['scripts/qa/day122-closure/runtime-guards.mjs', 'scripts/qa/day122-closure/runtime-guards.test.mjs'].map(ref),
    evidence:[`${rel}/${name}.stdout.log`, `${rel}/${name}.stderr.log`].map(ref),
    scope:'Local artifact/finalizer proof only. No new native execution or Day122 acceptance.'};
  fs.writeFileSync(path.join(ROOT, rel, `${name}.json`), JSON.stringify(receipt, null, 2) + '\n', {flag:'wx'});
  assert.equal(code, expected, name);
  if (symptom) assert(stdout.includes(symptom), 'RED must fail on intended symptom');
  console.log(JSON.stringify({name, exit_code:code, expected_exit_code:expected}));
}
