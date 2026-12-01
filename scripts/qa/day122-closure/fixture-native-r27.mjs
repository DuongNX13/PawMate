import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {validateClosureCheckpoint} from './checkpoint.mjs';
import {inspectApk, requiredRepoAssets, finalizeRuntime, boundedStep} from './runtime-guards.mjs';
import {rows,fixtureRow} from './fixture-plan-r27.mjs';
import {androidMetrics} from './native-metrics.mjs';
import {collectCheckpoints, stopOwnedProcess, finishWritable} from './process-lifecycle.mjs';
const base='output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4';
const canaryRoot='output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r27';
const row=fixtureRow(process.argv[2]),run=row.run;
const rel=canaryRoot+'/native/'+row.slug,out=path.join(ROOT,rel);
const adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const pkg='com.pawmate.pawmate_mobile',bridge='files/day122-closure-r4';
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const shell=command=>execFileSync(adb,['-s','emulator-5556','shell',command],{timeout:10000,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
function assertExecutionAllowed(){
 const c=read(canaryRoot+'/contract.json');assert.equal(c.max_native_entries,7);
 assert(Date.now()<Date.parse(c.deadline)-600000,'Cleanup reserve reached');
 for(const prior of rows.slice(0,rows.indexOf(row))){const r=read(canaryRoot+'/native/'+prior.slug+'/runtime-result.json');assert.equal(r.failure,null);assert.equal(r.finalization.cleanup_status,'PASS');}
 assert(!fs.existsSync(out),'No repeated fixture row');fs.mkdirSync(out,{recursive:true});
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
 const original=all.filter(file=>baseline.source.some(previous=>previous.path===file.path));
 assert.equal(fingerprint(original),baseline.source_fingerprint,'Protected source drift');
 return baseline.source_fingerprint;
}
if(row){
 assertExecutionAllowed();

 assert(!fs.existsSync(path.join(out,'dispatch.json'))&&!fs.existsSync(path.join(out,'runtime-result.json')),'Diagnostic already dispatched; no implicit retry');
 const source=sourceGuard(),pin=read(`${canaryRoot}/apk.json`);
 assert.deepEqual(ref(pin.apk.path),pin.apk);for(const input of pin.inputs)assert.deepEqual(ref(input.path),input);
 assert.equal(read(`${canaryRoot}/setup.json`).api,35);
 write('packaging-preinstall.json',inspectApk(fs.readFileSync(path.join(ROOT,pin.apk.path)),requiredRepoAssets(ROOT)));
 shell('wm size '+(row.width*3)+'x'+(row.height*3));
 shell('wm density 480');shell('settings put system font_scale 1.0');
 shell('am force-stop '+pkg);
 const install=execFileSync(adb,['-s','emulator-5556','install','-r',path.join(ROOT,pin.apk.path)],{timeout:120000,encoding:'utf8'});
 assert(install.includes('Success'));shell('pm clear '+pkg);
 const installedPath=shell(`pm path ${pkg}`).split('\n')[0].replace('package:','');
 const installed=shell(`sha256sum ${installedPath}`).split(/\s/)[0];assert.equal(installed,pin.apk.sha256);
 write('installed.json',{path:installedPath,sha256:installed,at:new Date().toISOString()});
 shell(`run-as ${pkg} mkdir -p ${bridge}`);
 const existing=shell(`run-as ${pkg} ls ${bridge}`);
 assert(existing==='','Fresh canary bridge required');
 const identity={run,family:row.family,width:row.width,height:row.height,apk_sha256:installed,source_fingerprint:source};write('identity.json',identity);
 const temp='/data/local/tmp/day122-closure-r4-identity.json';
 execFileSync(adb,['-s','emulator-5556','push',path.join(out,'identity.json'),temp],{timeout:15000,stdio:'pipe'});
 shell(`chmod 644 ${temp}`);shell(`run-as ${pkg} cp ${temp} ${bridge}/identity.json`);shell(`rm ${temp}`);
 const started=new Date().toISOString();
 const binary=`../${pin.apk.path}`;
 const args=['drive','--no-pub','--driver=test_driver/day122_host_driver.dart','--target=integration_test/day122_fixture_native_test.dart',
  `--use-application-binary=${binary}`,'-d','emulator-5556'];
 write('dispatch.json',{run,case_id:row.id,kind:'CORRECTED_FIXTURE_NATIVE_RENDER_ONLY',started_at:started,
  command:args,identity,source:pin.inputs,expected:'Exact production screen plus corrected fixture; top/middle/end actual native PNG; visual review separate',
  no_talkback_claim:true,no_full_campaign_claim:true,deadline_seconds:240,max_correction:0});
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
   const before={window:shell('dumpsys window'),size:shell('wm size'),density:shell('wm density')};
   write('metrics-'+request.sequence+'-before',before);
   const png=execFileSync(adb,['-s','emulator-5556','exec-out','screencap','-p'],{timeout:15000,maxBuffer:15e6});
   const captured=new Date().toISOString();
   const after={window:shell('dumpsys window'),size:shell('wm size'),density:shell('wm density')};
   write('metrics-'+request.sequence+'-after',after);
   const metrics=[before,after].map(x=>androidMetrics({...x,packageName:pkg}));
   assert.deepEqual(metrics[0],metrics[1],'Android metrics changed during capture');
   assert.deepEqual(metrics[0].physical,request.physical);assert.equal(metrics[0].dpr,request.dpr);
   const packet={...request,host_capture_at:captured,android_metrics:metrics};
   fs.writeFileSync(path.join(out,request.sequence+'-'+request.stage+'-raw.png'),png,{flag:'wx'});
   write('request-'+request.sequence,packet);
   const expected={...identity,id:row.id,screen:row.screen,stage:['top','middle','end'][seen.size],
    width:row.width,height:row.height,font_scale:1,not_before:started,required_keys:[row.key],required_text:row.family==='DT-08'?['Kiểm tra tin báo mất']:[]};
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
 console.log(row.id+' native render complete; visual review still required, no TalkBack acceptance');
}
