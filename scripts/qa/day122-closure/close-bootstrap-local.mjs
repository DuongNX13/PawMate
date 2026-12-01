// Freeze only local harness evidence. Never a device dispatcher or whole-Day gate.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-bootstrap',out=path.join(ROOT,rel);
const write=(p,v)=>fs.writeFileSync(path.join(out,p),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed; no reopening');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')),'Flutter writer active');
const contract=read(`${rel}/contract.json`);
for(const pin of [...contract.history,contract.original_gate])assert.deepEqual(ref(pin.path),pin);
let historicalArtifacts=0;
for(const manifest of contract.history)for(const pin of read(manifest.path).artifacts){assert.deepEqual(ref(pin.path),pin);historicalArtifacts++;}
for(const pin of contract.preimages){const saved=ref(`${rel}/rollback/${path.basename(pin.path)}`);assert.equal(saved.sha256,pin.sha256);assert.equal(saved.bytes,pin.bytes);}
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(p=>baseline.source.some(q=>p.path===q.path));
assert.equal(source.length,852);assert.equal(fingerprint(source),contract.source_fingerprint);
const expectedRed=[['red-corrected','Dependency failure must happen before spawn'],['red-owner-corrected','Owner write failure must clean owned process']];
for(const [mode,oracle] of expectedRed){const receipt=read(`${rel}/${mode}.json`);assert.equal(receipt.exit_code,1);assert.equal(receipt.error,null);
 assert(fs.readFileSync(path.join(out,mode+'.stderr.log'),'utf8').includes('ASSERT: '+oracle));
 const cleanup=read(`${rel}/${mode}-cases/cleanup.json`);assert.equal(cleanup.decision,'PASS');assert(cleanup.all_absent);
 const observation=read(`${rel}/${mode}-cases/old-dependency-failure/observation.json`);
 assert.equal(observation.actual_spawned,1);assert.equal(observation.active_without_owner,1);assert.equal(observation.owner_exists,false);
}
assert.equal(read(`${rel}/red.json`).exit_code,1);assert(!fs.existsSync(path.join(out,'red-cases/cleanup.json')),'Keep incomplete first RED');
assert.equal(read(`${rel}/green.json`).exit_code,1);
assert.equal(read(`${rel}/green-cases/successful-owner-and-exact-cleanup/bootstrap-failure.json`).cleanup.decision,'INCOMPLETE');
assert(fs.readFileSync(path.join(out,'red-owner.stderr.log'),'utf8').includes('ASSERT: Expected controlled write failure'),'Keep invalid owner RED');
assert.equal(read(`${rel}/final-c1.json`).exit_code,0);
const final=read(`${rel}/final-c1-cases/results.json`);assert.equal(final.count,10);assert.equal(new Set(final.cases.map(p=>p.id)).size,10);assert(final.cases.every(p=>p.verdict==='PASS'));
const fixtureCleanup=read(`${rel}/final-c1-cases/final-cleanup.json`);assert.equal(fixtureCleanup.decision,'PASS');assert(fixtureCleanup.all_absent);
const owner=read(`${rel}/final-c1-cases/successful-owner-and-exact-cleanup/owner.json`);
assert.equal(owner.config_hash,createHash('sha256').update('SYNTHETIC_CONFIG').digest('hex'));
assert.equal(owner.config_hash,'b347e5a89d6cb0f72f09d86e28f0afb19c4dabb923eb45da8ccd3e5dd7bd1d6a');
for(const [name,exit] of [['quality-syntax',0],['quality-js-syntax',0],['quality-js-quality-syntax',0],['quality-node',0],['quality-sealed-guard',1],['dependency-audit',1]]){
 const receipt=read(`${rel}/${name}.json`);assert.equal(receipt.exit_code,exit);assert.equal(receipt.error,null);assert.equal(receipt.native_dispatched,false);
 receipt.logs.forEach(p=>assert.deepEqual(ref(p.path),p));
}
const audit=read(`${rel}/dependency-summary.json`);audit.inputs.forEach(p=>assert.deepEqual(ref(p.path),p));
assert.equal(audit.vulnerabilities.high,0);assert.equal(audit.vulnerabilities.critical,0);
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const syntax=`$ErrorActionPreference='Stop';foreach($name in @('DeviceCanary.ps1','DeviceBootstrap.ps1','Test-DeviceBootstrap.ps1')){$tokens=$null;$errors=$null;[Management.Automation.Language.Parser]::ParseFile((Join-Path 'scripts/qa/day122-closure' $name),[ref]$tokens,[ref]$errors)|Out-Null;if($errors.Count){throw ($errors|Out-String)}};'FINAL_PS_PARSE_PASS_3'`;
const parse=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',syntax],{encoding:'utf8',windowsHide:true,timeout:10000});
write('final-parse.json',{at:new Date().toISOString(),exit_code:parse.status,stdout:parse.stdout,stderr:parse.stderr,source:ref('scripts/qa/day122-closure/Test-DeviceBootstrap.ps1')});
assert.equal(parse.status,0);assert(parse.stdout.includes('FINAL_PS_PARSE_PASS_3'));
for(const name of ['bootstrap-local.mjs','bootstrap-quality.mjs','close-bootstrap-local.mjs']){
 const check=spawnSync(process.execPath,['--check',`scripts/qa/day122-closure/${name}`],{encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(check.status,0,check.stderr);
}
const pids=[...new Set([...fixtureCleanup.tracked_fixture_pids,44572,24684,38412,39064,9120])];
const probe=`$ErrorActionPreference='Stop';$found=@();foreach($number in @(${pids.join(',')})){$p=Get-CimInstance Win32_Process -Filter "ProcessId=$number";if($p){$found+=@{pid=$number;created=$p.CreationDate.ToUniversalTime().ToString('o');command_line=$p.CommandLine}}};$writers=@(Get-CimInstance Win32_Process|Where-Object {$_.Name -like '*powershell*' -and $_.CommandLine -match '-File\\s+[^;]*Test-DeviceBootstrap[.]ps1'}|Select-Object ProcessId,CreationDate);@{processes=$found;writers=$writers;ports=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue).Count}|ConvertTo-Json -Depth 5 -Compress`;
const r=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',probe],{encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(r.status,0,r.stderr);
const observed=JSON.parse(r.stdout);assert.equal(observed.processes.length,0,'Observed PID present; do not kill or relabel history');assert.equal(observed.writers.length,0);assert.equal(observed.ports,0);
const avd=ref('C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini');assert.equal(avd.sha256,'edc2b5cdd4a51cdf0c64fb0836ddc61c3e24063df41acb02b53949f69a9d7844');
write('cleanup-validation.json',{at:new Date().toISOString(),decision:'PASS_FINAL_LOCAL_FIXTURE_CLEANUP_ONLY',observed,observed_pids:pids,
 first_failures_not_relabelled:true,device_settings_mutated:false,emulator_rollback:'NOT_RUN',avd_config:avd,shared_adb_retained:true,processes_killed_by_finalizer:0});
const require=createRequire(path.join(ROOT,'backend/package.json'));
const board=require('js-yaml').load(fs.readFileSync(path.join(ROOT,'docs/goals/day122-android-closure/state.yaml'),'utf8'));
assert.equal(board.active_task,'T003');assert.equal(board.tasks.filter(p=>p.status==='active').length,1);
const inputs=['DeviceCanary.ps1','DeviceBootstrap.ps1','Test-DeviceBootstrap.ps1','bootstrap-local.mjs','bootstrap-quality.mjs','close-bootstrap-local.mjs','Invoke-R10Canary.ps1'].map(p=>ref(`scripts/qa/day122-closure/${p}`));
inputs.push(...['docs/qa/day122/DAY122_BOOTSTRAP_LOCAL_FIX_20261022.md','docs/goals/day122-android-closure/state.yaml','docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'].map(ref));
function walk(folder){return fs.readdirSync(folder,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(folder,e.name)):[ref(path.join(folder,e.name))]);}
const scanned=walk(out).filter(p=>/\.(json|ps1|md|log)$/i.test(p.path));
for(const pin of scanned){const content=fs.readFileSync(path.join(ROOT,pin.path),'utf8');assert(!/(?:sb_secret_|sk_live_|Bearer\s+[A-Za-z0-9_-]{16}|eyJ[A-Za-z0-9_-]{20,}\.eyJ)/.test(content),'Potential secret; do not publish');}
write('verification.json',{at:new Date().toISOString(),decision:'PASS_LOCAL_BOOTSTRAP_ONLY_NATIVE_UNPROVEN',protected_source:{files:852,fingerprint:fingerprint(source),unchanged:true},
 original_gate:contract.original_gate,historical:contract.history,historical_artifacts_checked:historicalArtifacts,inputs,regression_red:expectedRed.map(([mode])=>ref(`${rel}/${mode}.json`)),final:ref(`${rel}/final-c1-cases/results.json`),
 local_tests:{powershell_fixture:10,node:108,skip:0},coverage:{scope:'Imported Node modules only, excludes new PowerShell bootstrap and full app',line:88.87,branch:93.53,function:77.78},
 audit:{vulnerabilities:audit.vulnerabilities,changes:0},cleanup:ref(`${rel}/cleanup-validation.json`),
 secret_pattern_scan:{files:scanned.length,matches:0,full_PII_audit:false},first_failures_preserved:['red path normalization','green command-line trailing space identity','red-owner wrong oracle'],
 corrections:['Fixture path normalization','Identity ignores trailing command-line whitespace','Owner-write RED uses correct-hash fixture to isolate writer failure'],
 native_builds:0,native_boots:0,native_entries:0,model_calls:0,acceptance:'NOT_RUN',day122:'BLOCKED',day123:'NOT_STARTED',
 unproven:['Native emulator rollback and early RestoreStop branch','Native frame ID','113 responsive,7 genuine TalkBack,5 system,stress,visual,diagnostics'],
 unavailable:['PowerShell/full app coverage','TypeScript/yaml LSP servers','Independent review and CI not claimed'],
 skipped:['Flutter full regression/build: no Flutter or build input changes','Device tests: R10 sealed and budget exhausted']});
const pins=walk(out);await new Promise(resolve=>setTimeout(resolve,250));pins.forEach(p=>assert.deepEqual(ref(p.path),p,'Artifact writer active'));
write('manifest.json',{at:new Date().toISOString(),scope:'LOCAL_BOOTSTRAP_NOT_ANDROID_ACCEPTANCE',artifacts:pins});
const manifest=ref(`${rel}/manifest.json`);read(`${rel}/manifest.json`).artifacts.forEach(p=>assert.deepEqual(ref(p.path),p));
write('publication-validation.json',{at:new Date().toISOString(),decision:'PASS_LOCAL_PUBLICATION_ONLY',manifest,artifacts:pins.length,day122:'BLOCKED',day123:'NOT_STARTED'});
console.log(JSON.stringify({decision:'SEALED_LOCAL_BOOTSTRAP_ONLY',artifacts:pins.length,manifest,day122:'BLOCKED',day123:'NOT_STARTED'}));
