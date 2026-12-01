// Local diagnostics repair only. Never dispatches adb, builds, or native input.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {ROOT,ref,read,inventory} from '../day113/reconcile.mjs';import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261023-adb-observation',out=path.join(ROOT,rel);
const run='output-evidence/ui-v033-v034-runtime/day-122/closure-20261023-r17';
const resume=process.argv[2]==='resume-after-reporter-correction';
const check=p=>assert.deepEqual(ref(p.path),p);const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
assert(!fs.existsSync(path.join(out,'manifest.json')));assert(Date.now()<Date.parse(read(`${run}/contract.json`).deadline));
const historicalManifest=ref(`${run}/manifest.json`);read(historicalManifest.path).artifacts.forEach(check);
const contract=read(`${run}/contract.json`);check(contract.original_gate);check(contract.avd_config);
const old=read(`${run}/preflight.json`).inputs.find(p=>p.path==='scripts/qa/day122-closure/native-journey.mjs');assert(old);
// PowerShell's displayed raw source added two newline bytes. Keep that read as
// evidence, and save a separate byte-exact rollback only after its SHA matches.
const displayed=fs.readFileSync(path.join(out,'native-host-before.mjs'));
assert.equal(displayed.length,old.bytes+2);assert.equal(displayed.subarray(-2).toString(),'\n\n');
const exact=displayed.subarray(0,old.bytes);assert.equal(createHash('sha256').update(exact).digest('hex'),old.sha256);
if(resume)assert.deepEqual(fs.readFileSync(path.join(out,'native-host-exact.mjs')),exact);
else fs.writeFileSync(path.join(out,'native-host-exact.mjs'),exact,{flag:'wx'});
const sourceNames=['observed-shell.mjs','observed-adb.mjs','observed-adb.test.mjs','observed-adb-local.mjs','native-journey.mjs'];
const source_refs=sourceNames.map(n=>ref(`scripts/qa/day122-closure/${n}`));
const host=fs.readFileSync(path.join(ROOT,'scripts/qa/day122-closure/native-journey.mjs'),'utf8');
assert.equal((host.match(/execFileSync\(adb/g)??[]).length,1);assert(host.includes('observedAdb({args,options'));
for(const op of ["'push'","'install'","'exec-out'","'shell'"])assert(host.includes(op));
if(resume) {
 assert.equal(read(`${rel}/red.json`).exit_code,1);assert.match(fs.readFileSync(path.join(out,'red.stdout.log'),'utf8'),/fail 5\b/);
 write('reporter-correction',{at:new Date().toISOString(),classification:'TEST_DEFECT',first_failure:'Expected TAP not ok, but Node default reporter emitted fail 5; child RED exit1 was correct',correction:'Use explicit TAP for remaining runs; preserve RED without rerun or overwrite',previous_runner:read(`${rel}/contract.json`).source_refs.find(p=>p.path.endsWith('/observed-adb-local.mjs')),current_runner:ref('scripts/qa/day122-closure/observed-adb-local.mjs'),native_retry:false});
} else write('contract',{at:new Date().toISOString(),deadline:contract.deadline,scope:'LOCAL_ADB_DIAGNOSTICS_ONLY',max_builds:0,max_boots:0,max_native_entries:0,max_model_api_calls:0,run_manifest:historicalManifest,executed_host:old,rollback:ref(`${rel}/native-host-exact.mjs`),display_read:ref(`${rel}/native-host-before.mjs`),source_refs});
for(const mode of (resume?['green','all']:['red','green','all'])) {
 const tests=mode==='all'?fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(n=>n.endsWith('.test.mjs')).map(n=>`scripts/qa/day122-closure/${n}`):['scripts/qa/day122-closure/observed-adb.test.mjs'];
 const args=['--test','--test-reporter=tap','--experimental-test-coverage',...tests];const env={...process.env};delete env.D122_MUTATE_ADB_OBSERVATION;if(mode==='red')env.D122_MUTATE_ADB_OBSERVATION='1';
 const r=spawnSync(process.execPath,args,{cwd:ROOT,env,encoding:'utf8',timeout:30000,windowsHide:true});
 for(const k of ['stdout','stderr'])fs.writeFileSync(path.join(out,`${mode}.${k}.log`),r[k]??'',{flag:'wx'});
 write(mode,{at:new Date().toISOString(),command:[process.execPath,...args],mutation:mode==='red',exit_code:r.status,error:r.error?.message??null,source_refs});
 assert.equal(r.status,mode==='red'?1:0,r.stderr);assert.match(r.stdout,mode==='red'?/not ok/:/fail 0\b/);console.log(`${mode} exit=${r.status}`);
}
const syntax=sourceNames.map(n=>{const r=spawnSync(process.execPath,['--check',`scripts/qa/day122-closure/${n}`],{cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true});assert.equal(r.status,0,r.stderr);return {file:n,exit_code:r.status};});
source_refs.forEach(check);check(historicalManifest);read(historicalManifest.path).artifacts.forEach(check);
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');const source=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));assert.equal(source.length,852);assert.equal(fingerprint(source),contract.source_fingerprint);
write('validation',{at:new Date().toISOString(),decision:'PASS_LOCAL_ALL_ADB_OBSERVATION_REGRESSION_ONLY',source_refs,syntax,executed_host:old,rollback:ref(`${rel}/native-host-exact.mjs`),native_retest:'NOT_RUN',transport_timeout_resolved:false,production852_unchanged:true,gate_unchanged:true,r17_unchanged:true,fullDay122Acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED'});
const artifacts=fs.readdirSync(out).sort().map(n=>ref(`${rel}/${n}`));await new Promise(r=>setTimeout(r,250));artifacts.forEach(check);source_refs.forEach(check);
write('manifest',{at:new Date().toISOString(),artifacts,source_refs,fullDay122Acceptance:false});
console.log(JSON.stringify({manifest:ref(`${rel}/manifest.json`),artifacts:artifacts.length}));
