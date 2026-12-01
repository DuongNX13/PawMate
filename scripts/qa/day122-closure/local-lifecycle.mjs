import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT, ref} from '../day113/reconcile.mjs';
const root='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r5';
const rel=`${root}/local`,out=path.join(ROOT,rel);
fs.mkdirSync(out,{recursive:true});
const first=JSON.parse(fs.readFileSync(path.join(ROOT,root,'runtime-result.json')));
assert.equal(first.checkpoints,3);assert.equal(first.exit_code,0);
assert(first.failure.includes("couldn't stat"));
assert(first.finalization.cleanup_steps.some(step=>step.name==='stop-driver'&&step.status==='FAIL'));
const inputs=['process-lifecycle.mjs','process-lifecycle.test.mjs','canary.mjs','runtime-guards.mjs']
 .map(file=>ref(`scripts/qa/day122-closure/${file}`));
for(const [name,env,expected,signal] of [
 ['post-ack-red',{D122_MUTATE_POST_ACK:'1'},1,'run-as: app removed after successful final ACK'],
 ['process-exit-red',{D122_MUTATE_EXIT_RACE:'1'},1,'taskkill: process 10580 not found'],
 ['lifecycle-green',{},0,null],
]){
 const args=['--test','scripts/qa/day122-closure/process-lifecycle.test.mjs'];
 const started=new Date().toISOString();
 const result=spawnSync(process.execPath,args,{cwd:ROOT,env:{...process.env,...env},encoding:'utf8',timeout:30000,windowsHide:true});
 fs.writeFileSync(path.join(out,`${name}.stdout.log`),result.stdout??'',{flag:'wx'});
 fs.writeFileSync(path.join(out,`${name}.stderr.log`),result.stderr??'',{flag:'wx'});
 const receipt={command:[process.execPath,...args],env,started_at:started,finished_at:new Date().toISOString(),
  exit_code:result.status,expected_exit_code:expected,inputs,first_failure:ref(`${root}/runtime-result.json`),
  evidence:[`${rel}/${name}.stdout.log`,`${rel}/${name}.stderr.log`].map(ref),
  proof:'LOCAL_CONTROLLED_COUNTERFACTUAL_ONLY; no new device run or retrospective r5 PASS'};
 fs.writeFileSync(path.join(out,`${name}.json`),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
 assert.equal(result.status,expected);
 if(signal)assert((result.stdout+result.stderr).includes(signal),'RED must fail for the recorded defect');
 console.log(JSON.stringify({name,exit:result.status,expected}));
}
const syntax=spawnSync(process.execPath,['--check','scripts/qa/day122-closure/canary.mjs'],{cwd:ROOT,encoding:'utf8',timeout:10000});
assert.equal(syntax.status,0,syntax.stderr);
console.log('Canary syntax exit0; first failure preserved; native corrected run NOT_RUN');
