// R11: reuse verified APK, one native rendering rehearsal, never TalkBack acceptance.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {inspectApk,requiredRepoAssets} from './runtime-guards.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r11',out=path.join(ROOT,rel);
const write=(name,value)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const mode=process.argv[2];
if(mode==='prepare') {
 assert(!fs.existsSync(out),'Fresh successor required');fs.mkdirSync(path.join(out,'rollback'),{recursive:true});
 const deadline='2026-10-22T04:39:00.000Z';assert(Date.now()<Date.parse(deadline)-600000,'Insufficient time for native plus cleanup');
 const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
 const source=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));assert.equal(source.length,852);assert.equal(fingerprint(source),baseline.source_fingerprint);
 const apk=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r10/apk.json');
 assert.deepEqual(ref(apk.apk.path),apk.apk);apk.inputs.forEach(p=>assert.deepEqual(ref(p.path),p));
 const packaging=inspectApk(fs.readFileSync(path.join(ROOT,apk.apk.path)),requiredRepoAssets(ROOT));
 const preimages=['DeviceCanary.ps1','native-journey.mjs'].map(p=>ref(`scripts/qa/day122-closure/${p}`));
 for(const pin of preimages)fs.copyFileSync(path.join(ROOT,pin.path),path.join(out,'rollback',path.basename(pin.path)),fs.constants.COPYFILE_EXCL);
 write('contract',{at:new Date().toISOString(),scope:'NATIVE_RENDER_WIDGET_ACTION_REHEARSAL_NOT_TALKBACK',source_fingerprint:fingerprint(source),
  historical:['closure-20261021-r10','diagnostic-20261022-bootstrap'].map(p=>ref(`output-evidence/ui-v033-v034-runtime/day-122/${p}/manifest.json`)),
  original_gate:ref('docs/management/gates/D122-EXIT-20261020.json'),preimages,avd_config:ref('C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'),
  max_builds:0,max_boots:1,max_native_entries:1,max_native_corrections:0,model_calls:0,
  rollback:'Restore/readback captured settings and display; stop exact owned5556 process, verify ports/PID/config. No shared ADB kill.',
  allowlist:['scripts/qa/day122-closure/','versioned R11 evidence/report/board/ledger/checkpoint'],day122:'BLOCKED',day123:'NOT_STARTED'});
 write('native-authority',{authorized:true,human_request:'tiếp',basis:'Continuation after local bootstrap fix and explicit next-native step; separate successor, R10 immutable',
  started_at:'2026-10-22T04:14:00.000Z',deadline,max_total_minutes:25,max_builds:0,max_boots:1,max_native_entries:1,max_native_corrections:0,max_model_api_calls:0,
  journey:'TB-HOME-PET',viewport:[360,800],serial:'emulator-5556',production_changes:false,
  stop:'First failure, source/owner mismatch or cleanup reserve; no retry or production fix',scope:'NATIVE_RENDER_WIDGET_ACTION_REHEARSAL_NOT_TALKBACK'});
 write('apk',{...apk,reuse:{from:'closure-20261021-r10',inputs_revalidated:apk.inputs.length,new_builds:0},packaging});
 console.log(JSON.stringify({phase:'PREPARED',deadline,apk:apk.apk,input_pins:apk.inputs.length,assets:packaging.verified.length}));
} else if(mode==='run') {
 assert(!fs.existsSync(path.join(out,'manifest.json')));assert(!fs.existsSync(path.join(out,'coordinator.json')));assert(!fs.existsSync(path.join(out,'coordinator-owner.json')));
 const authority=read(`${rel}/native-authority.json`);assert(Date.now()<Date.parse(authority.deadline)-600000,'Cleanup reserve');
 assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')));
 const apk=read(`${rel}/apk.json`);assert.deepEqual(ref(apk.apk.path),apk.apk);apk.inputs.forEach(p=>assert.deepEqual(ref(p.path),p));
 const files=['Invoke-R11Canary.ps1','DeviceCanary.ps1','DeviceBootstrap.ps1','CommandMonitor.ps1'];
 const command=`$ErrorActionPreference='Stop';foreach($name in @(${files.map(p=>`'${p}'`).join(',')})){$t=$null;$e=$null;[Management.Automation.Language.Parser]::ParseFile((Join-Path 'scripts/qa/day122-closure' $name),[ref]$t,[ref]$e)|Out-Null;if($e.Count){throw ($e|Out-String)}};'PS_PARSE_PASS_4'`;
 const syntax=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true,timeout:10000});
 write('syntax',{at:new Date().toISOString(),exit_code:syntax.status,stdout:syntax.stdout,stderr:syntax.stderr});assert.equal(syntax.status,0);
 const nodeCheck=spawnSync(process.execPath,['--check','scripts/qa/day122-closure/native-journey.mjs'],{encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(nodeCheck.status,0,nodeCheck.stderr);
 const before=spawnSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',windowsHide:true,timeout:10000});
 write('devices-before',{exit_code:before.status,stdout:before.stdout,stderr:before.stderr});assert.equal(before.status,0);assert(!/^emulator-5556\s/m.test(before.stdout),'Occupied serial');
 const contract=read(`${rel}/contract.json`);assert.deepEqual(ref(contract.avd_config.path),contract.avd_config);
 write('preflight',{at:new Date().toISOString(),apk_inputs_checked:apk.inputs.length,new_builds:0,
  inputs:[...files,'native-journey.mjs','launch-r11.mjs'].map(p=>ref(`scripts/qa/day122-closure/${p}`)),original_gate:contract.original_gate});
 const stdout=fs.openSync(path.join(out,'coordinator.stdout.log'),'wx'),stderr=fs.openSync(path.join(out,'coordinator.stderr.log'),'wx');
 const args=['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/Invoke-R11Canary.ps1'];
 const child=spawn(ps,args,{cwd:ROOT,windowsHide:true,stdio:['ignore',stdout,stderr]});
 const owner=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${child.pid}';if($p){@{pid=$p.ProcessId;created=$p.CreationDate.ToUniversalTime().ToString('o');executable=$p.ExecutablePath;command_line=$p.CommandLine}|ConvertTo-Json -Compress}`],{encoding:'utf8',windowsHide:true,timeout:5000});
 assert.equal(owner.status,0);write('coordinator-owner',JSON.parse(owner.stdout));console.log(JSON.stringify({phase:'COORDINATOR_STARTED',pid:child.pid,deadline:authority.deadline}));
 const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});fs.closeSync(stdout);fs.closeSync(stderr);
 write('coordinator',{at:new Date().toISOString(),exit_code:code,pid:child.pid,command:[ps,...args],logs:[ref(`${rel}/coordinator.stdout.log`),ref(`${rel}/coordinator.stderr.log`)]});
 console.log(JSON.stringify({phase:'COORDINATOR_EXIT',exit_code:code,day122:'BLOCKED',day123:'NOT_STARTED'}));if(code!==0)process.exitCode=1;
} else throw Error('prepare | run');
