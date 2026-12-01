// Finalize local monitor proof, never native/product acceptance.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261021-command-monitor',out=path.join(ROOT,rel);
const write=(name,data)=>fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed; do not reopen');
const contract=read(`${rel}/contract.json`);
const historic=[...contract.historical,...read('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261021-frame-identity/contract.json').historical_manifests];
historic.forEach(pin=>assert.deepEqual(ref(pin.path),pin));
assert.deepEqual(ref(contract.rollback.path),contract.rollback);
assert.equal(read(`${rel}/red-oracle.json`).pipe_outlives_root,false,'First fixture must remain non-reproduction');
const red=read(`${rel}/red-corrected-oracle.json`);assert.equal(red.pipe_outlives_root,true);assert(red.elapsed_ms>=3000);
assert.equal(read(`${rel}/red-corrected.json`).exit_code,1);
assert.equal(read(`${rel}/green.json`).exit_code,1,'Keep first capture failure');
assert.equal(read(`${rel}/green-inherit.json`).capture_flushed,false);
assert.equal(read(`${rel}/green-corrected.json`).exit_code,0);
const receipts=[];
for(const [name,exit] of [['syntax',0],['final',0],['sealed-guard',1],['node',0]]) {
 const receipt=read(`${rel}/quality-${name}.json`);assert.equal(receipt.exit_code,exit);assert.equal(receipt.error,null);
 for(const pin of [...receipt.inputs,...receipt.logs])assert.deepEqual(ref(pin.path),pin);
 assert.equal(receipt.native_dispatched,false);receipts.push(ref(`${rel}/quality-${name}.json`));
}
const cases=read(`${rel}/final-oracle.json`);assert.equal(cases.cases.length,5);assert(cases.fixture_descendant_absent);
for(const [name,classification,exit] of [['zero','PASS',0],['seven','COMMAND_FAILED',7],['inherit','PIPE_DRAIN_DEADLINE',0],['redirect','PIPE_DRAIN_DEADLINE',0],['hold','PROCESS_DEADLINE',null]]) {
 const item=read(`${rel}/final-${name}.json`);assert.equal(item.classification,classification);assert.equal(item.exit_code,exit);
 assert.equal(item.capture_flushed,true);assert.equal(item.failure,null);
 if(name==='hold')assert.equal(item.owned_root_stopped,true);
}
assert(read(`${rel}/immutable-artifacts-test.json`).existing_prefix_rejected);
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const owners=fs.readdirSync(out).filter(name=>name.endsWith('-child.json')).map(name=>read(`${rel}/${name}`));
const pids=[...new Set(owners.map(row=>row.pid))];
const command=`$ErrorActionPreference='Stop';$found=@();foreach($number in @(${pids.join(',')})){$p=Get-CimInstance Win32_Process -Filter "ProcessId=$number";if($p){$found+=@{pid=$number;created=$p.CreationDate.ToUniversalTime().ToString('o');command_line=$p.CommandLine}}};ConvertTo-Json -InputObject @($found) -Compress`;
const processes=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true,timeout:10000});
assert.equal(processes.status,0,processes.stderr);const remaining=JSON.parse(processes.stdout);assert.equal(remaining.length,0,'Fixture PID still present; do not terminate unrelated processes');
write('cleanup.json',{at:new Date().toISOString(),scope:'LOCAL_FIXTURE_ONLY',owner_receipts:owners,observed_pids:pids,remaining,
 device_settings_mutated:false,new_builds:0,new_boots:0,new_native_entries:0,model_calls:0,
 flutter_lock_absent:!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')),historical_cleanup:'R9 PASS and R8 INCONCLUSIVE unchanged'});
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')));
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(pin=>baseline.source.some(previous=>previous.path===pin.path));
assert.equal(source.length,852);assert.equal(fingerprint(source),contract.source.fingerprint);
const require=createRequire(path.join(ROOT,'backend/package.json'));
const board=require('js-yaml').load(fs.readFileSync(path.join(ROOT,'docs/goals/day122-android-closure/state.yaml'),'utf8'));
assert.equal(board.active_task,'T003');assert.equal(board.tasks.filter(task=>task.status==='active').length,1);
const audit=read(`${rel}/dependency-audit.json`);assert.equal(audit.exit_code,1);assert.equal(audit.vulnerabilities.high,0);assert.equal(audit.vulnerabilities.critical,0);
for(const pin of [...audit.inputs,...audit.logs])assert.deepEqual(ref(pin.path),pin);
function walk(folder){return fs.readdirSync(folder,{withFileTypes:true}).flatMap(entry=>{const target=path.join(folder,entry.name);return entry.isDirectory()?walk(target):[ref(target)];});}
const noSecrets=walk(out).filter(pin=>/\.(?:json|log|md|ps1)$/i.test(pin.path));
for(const pin of noSecrets){const content=fs.readFileSync(path.join(ROOT,pin.path),'utf8');assert(!/(?:sb_secret_|sk_live_|Bearer\s+[A-Za-z0-9_-]{16}|eyJ[A-Za-z0-9_-]{20,}\.eyJ)/.test(content),'Potential secret; do not share raw evidence');}
write('verification.json',{at:new Date().toISOString(),decision:'PASS_LOCAL_MONITOR_ONLY_NATIVE_UNPROVEN',
 protected_source:{files:852,fingerprint:fingerprint(source),unchanged:true},historical:historic,
 red:{exit:1,elapsed_ms:red.elapsed_ms,scope:'Actual pinned old Run with synthetic PowerShell child; not R9 replay'},
 corrected:ref(`${rel}/green-corrected.json`),final_cases:ref(`${rel}/final-oracle.json`),quality_receipts:receipts,
 node_tests:{pass:108,skip:0,coverage:{line:88.87,branch:93.53,function:77.78},scope:'Imported JS only; excludes PowerShell/CLR/full app'},
 dependency_audit:{exit:1,vulnerabilities:audit.vulnerabilities,changes:0},
 first_failures_retained:['Node fixture did not reproduce','CopyToAsync writer did not finish','Quality wrapper EEXIST retained in syntax.stdout.log'],
 cleanup:ref(`${rel}/cleanup.json`),secret_pattern_scan:{files:noSecrets.length,matches:0,not_a_full_PII_audit:true},
 inputs:['scripts/qa/day122-closure/CommandMonitor.ps1','scripts/qa/day122-closure/Invoke-R9Canary.ps1','scripts/qa/day122-closure/Test-CommandMonitor.ps1',
  'scripts/qa/day122-closure/command-monitor-local.mjs','scripts/qa/day122-closure/close-command-monitor-local.mjs',
  'docs/qa/day122/DAY122_COMMAND_MONITOR_DIAGNOSIS_20261021.md','docs/goals/day122-android-closure/state.yaml'].map(ref),
 native_builds:0,native_boots:0,native_entries:0,acceptance:'BLOCKED',day123:'NOT_STARTED',
 missing:['Actual R9 pipe handle owner unknown','Native frame ID proof','113 responsive, 7 genuine TalkBack, 5 system cases, visual/stress/diagnostics'],
 skipped:['Full Flutter/app build and regression: no Flutter source change and native budget exhausted','PowerShell/CLR coverage unavailable','Independent review/CI not claimed']});
const artifacts=walk(out);await new Promise(resolve=>setTimeout(resolve,250));artifacts.forEach(pin=>assert.deepEqual(ref(pin.path),pin,'Writer active'));
write('manifest.json',{at:new Date().toISOString(),scope:'LOCAL_PROCESS_MONITOR_NOT_ANDROID_ACCEPTANCE',artifacts});
read(`${rel}/manifest.json`).artifacts.forEach(pin=>assert.deepEqual(ref(pin.path),pin));
console.log(JSON.stringify({decision:'SEALED_LOCAL_MONITOR_ONLY',artifacts:artifacts.length,manifest:ref(`${rel}/manifest.json`),day122:'BLOCKED',day123:'NOT_STARTED'}));
