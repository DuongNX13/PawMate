// Successor batch: existing APK and recipes only; no TalkBack acceptance.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {inspectApk,requiredRepoAssets} from './runtime-guards.mjs';
import {journeyPlan} from './journey-contract.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r12',out=path.join(ROOT,rel);
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const write=(name,value)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const check=p=>assert.deepEqual(ref(p.path),p);
if(process.argv[2]==='prepare') {
 assert(!fs.existsSync(out));fs.mkdirSync(path.join(out,'rollback'),{recursive:true});
 const started_at='2026-10-22T04:30:00.000Z',deadline='2026-10-22T05:05:00.000Z';
 assert(Date.now()<Date.parse(deadline)-600000);
 const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
 const source=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));assert.equal(source.length,852);assert.equal(fingerprint(source),baseline.source_fingerprint);
 const historical=['closure-20261022-r11','closure-20261021-r10','diagnostic-20261022-bootstrap'].map(n=>ref(`output-evidence/ui-v033-v034-runtime/day-122/${n}/manifest.json`));
 historical.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});
 const apk=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r11/apk.json');check(apk.apk);apk.inputs.forEach(check);
 const packaging=inspectApk(fs.readFileSync(path.join(ROOT,apk.apk.path)),requiredRepoAssets(ROOT));
 const preimages=['DeviceCanary.ps1','native-journey.mjs'].map(n=>ref(`scripts/qa/day122-closure/${n}`));
 for(const p of preimages)fs.copyFileSync(path.join(ROOT,p.path),path.join(out,'rollback',path.basename(p.path)),fs.constants.COPYFILE_EXCL);
 const journeys=['TB-AUTH','TB-VET','TB-HEALTH','TB-NOTIFICATIONS','TB-RESCUE','TB-ADOPTION-CHAT'];
 const queue=journeys.map(journey=>({journey,width:360,height:800,stages:journeyPlan(journey,'11111111-1111-4111-8111-111111111111')}));
 write('contract',{at:new Date().toISOString(),scope:'NATIVE_RENDER_WIDGET_ACTION_REHEARSAL_NOT_TALKBACK',source_fingerprint:fingerprint(source),historical,
 original_gate:ref('docs/management/gates/D122-EXIT-20261020.json'),avd_config:ref('C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'),preimages,
 max_builds:0,max_boots:1,max_native_entries:6,max_native_corrections:0,queue,
 allowlist:['QA runner/adapter','R12 evidence/report/board/ledger/checkpoint'],rollback:'Captured settings/display restore+readback; exact owned5556 shutdown. Read-only AVD, no snapshot/shared ADB kill.',day122:'BLOCKED',day123:'NOT_STARTED'});
 write('native-authority',{authorized:true,human_request:'tiếp tục',basis:'Continue missing native-render stages after sealed R11; new successor, not retry old Home-Pet canary',started_at,deadline,
 max_total_minutes:35,max_builds:0,max_boots:1,max_native_entries:6,max_native_corrections:0,max_model_api_calls:0,journeys,viewport:[360,800],serial:'emulator-5556',production_changes:false,
 stop:'First failure; no native correction/retry; no new stage inside10min cleanup reserve'});
 write('apk',{...apk,reuse:{from:'closure-20261022-r11',inputs_revalidated:apk.inputs.length,new_builds:0},packaging});
 console.log(JSON.stringify({prepared:true,deadline,queue:queue.map(q=>[q.journey,q.stages.length]),assets:packaging.verified.length,inputs:apk.inputs.length}));
} else if(process.argv[2]==='run') {
 assert(!fs.existsSync(path.join(out,'manifest.json')));assert(!fs.existsSync(path.join(out,'coordinator-owner.json')));
 const authority=read(`${rel}/native-authority.json`);assert(Date.now()<Date.parse(authority.deadline)-600000);
 assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')));
 const apk=read(`${rel}/apk.json`);check(apk.apk);apk.inputs.forEach(check);
 const files=['Invoke-R12Batch.ps1','DeviceCanary.ps1','DeviceBootstrap.ps1','CommandMonitor.ps1'];
 const command=`$ErrorActionPreference='Stop';foreach($name in @(${files.map(n=>`'${n}'`).join(',')})){$t=$null;$e=$null;[Management.Automation.Language.Parser]::ParseFile((Join-Path 'scripts/qa/day122-closure' $name),[ref]$t,[ref]$e)|Out-Null;if($e.Count){throw($e|Out-String)}};'PS_PARSE_PASS_4'`;
 const syntax=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',timeout:10000,windowsHide:true});write('syntax',{exit_code:syntax.status,stdout:syntax.stdout,stderr:syntax.stderr});assert.equal(syntax.status,0);
 const nodeCheck=spawnSync(process.execPath,['--check','scripts/qa/day122-closure/native-journey.mjs'],{encoding:'utf8',timeout:5000});assert.equal(nodeCheck.status,0);
 const before=spawnSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',timeout:10000,windowsHide:true});
 write('devices-before',{exit_code:before.status,stdout:before.stdout,stderr:before.stderr});assert.equal(before.status,0);assert(!/^emulator-5556\s/m.test(before.stdout));
 const contract=read(`${rel}/contract.json`);check(contract.avd_config);contract.historical.forEach(check);check(contract.original_gate);
 write('preflight',{at:new Date().toISOString(),inputs:[...files,'native-journey.mjs','launch-r12.mjs','journey-contract.mjs','frame-contract.mjs','native-metrics.mjs'].map(n=>ref(`scripts/qa/day122-closure/${n}`))});
 const stdout=fs.openSync(path.join(out,'coordinator.stdout.log'),'wx'),stderr=fs.openSync(path.join(out,'coordinator.stderr.log'),'wx');
 const args=['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/Invoke-R12Batch.ps1'];
 const child=spawn(ps,args,{cwd:ROOT,windowsHide:true,stdio:['ignore',stdout,stderr]});
 const probe=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${child.pid}';if($p){@{pid=$p.ProcessId;created=$p.CreationDate.ToUniversalTime().ToString('o');executable=$p.ExecutablePath;command_line=$p.CommandLine}|ConvertTo-Json -Compress}`],{encoding:'utf8',timeout:5000,windowsHide:true});
 assert.equal(probe.status,0);write('coordinator-owner',JSON.parse(probe.stdout));console.log(JSON.stringify({phase:'COORDINATOR_STARTED',pid:child.pid,deadline:authority.deadline}));
 const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});fs.closeSync(stdout);fs.closeSync(stderr);
 write('coordinator',{at:new Date().toISOString(),exit_code:code,pid:child.pid,logs:[ref(`${rel}/coordinator.stdout.log`),ref(`${rel}/coordinator.stderr.log`)]});
 console.log(JSON.stringify({phase:'COORDINATOR_EXIT',exit_code:code}));process.exitCode=code??1;
} else throw Error('prepare | run');
