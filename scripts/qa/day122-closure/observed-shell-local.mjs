// Local-only regression receipts within the R15 envelope. Never dispatches Android.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';
import {ROOT,ref,read,inventory} from '../day113/reconcile.mjs';import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-command-observation',out=path.join(ROOT,rel);
const run='output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r15';
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const check=p=>assert.deepEqual(ref(p.path),p);const mode=process.argv[2];
if(mode==='prepare') {
 assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
 const contract=read(`${run}/contract.json`);assert(Date.now()<Date.parse(contract.deadline)-600000);
 const manifest=ref(`${run}/manifest.json`);read(manifest.path).artifacts.forEach(check);
 assert.equal(read(`${run}/cleanup.json`).decision,'PASS');
 fs.copyFileSync(path.join(ROOT,'scripts/qa/day122-closure/native-journey.mjs'),path.join(out,'native-journey.before.mjs'),fs.constants.COPYFILE_EXCL);
 write('contract',{at:new Date().toISOString(),deadline:contract.deadline,max_builds:0,max_boots:0,max_native_entries:0,max_model_api_calls:0,max_local_corrections:1,source_fingerprint:contract.source_fingerprint,original_gate:contract.original_gate,avd_config:contract.avd_config,run_manifest:manifest,rollback:ref(`${rel}/native-journey.before.mjs`),scope:'LOCAL_COMMAND_DIAGNOSTICS_ONLY_NO_NATIVE_RETRY'});
} else {
 const contract=read(`${rel}/contract.json`);assert(Date.now()<Date.parse(contract.deadline));assert(!fs.existsSync(path.join(out,'manifest.json')));check(contract.run_manifest);read(contract.run_manifest.path).artifacts.forEach(check);check(contract.original_gate);check(contract.avd_config);
 const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');const files=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));assert.equal(files.length,852);assert.equal(fingerprint(files),contract.source_fingerprint);
 if(['red','green','all'].includes(mode)) {
  const tests=mode==='all'?fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(n=>n.endsWith('.test.mjs')).map(n=>`scripts/qa/day122-closure/${n}`):['scripts/qa/day122-closure/observed-shell.test.mjs'];
  const args=['--test','--experimental-test-coverage',...(mode==='red'?['--test-name-pattern=timeout retains code']:[]),...tests];const env={...process.env};delete env.D122_MUTATE_COMMAND_DIAGNOSTICS;if(mode==='red')env.D122_MUTATE_COMMAND_DIAGNOSTICS='1';
  const r=spawnSync(process.execPath,args,{cwd:ROOT,env,encoding:'utf8',timeout:30000,windowsHide:true});for(const k of ['stdout','stderr'])fs.writeFileSync(path.join(out,`${mode}.${k}.log`),r[k]??'',{flag:'wx'});
  write(mode,{at:new Date().toISOString(),command:[process.execPath,...args],mutation:mode==='red',exit_code:r.status,error:r.error?.message??null,inputs:['observed-shell.mjs','observed-shell.test.mjs','native-journey.mjs'].map(n=>ref(`scripts/qa/day122-closure/${n}`))});
  assert.equal(r.status,mode==='red'?1:0);assert.match(r.stdout,mode==='red'?/timeout retains code/:/fail 0\b/);console.log(`${mode} exit=${r.status}`);
 } else if(mode==='seal') {
  assert.equal(read(`${rel}/red.json`).exit_code,1);for(const n of ['green','all']){const r=read(`${rel}/${n}.json`);assert.equal(r.exit_code,0);r.inputs.forEach(check);}
  for(const n of ['native-journey.mjs','observed-shell.mjs','observed-shell-local.mjs']){const r=spawnSync(process.execPath,['--check',`scripts/qa/day122-closure/${n}`],{encoding:'utf8',timeout:10000,windowsHide:true});assert.equal(r.status,0,r.stderr);}
  write('validation',{at:new Date().toISOString(),decision:'PASS_LOCAL_COMMAND_OBSERVATION_REGRESSION_ONLY',native_retest:'NOT_RUN',r15_native_result_unchanged:true,transport_timeout_resolved:false,production852_unchanged:true,gate_unchanged:true,apk_unchanged:ref(read(`${run}/apk.json`).apk.path),fullDay122Acceptance:false});
  const artifacts=fs.readdirSync(out).sort().map(n=>ref(`${rel}/${n}`));await new Promise(r=>setTimeout(r,250));artifacts.forEach(check);write('manifest',{at:new Date().toISOString(),artifacts,source_refs:['observed-shell.mjs','observed-shell.test.mjs','native-journey.mjs','observed-shell-local.mjs'].map(n=>ref(`scripts/qa/day122-closure/${n}`)),fullDay122Acceptance:false});console.log(JSON.stringify({manifest:ref(`${rel}/manifest.json`),artifacts:artifacts.length}));
 } else throw Error('prepare | red | green | all | seal');
}
