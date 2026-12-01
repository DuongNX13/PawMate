import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ROOT, ref} from '../day113/reconcile.mjs';
const rel = 'output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/local';
const out = path.join(ROOT, rel);
fs.mkdirSync(out, {recursive:true});
for (const [name, env, expected] of [
  ['guard-counterfactual-red', {D122_MUTATE_REPORT_GUARD:'1'}, 1],
  ['guard-green', {}, 0],
]) {
  const args = ['--test','scripts/qa/day122-closure/checkpoint.test.mjs'];
  const started = new Date().toISOString();
  let stdout='', stderr='', code=0;
  try { stdout=execFileSync(process.execPath,args,{cwd:ROOT,env:{...process.env,...env},encoding:'utf8',timeout:30000,stdio:['ignore','pipe','pipe']}); }
  catch(e) {stdout=e.stdout??'';stderr=e.stderr??'';code=e.status??-1;}
  fs.writeFileSync(path.join(out,`${name}.stdout.log`),stdout,{flag:'wx'});
  fs.writeFileSync(path.join(out,`${name}.stderr.log`),stderr,{flag:'wx'});
  const receipt = {command:[process.execPath,...args],env,started_at:started,finished_at:new Date().toISOString(),
    exit_code:code,expected_exit_code:expected,inputs:['scripts/qa/day122-closure/checkpoint.mjs','scripts/qa/day122-closure/checkpoint.test.mjs'].map(ref),
    evidence:[`${rel}/${name}.stdout.log`,`${rel}/${name}.stderr.log`].map(ref),scope:'Local validator proof only; no device/TalkBack acceptance'};
  fs.writeFileSync(path.join(out,`${name}.json`),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
  assert.equal(code,expected,name);
  if(expected===1) assert(stdout.includes('Old guard incorrectly accepts form capture'), 'RED must be the intended assertion');
  console.log(JSON.stringify({name,exit:code,expected}));
}
