import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {validateClosureCheckpoint} from './checkpoint.mjs';
import {inspectApk, requiredRepoAssets, finalizeRuntime, boundedStep} from './runtime-guards.mjs';
import {collectCheckpoints, stopOwnedProcess, finishWritable} from './process-lifecycle.mjs';
const base='output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4';
const recovered=process.argv[2]==='run-r5';
const canaryRoot=recovered?'output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r5':`${base}/device-canary`;
const correction=process.argv[2]==='run-correction';
const rel=correction?`${canaryRoot}/attempt-2`:canaryRoot,out=path.join(ROOT,rel);
const adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const pkg='com.pawmate.pawmate_mobile',run='closure-dt08-360',bridge='files/day122-closure-r4';
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const shell=command=>execFileSync(adb,['-s','emulator-5556','shell',command],{timeout:10000,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const branchStop=path.join(ROOT,canaryRoot,'build-branch-stop.json');
function assertExecutionAllowed(){
 if(recovered){
  const contract=read(`${canaryRoot}/contract.json`);
  assert.equal(contract.max_builds,1);assert.equal(contract.max_repairs,0);
  assert.equal(read(`${canaryRoot}/qa-build.json`).exit_code,0);
  assert.equal(read(`${canaryRoot}/packaging.json`).verified.length,requiredRepoAssets(ROOT).length);
  assert(!fs.existsSync(path.join(out,'dispatch.json')),'One recovered entry diagnostic only');
  return;
 }
 assert(!fs.existsSync(branchStop),'Native/build correction budget exhausted. Preserve stop receipt; separate authorized recovery contract required.');
}
function processOwner(pid){
 assert(Number.isInteger(pid)&&pid>0,'Owned spawned PID required');
 const script=`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}'; if($p){[pscustomobject]@{pid=$p.ProcessId;started=$p.CreationDate.ToUniversalTime().ToString('o');executable=$p.ExecutablePath;command=$p.CommandLine}|ConvertTo-Json -Compress}`;
 const raw=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{timeout:5000,encoding:'utf8',windowsHide:true}).trim();
 return raw?JSON.parse(raw):null;
}
function stopOwned(child,owner,isClosed){
 return stopOwnedProcess({owner,closed:isClosed,lookup:()=>processOwner(child.pid),
  terminate:()=>execFileSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{timeout:15000,stdio:'pipe',windowsHide:true})});
}
function sourceGuard(){
 const baseline=read(`${base}/baseline.json`),all=inventory();
 const additions=all.filter(file=>!baseline.source.some(original=>original.path===file.path));
 assert(additions.every(file=>file.path==='mobile/test/qa/day122_closure_recipe_test.dart'));
 const original=all.filter(file=>baseline.source.some(previous=>previous.path===file.path));
 assert.equal(fingerprint(original),baseline.source_fingerprint,'Protected source drift');
 return baseline.source_fingerprint;
}
if(process.argv[2]==='pin'){
 assertExecutionAllowed();
 assert.equal(read(`${base}/local/dt08-qa-build.json`).exit_code,0);
 assert.equal(read(`${base}/local/closure-final-analyze-correction.json`).exit_code,0);
 assert.equal(read(`${base}/local/closure-final-widget-green.json`).exit_code,0);
 const source=sourceGuard();fs.mkdirSync(out,{recursive:true});
 const packaging=inspectApk(fs.readFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk')),requiredRepoAssets(ROOT));
 write('packaging.json',packaging);
 fs.copyFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk'),path.join(out,'instrumented.apk'),fs.constants.COPYFILE_EXCL);
 write('apk.json',{at:new Date().toISOString(),apk:ref(`${rel}/instrumented.apk`),source_fingerprint:source,
  inputs:['mobile/integration_test/day122_closure_targeted_test.dart','mobile/integration_test/day122_closure_checkpoint.dart','mobile/integration_test/day122_closure_recipes.dart'].map(ref),
  purpose:'Single corrected Report Review entry diagnostic; not full campaign or TalkBack acceptance'});
 console.log(JSON.stringify({pinned:ref(`${rel}/instrumented.apk`)}));
}
if(process.argv[2]==='run'||correction||recovered){
 assertExecutionAllowed();
 if(correction){assert(!fs.existsSync(out),'Only one command correction');fs.mkdirSync(out);}
 assert(!fs.existsSync(path.join(out,'dispatch.json'))&&!fs.existsSync(path.join(out,'runtime-result.json')),'Diagnostic already dispatched; no implicit retry');
 const source=sourceGuard(),pin=read(`${canaryRoot}/apk.json`);
 assert.deepEqual(ref(pin.apk.path),pin.apk);for(const input of pin.inputs)assert.deepEqual(ref(input.path),input);
 assert.equal(read(`${canaryRoot}/setup.json`).api,35);
 if(!recovered)assert.equal(ref('mobile/build/app/outputs/flutter-apk/app-debug.apk').sha256,pin.apk.sha256);
 write('packaging-preinstall.json',inspectApk(fs.readFileSync(path.join(ROOT,pin.apk.path)),requiredRepoAssets(ROOT)));
 const install=execFileSync(adb,['-s','emulator-5556','install','-r',path.join(ROOT,pin.apk.path)],{timeout:120000,encoding:'utf8'});
 assert(install.includes('Success'));
 const installedPath=shell(`pm path ${pkg}`).split('\n')[0].replace('package:','');
 const installed=shell(`sha256sum ${installedPath}`).split(/\s/)[0];assert.equal(installed,pin.apk.sha256);
 write('installed.json',{path:installedPath,sha256:installed,at:new Date().toISOString()});
 shell(`run-as ${pkg} mkdir -p ${bridge}`);
 const existing=shell(`run-as ${pkg} ls ${bridge}`);
 assert(correction?existing==='identity.json':existing==='','Fresh canary bridge required');
 const identity={run,apk_sha256:installed,source_fingerprint:source};write('identity.json',identity);
 const temp='/data/local/tmp/day122-closure-r4-identity.json';
 execFileSync(adb,['-s','emulator-5556','push',path.join(out,'identity.json'),temp],{timeout:15000,stdio:'pipe'});
 shell(`chmod 644 ${temp}`);shell(`run-as ${pkg} cp ${temp} ${bridge}/identity.json`);shell(`rm ${temp}`);
 const started=new Date().toISOString();
 const binary=recovered?`../${pin.apk.path}`:'build/app/outputs/flutter-apk/app-debug.apk';
 const args=['drive','--no-pub','--driver=test_driver/day122_host_driver.dart','--target=integration_test/day122_closure_targeted_test.dart',
  `--use-application-binary=${binary}`,'-d','emulator-5556'];
 write('dispatch.json',{run,case_id:'ANDROID-DT-08-360x800',kind:'SINGLE_ENTRY_DIAGNOSTIC',started_at:started,
  command:args,identity,source:pin.inputs,expected:'Actual RescueReportReviewSheet, foreground key, title, top/middle/end capture; publish count zero',
  no_talkback_claim:true,no_full_campaign_claim:true,deadline_seconds:240,max_correction:1});
 const logOut=fs.openSync(path.join(out,'logcat.txt'),'wx'),logErr=fs.openSync(path.join(out,'logcat.stderr.log'),'wx');
 const logs=spawn(adb,['-s','emulator-5556','logcat','-v','threadtime','-T','1'],{windowsHide:true,stdio:['ignore',logOut,logErr]});
 let logExit=null,logsClosed=false,logsError=null;
 logs.once('error',error=>{logsError=error.message;});
 const logsDone=new Promise(resolve=>logs.once('close',code=>{logsClosed=true;logExit=code;resolve();}));
 const logsOwner=processOwner(logs.pid);
 const stdout=fs.createWriteStream(path.join(out,'drive.stdout.log'),{flags:'wx'}),stderr=fs.createWriteStream(path.join(out,'drive.stderr.log'),{flags:'wx'});
 assert(args.every(arg=>/^[a-zA-Z0-9_./=:-]+$/.test(arg)), 'No shell syntax or paths requiring quoting');
 const command=`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`;
 const child=spawn('cmd.exe',['/d','/s','/c',command],{cwd:path.join(ROOT,'mobile'),windowsHide:true,
  env:{...process.env,D122_HOST_OUTPUT:out},stdio:['ignore','pipe','pipe']});
 child.stdout.pipe(stdout);child.stderr.pipe(stderr);
 let exit=null,childClosed=false,childError=null;
 child.once('error',error=>{childError=error.message;});
 const done=new Promise(resolve=>child.once('close',code=>{childClosed=true;exit=code??-1;resolve();}));
 const childOwner=processOwner(child.pid);
 write('writer-owners.json',{driver:childOwner,logcat:logsOwner});
 const seen=new Set(),deadline=Date.now()+240000;let failure=null;
 let finalization;
 try{
  await collectCheckpoints({expected:3,closed:()=>exit!==null,deadline,read:()=>{
   const raw=shell(`run-as ${pkg} sh -c 'if test -f ${bridge}/pending.json; then cat ${bridge}/pending.json; fi'`);
   return raw?JSON.parse(raw):null;
  },accept:async request=>{
   if(seen.has(request.sequence))return false;
   assert.equal(request.sequence,seen.size+1,'Checkpoint order');
   const png=execFileSync(adb,['-s','emulator-5556','exec-out','screencap','-p'],{timeout:15000,maxBuffer:15e6});
   const packet={...request,host_capture_at:new Date().toISOString()};
   const expected={...identity,id:'ANDROID-DT-08-360x800',screen:'RescueReportReviewSheet',stage:['top','middle','end'][seen.size],
    width:360,height:800,font_scale:1,not_before:started,required_keys:['rescue-report-review-sheet'],required_text:['Kiểm tra tin báo mất']};
   validateClosureCheckpoint(packet,expected,png);
   assert.deepEqual(JSON.parse(shell(`run-as ${pkg} cat ${bridge}/pending.json`)),request);
   const name=`${request.sequence}-${request.stage}`;fs.writeFileSync(path.join(out,`${name}.png`),png,{flag:'wx'});
   write(`${name}.json`,{...packet,png:ref(`${rel}/${name}.png`),visual_review:'REQUIRED'});
   const ack={run,sequence:request.sequence,id:request.id,stage:request.stage};write(`ack-${request.sequence}.json`,ack);
   const remote=`/data/local/tmp/day122-closure-r4-ack-${request.sequence}.json`;
   execFileSync(adb,['-s','emulator-5556','push',path.join(out,`ack-${request.sequence}.json`),remote],{timeout:15000,stdio:'pipe'});
   shell(`chmod 644 ${remote}`);shell(`run-as ${pkg} cp ${remote} ${bridge}/ack-${request.sequence}.json`);shell(`rm ${remote}`);
   seen.add(request.sequence);console.log(`Verified foreground ${request.stage} capture; visual review pending`);
   return true;
  }});
  if(exit===null)await boundedStep(()=>done,Math.max(1,deadline-Date.now()));
  assert.equal(childError,null,'Driver spawn error');assert.equal(logsError,null,'Logcat spawn error');
  assert.equal(exit,0,'Driver failed');assert.equal(seen.size,3,'Missing required foreground checkpoints');
 }catch(error){failure=error.message;}
 finally{
  finalization=await finalizeRuntime({primaryFailure:failure,steps:[
   ['stop-driver',()=>stopOwned(child,childOwner,()=>childClosed)],
   ['wait-driver-close',()=>done],
   ['flush-driver-stdout',()=>{child.stdout.unpipe(stdout);return finishWritable(stdout);}],
   ['flush-driver-stderr',()=>{child.stderr.unpipe(stderr);return finishWritable(stderr);}],
   ['stop-logcat',()=>stopOwned(logs,logsOwner,()=>logsClosed)],
   ['wait-logcat-close',()=>logsDone],
   ['close-logcat-stdout',()=>{assert(logsClosed,'Writer still active');fs.closeSync(logOut);}],
   ['close-logcat-stderr',()=>{assert(logsClosed,'Writer still active');fs.closeSync(logErr);}],
  ],save:cleanup=>write('runtime-result.json',{run,started_at:started,finished_at:new Date().toISOString(),exit_code:exit,collector_exit:logExit,
   failure,driver_error:childError,collector_error:logsError,finalization:cleanup,
   checkpoints:seen.size,apk:pin.apk,source_fingerprint:source,visual:'REVIEW_REQUIRED',talkback:false,day123:'NOT_STARTED'})});
 }
 assert.equal(finalization.cleanup_status,'PASS','Incomplete writer cleanup; receipt retained');
 assert.equal(failure,null);assert.equal(exit,0);assert.equal(seen.size,3);sourceGuard();
 console.log('Single entry runtime verified; no full Day122 acceptance');
}
