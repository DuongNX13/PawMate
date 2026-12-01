// One Chat native successor after QA-only IME correction; requires new R21 APK.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261102-r21',out=path.join(ROOT,rel);
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const deadline=Date.parse('2026-11-02T07:33:14Z');
let checked=0;const check=p=>{assert(Date.now()<deadline-600000,'Cleanup reserve reached during preflight');assert.deepEqual(ref(p.path),p,`Changed ${p.path}`);if(++checked%100===0)console.log(JSON.stringify({phase:'hash-validation',checked,at:new Date().toISOString()}));};
const journeys=['TB-ADOPTION-CHAT'];
if(process.argv[2]==='prepare') {
 assert(Date.now()<deadline-600000,'Expired before preparation');
 assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
 const old=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r13/contract.json');
 const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
 const protectedFiles=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));
 assert.equal(protectedFiles.length,852);assert.equal(fingerprint(protectedFiles),old.source_fingerprint);
 const historical=[...old.historical,ref('output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r13/manifest.json'),ref('output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r14/manifest.json'),ref('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-pending-reader/manifest.json'),ref('output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r15/manifest.json'),ref('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-command-observation/manifest.json')];
 historical.push(ref('output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r16/manifest.json'),ref('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-requested-ime/manifest.json'));
 historical.push(ref('output-evidence/ui-v033-v034-runtime/day-122/closure-20261023-r17/manifest.json'),ref('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261023-adb-observation/manifest.json'));
 historical.push(ref('output-evidence/ui-v033-v034-runtime/day-122/closure-20261028-r19/manifest.json'),ref('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261028-chat-requested-ime/manifest.json'),ref('output-evidence/ui-v033-v034-runtime/day-122/quality-20261028-r19/manifest.json'));
 historical.push(...['publication-20261102-r20-terminal','diagnostic-20261102-chat-scroll','quality-20261102-chat-scroll'].map(n=>ref('output-evidence/ui-v033-v034-runtime/day-122/'+n+'/manifest.json')));
 historical.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});check(old.original_gate);check(old.avd_config);
 const contract={at:new Date().toISOString(),started_at:'2026-11-02T06:48:14Z',deadline:'2026-11-02T07:33:14Z',max_total_minutes:45,max_builds:1,max_boots:1,max_native_entries:1,max_native_corrections:0,max_model_api_calls:0,source_fingerprint:old.source_fingerprint,historical,original_gate:old.original_gate,avd_config:old.avd_config,journeys,scope:'ONE_TARGETED_NATIVE_RENDER_QA_JOURNEY_NOT_TALKBACK_OR_LIVE_BACKEND',stop:'First native failure; no retry; final10minutes cleanup reserve; no production change',rollback:'Owned read-only AVD settings/display snapshot restore+readback; historical evidence immutable',day122:'BLOCKED',day123:'NOT_STARTED'};
 assert(Date.now()<Date.parse(contract.deadline)-600000);write('contract',contract);write('native-authority',{...contract,authorized:true,human_request:'tiếp tục'});
 const regression=read('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261102-chat-scroll/validation.json');regression.inputs.forEach(check);assert.equal(regression.decision,'PASS_LOCAL_CHAT_SCROLL_REGRESSION_ONLY');
 write('preflight',{at:new Date().toISOString(),inputs:['launch-r21.mjs','Invoke-R21Batch.ps1','native-journey-r21.mjs','pending-reader.mjs','pending-reader.test.mjs','observed-shell.mjs','observed-shell.test.mjs','observed-adb.mjs','observed-adb.test.mjs','close-r21.mjs','capture-bracket.mjs','native-metrics.mjs','frame-contract.mjs','journey-contract.mjs','DeviceCanaryR21.ps1','DeviceBootstrap.ps1','CommandMonitor.ps1','isolated-build-r21.mjs'].map(n=>ref(`scripts/qa/day122-closure/${n}`))});
 assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')));
 const tests=fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(n=>n.endsWith('.test.mjs')).map(n=>`scripts/qa/day122-closure/${n}`);
 const result=spawnSync(process.execPath,['--test','--test-reporter=tap','--experimental-test-coverage',...tests],{cwd:ROOT,encoding:'utf8',timeout:30000,windowsHide:true});
 for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`node.${stream}.log`),result[stream]??'',{flag:'wx'});
 write('node',{exit_code:result.status,error:result.error?.message??null,tests});assert.equal(result.status,0);assert.match(result.stdout,/fail 0\b/);
 const files=['Invoke-R21Batch.ps1','DeviceCanaryR21.ps1','DeviceBootstrap.ps1','CommandMonitor.ps1'];
 const command=`$ErrorActionPreference='Stop';foreach($name in @(${files.map(n=>`'${n}'`).join(',')})){$t=$null;$e=$null;[Management.Automation.Language.Parser]::ParseFile((Join-Path 'scripts/qa/day122-closure' $name),[ref]$t,[ref]$e)|Out-Null;if($e.Count){throw($e|Out-String)}};'PS_PARSE_PASS_4'`;
 const syntax=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',command],{cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true});write('syntax',{exit_code:syntax.status,stdout:syntax.stdout,stderr:syntax.stderr});assert.equal(syntax.status,0);
 for(const n of ['launch-r21.mjs','native-journey-r21.mjs']){const r=spawnSync(process.execPath,['--check',`scripts/qa/day122-closure/${n}`],{encoding:'utf8',timeout:10000,windowsHide:true});write(`syntax-${n}`,{exit_code:r.status,stdout:r.stdout,stderr:r.stderr});assert.equal(r.status,0);}
 console.log('R21_PINNED_APK_AND_LOCAL_GATES_READY');
} else if(process.argv[2]==='run') {
 const contract=read(`${rel}/contract.json`);assert(!fs.existsSync(path.join(out,'manifest.json')));assert(Date.now()<Date.parse(contract.deadline)-600000);
 assert(!fs.existsSync(path.join(out,'coordinator-owner.json')));assert.equal(read(`${rel}/node.json`).exit_code,0);assert.equal(read(`${rel}/syntax.json`).exit_code,0);
 read(`${rel}/preflight.json`).inputs.forEach(check);const apk=read(`${rel}/apk.json`);check(apk.apk);apk.inputs.forEach(check);
 contract.historical.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});check(contract.original_gate);check(contract.avd_config);
 const before=spawnSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',timeout:10000,windowsHide:true});write('devices-before',{exit_code:before.status,stdout:before.stdout,stderr:before.stderr});assert.equal(before.status,0);assert(!/^emulator-5556\s/m.test(before.stdout));
 const stdout=fs.openSync(path.join(out,'coordinator.stdout.log'),'wx'),stderr=fs.openSync(path.join(out,'coordinator.stderr.log'),'wx');
 assert(Date.now()<deadline-600000,'Expired before spawn');
 const child=spawn(ps,['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/Invoke-R21Batch.ps1'],{cwd:ROOT,windowsHide:true,stdio:['ignore',stdout,stderr]});
 const probe=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${child.pid}';if($p){@{pid=$p.ProcessId;created=$p.CreationDate.ToUniversalTime().ToString('o');executable=$p.ExecutablePath;command_line=$p.CommandLine}|ConvertTo-Json -Compress}`],{encoding:'utf8',timeout:5000,windowsHide:true});assert.equal(probe.status,0);write('coordinator-owner',JSON.parse(probe.stdout));console.log(JSON.stringify({started:child.pid,deadline:contract.deadline}));
 const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});fs.closeSync(stdout);fs.closeSync(stderr);write('coordinator',{at:new Date().toISOString(),exit_code:code,pid:child.pid,logs:['stdout','stderr'].map(n=>ref(`${rel}/coordinator.${n}.log`))});console.log(JSON.stringify({coordinator_exit:code}));process.exitCode=code??1;
} else throw Error('prepare | run');

