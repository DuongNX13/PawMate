import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r10',out=path.join(ROOT,rel);
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const authority=read(`${rel}/native-authority.json`);
assert(authority.authorized);assert(Date.now()<Date.parse(authority.deadline)-900000);
assert(!fs.existsSync(path.join(out,'coordinator.json')),'No coordinator retry');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')));
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const qaInputs=['isolated-build.mjs','native-journey.mjs','DeviceCanary.ps1','CommandMonitor.ps1','Invoke-R10Canary.ps1','launch-r10.mjs'].map(name=>`scripts/qa/day122-closure/${name}`);
const tests=fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(name=>name.endsWith('.test.mjs')).map(name=>`scripts/qa/day122-closure/${name}`);
const syntax="$ErrorActionPreference='Stop';foreach($name in @('Invoke-R10Canary.ps1','DeviceCanary.ps1','CommandMonitor.ps1')){$tokens=$null;$errors=$null;[Management.Automation.Language.Parser]::ParseFile((Join-Path 'scripts/qa/day122-closure' $name),[ref]$tokens,[ref]$errors)|Out-Null;if($errors.Count){throw ($errors|Out-String)}};'PS_SYNTAX_PASS_3'";
for(const [name,exe,args] of [
 ['ps-syntax',ps,['-NoProfile','-NonInteractive','-Command',syntax]],
 ['node-tests',process.execPath,['--test',...tests]],
 ['adb-version','C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['version']],
 ['emulator-version','C:/Users/duongnx/AppData/Local/Android/Sdk/emulator/emulator.exe',['-version']],
]) {
 const result=spawnSync(exe,args,{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:4e6});
 for(const channel of ['stdout','stderr'])fs.writeFileSync(path.join(out,`${name}.${channel}.log`),result[channel]??'',{flag:'wx'});
 write(`${name}.json`,{at:new Date().toISOString(),executable:exe,args,exit_code:result.status,error:result.error?.message??null,
  inputs:qaInputs.map(ref),logs:['stdout','stderr'].map(channel=>ref(`${rel}/${name}.${channel}.log`))});
 assert.equal(result.status,0,`${name} failed`);assert(!result.error);
 if(name==='node-tests')assert(result.stdout.includes('tests 108'));
}
const version=JSON.parse(fs.readFileSync('D:/flutter/bin/cache/flutter.version.json','utf8'));
const contract=read(`${rel}/contract.json`);assert.deepEqual(ref(contract.avd_config.path),contract.avd_config);
assert.equal(fs.realpathSync.native('D:/mp/PawMate'),fs.realpathSync.native(ROOT));
const dirty=spawnSync('git',['status','--porcelain=v1','-uno'],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(dirty.status,0);
fs.writeFileSync(path.join(out,'dirty-files.txt'),dirty.stdout,{flag:'wx'});
write('preflight.json',{at:new Date().toISOString(),source_fingerprint:contract.source_fingerprint,
 inputs:qaInputs.map(ref),flutter:version,node:process.version,node_executable:process.execPath,dirty_inventory:ref(`${rel}/dirty-files.txt`),
 avd_config:contract.avd_config,original_gate:ref('docs/management/gates/D122-EXIT-20261020.json'),
 previous_frame_proof:ref('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261021-frame-identity/verification.json'),
 no_flutter_source_change:true,no_driver_replacement:true,no_native_retry:true});
const stdout=fs.openSync(path.join(out,'coordinator.stdout.log'),'wx'),stderr=fs.openSync(path.join(out,'coordinator.stderr.log'),'wx');
const args=['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/Invoke-R10Canary.ps1'];
const child=spawn(ps,args,{cwd:ROOT,windowsHide:true,stdio:['ignore',stdout,stderr]});
const owner=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${child.pid}';if($p){@{pid=$p.ProcessId;created=$p.CreationDate.ToUniversalTime().ToString('o');executable=$p.ExecutablePath;command_line=$p.CommandLine}|ConvertTo-Json -Compress}`],{encoding:'utf8',windowsHide:true,timeout:5000});
assert.equal(owner.status,0);write('coordinator-owner.json',JSON.parse(owner.stdout));
console.log(JSON.stringify({phase:'COORDINATOR_STARTED',pid:child.pid,deadline:authority.deadline}));
const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});
fs.closeSync(stdout);fs.closeSync(stderr);
write('coordinator.json',{at:new Date().toISOString(),exit_code:code,pid:child.pid,command:[ps,...args],
 logs:[ref(`${rel}/coordinator.stdout.log`),ref(`${rel}/coordinator.stderr.log`)],native_retry:0});
console.log(JSON.stringify({phase:'COORDINATOR_EXIT',exit_code:code,day122:'BLOCKED',day123:'NOT_STARTED'}));
if(code!==0)process.exitCode=1;
