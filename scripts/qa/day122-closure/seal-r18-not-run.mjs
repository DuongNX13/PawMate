// Closure-only: does not boot, build or dispatch; never upgrades NOT_RUN.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261028-r18',out=path.join(ROOT,rel);
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
assert(fs.existsSync(out));assert(!fs.existsSync(path.join(out,'manifest.json')));
for(const n of ['owner.json','bootstrap-intent.json','coordinator-owner.json','native-envelope-started.json'])assert(!fs.existsSync(path.join(out,n)),'Unexpected native dispatch');
assert(!fs.existsSync(path.join(out,'native')));assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')));
const failure={command:'node scripts/qa/day122-closure/launch-r18.mjs prepare',exit_code:1,
 error:'AssertionError: Date.now() < Date.parse(contract.deadline)-600000',
 location:'launch-r18.mjs:24:2',deadline:'2026-10-28T03:00:00Z',announced_started_at:'2026-10-28T02:30:00Z',
 command_wall_duration:'NOT_MEASURED; do not infer compute duration from elapsed conversation time',
 classification:'BUDGET_EXPIRED_PRE_NATIVE',builds:0,boots:0,native_entries:0,native_corrections:0};
write('first-failure',failure);
const tests=fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(n=>n.endsWith('.test.mjs')).map(n=>'scripts/qa/day122-closure/'+n);
const r=spawnSync(process.execPath,['--test','--test-reporter=tap','--experimental-test-coverage',...tests],{cwd:ROOT,encoding:'utf8',timeout:30000,windowsHide:true,maxBuffer:8e6});
for(const s of ['stdout','stderr'])fs.writeFileSync(path.join(out,'closure-node.'+s+'.log'),r[s]??'',{flag:'wx'});
write('closure-node',{exit_code:r.status,error:r.error?.message??null,tests,scope:'Closure-only local checks AFTER operational deadline; no device work'});
assert.equal(r.status,0);assert.match(r.stdout,/# fail 0\b/);
const syntax=[];
for(const n of ['native-journey.mjs','launch-r18.mjs','close-r18.mjs']){const x=spawnSync(process.execPath,['--check','scripts/qa/day122-closure/'+n],{encoding:'utf8',timeout:10000,windowsHide:true});syntax.push({file:n,exit_code:x.status,stdout:x.stdout,stderr:x.stderr});assert.equal(x.status,0);}
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const parse=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';foreach($n in @('Invoke-R18Batch.ps1','DeviceCanary.ps1')){$t=$null;$e=$null;[Management.Automation.Language.Parser]::ParseFile((Join-Path 'scripts/qa/day122-closure' $n),[ref]$t,[ref]$e)|Out-Null;if($e.Count){throw($e|Out-String)}};'PS_PARSE_PASS_2'"],{cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true});
write('closure-syntax',{node:syntax,powershell:{exit_code:parse.status,stdout:parse.stdout,stderr:parse.stderr}});assert.equal(parse.status,0);
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const sourceDrift=baseline.source.filter(p=>{try{return JSON.stringify(ref(p.path))!==JSON.stringify(p)}catch{return true}});
assert.equal(sourceDrift.length,0);assert.equal(baseline.source.length,852);
const old=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261023-r17/contract.json');
for(const p of [old.original_gate,old.avd_config])assert.deepEqual(ref(p.path),p);
const observation=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';$p=@(Get-CimInstance Win32_Process|Where-Object{$_.CommandLine -like '*launch-r18.mjs prepare*' -and $_.Name -eq 'node.exe'}|Select-Object ProcessId,CreationDate,CommandLine);$ports=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue);@{prepare_processes=$p;ports=$ports.Count}|ConvertTo-Json -Depth 4 -Compress"],{encoding:'utf8',windowsHide:true,timeout:10000});
assert.equal(observation.status,0);const observed=JSON.parse(observation.stdout);assert.equal(observed.ports,0);assert.equal(observed.prepare_processes.length,0);
const devices=spawnSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(devices.status,0);assert(!/^emulator-5556\s/m.test(devices.stdout));
write('cleanup-provenance-validation',{at:new Date().toISOString(),decision:'PASS_NO_R18_DEVICE_MUTATION',source852_unchanged:true,gate_unchanged:true,avd_config_unchanged:true,device_settings_restore:'NOT_APPLICABLE_NO_BOOT_NO_SETUP',no_native_dispatch:true,observed,devices:devices.stdout,shared_adb_retained:true,historical_cleanup_decisions:'UNCHANGED'});
write('acceptance-validation',{at:new Date().toISOString(),decision:'NOT_RUN_BUDGET_EXPIRED',journey:'TB-ADOPTION-CHAT',expected:7,checkpoints:0,builds:0,boots:0,native_entries:0,fullDay122Acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED',responsive_acceptance_delta:0,talkback_delta:0,system_delta:0,transport_timeout_resolved:false});
const controls=['native-journey.mjs','DeviceCanary.ps1','launch-r18.mjs','Invoke-R18Batch.ps1','close-r18.mjs','seal-r18-not-run.mjs'].map(n=>ref('scripts/qa/day122-closure/'+n));
const artifacts=fs.readdirSync(out).sort().map(n=>ref(rel+'/'+n));await new Promise(r=>setTimeout(r,250));artifacts.forEach(p=>assert.deepEqual(ref(p.path),p));
write('manifest',{at:new Date().toISOString(),artifacts,controls,fullDay122Acceptance:false,writer_stability_checked:true,scope:'R18 never reached device; local closure evidence only'});
write('publication-validation',{at:new Date().toISOString(),decision:'PASS_R18_NOT_RUN_PUBLICATION_ONLY',manifest:ref(rel+'/manifest.json'),artifacts:artifacts.length,fullDay122Acceptance:false});
console.log(JSON.stringify({decision:'NOT_RUN_BUDGET_EXPIRED',local_tests:r.stdout.match(/# tests (\d+)/)?.[1],manifest:ref(rel+'/manifest.json'),source852_unchanged:true,device_started:false}));

