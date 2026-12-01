// One targeted Auth retest after local IME synchronization proof.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r13',out=path.join(ROOT,rel);
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const check=p=>assert.deepEqual(ref(p.path),p);
const contract=read(`${rel}/contract.json`);
assert(!fs.existsSync(path.join(out,'manifest.json')));assert(Date.now()<Date.parse(contract.deadline)-600000,'Cleanup reserve');
if(process.argv[2]==='prepare') {
 for(const mode of ['red','green','focused','analyze']) {
  const r=read(`${rel}/${mode}.json`);assert.equal(r.exit_code,mode==='red'?1:0);r.inputs.forEach(check);
 }
 assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')));
 const tests=fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(n=>n.endsWith('.test.mjs')).map(n=>`scripts/qa/day122-closure/${n}`);
 const args=['--test','--experimental-test-coverage',...tests];
 const result=spawnSync(process.execPath,args,{cwd:ROOT,encoding:'utf8',timeout:30000,windowsHide:true});
 for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`node.${stream}.log`),result[stream]??'',{flag:'wx'});
 write('node',{command:[process.execPath,...args],exit_code:result.status,error:result.error?.message??null});assert.equal(result.status,0);assert.match(result.stdout,/fail 0\b/);
 const files=['Invoke-R13Auth.ps1','DeviceCanary.ps1','DeviceBootstrap.ps1','CommandMonitor.ps1'];
 const command=`$ErrorActionPreference='Stop';foreach($name in @(${files.map(n=>`'${n}'`).join(',')})){$t=$null;$e=$null;[Management.Automation.Language.Parser]::ParseFile((Join-Path 'scripts/qa/day122-closure' $name),[ref]$t,[ref]$e)|Out-Null;if($e.Count){throw($e|Out-String)}};'PS_PARSE_PASS_4'`;
 const syntax=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',command],{cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true});write('syntax',{exit_code:syntax.status,stdout:syntax.stdout,stderr:syntax.stderr});assert.equal(syntax.status,0);
 const authority={...contract,authorized:true,human_request:'tiếp tục',journeys:['TB-AUTH'],max_native_corrections:0};write('native-authority',authority);
 const prep=spawnSync(process.execPath,['scripts/qa/day122-closure/isolated-build.mjs','prepare'],{cwd:ROOT,env:{...process.env,D122_BUILD_TRANCHE:'r13'},encoding:'utf8',timeout:30000,windowsHide:true});
 write('prepare-build',{exit_code:prep.status,stdout:prep.stdout,stderr:prep.stderr});assert.equal(prep.status,0);
 console.log('R13_LOCAL_GATES_PASS_ISOLATED_BUILD_PREPARED');
} else if(process.argv[2]==='run') {
 assert(!fs.existsSync(path.join(out,'coordinator-owner.json')));
 const apk=read(`${rel}/apk.json`);check(apk.apk);apk.inputs.forEach(check);
 const contract=read(`${rel}/contract.json`);contract.historical.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});check(contract.original_gate);check(contract.avd_config);
 const before=spawnSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',timeout:10000,windowsHide:true});
 write('devices-before',{exit_code:before.status,stdout:before.stdout,stderr:before.stderr});assert.equal(before.status,0);assert(!/^emulator-5556\s/m.test(before.stdout));
 write('preflight',{at:new Date().toISOString(),inputs:['launch-r13.mjs','Invoke-R13Auth.ps1','native-journey.mjs','native-metrics.mjs','capture-bracket.mjs','frame-contract.mjs','journey-contract.mjs','DeviceCanary.ps1','DeviceBootstrap.ps1','CommandMonitor.ps1'].map(n=>ref(`scripts/qa/day122-closure/${n}`))});
 const stdout=fs.openSync(path.join(out,'coordinator.stdout.log'),'wx'),stderr=fs.openSync(path.join(out,'coordinator.stderr.log'),'wx');
 const child=spawn(ps,['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/Invoke-R13Auth.ps1'],{cwd:ROOT,windowsHide:true,stdio:['ignore',stdout,stderr]});
 const probe=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${child.pid}';if($p){@{pid=$p.ProcessId;created=$p.CreationDate.ToUniversalTime().ToString('o');executable=$p.ExecutablePath;command_line=$p.CommandLine}|ConvertTo-Json -Compress}`],{encoding:'utf8',timeout:5000,windowsHide:true});
 assert.equal(probe.status,0);write('coordinator-owner',JSON.parse(probe.stdout));console.log(JSON.stringify({started:child.pid,deadline:contract.deadline}));
 const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});fs.closeSync(stdout);fs.closeSync(stderr);
 write('coordinator',{at:new Date().toISOString(),exit_code:code,pid:child.pid,logs:['stdout','stderr'].map(n=>ref(`${rel}/coordinator.${n}.log`))});
 console.log(JSON.stringify({coordinator_exit:code}));process.exitCode=code??1;
} else throw Error('prepare | run');
