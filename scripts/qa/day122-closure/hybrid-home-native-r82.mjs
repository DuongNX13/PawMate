import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
import {permissionSnapshot,notificationPermission,collectorEvents} from './notification-permission.mjs';
import {awaitTalkBackReady} from './talkback-readiness.mjs';
import {requireExactAndroidPackage} from './android-package-list.mjs';
import {observedAdb} from './observed-adb.mjs';
import {stopOwnedProcess} from './process-lifecycle.mjs';
import {readCollectorTree,exactTouchTarget,requireFocusEvent} from './passive-touch-oracle.mjs';
import {verifyHomeFocusAndOutcome} from './hybrid-home-proof.mjs';
import {requireFinalQueryWindow,requireHybridStartBudget} from './hybrid-home-preflight.mjs';
import {admitOperatorWindow,assertWithinOperatorWindow} from './hybrid-home-operator-window.mjs';
import {mapPrimaryTouch} from './primary-touch.mjs';
import {summarizeTouchObservation} from './touch-witness.mjs';
assert(process.argv.length===2,'Unknown native run mode');
const readinessOnly=false;
const runId='closure-r82-home-pet';
const runDir='closure-20261118-r82-hybrid-home';
const rel='output-evidence/ui-v033-v034-runtime/day-122/'+runDir,root=path.join(ROOT,rel),out=path.join(root,'native');
const authority=read(`${rel}/native-authority.json`),caseId='TB-HOME-PET',serial='emulator-5556';
assert.equal(authority.run,runId);
assert.equal(authority.readiness_only,readinessOnly);
assert.equal(authority.operator_ready,!readinessOnly);
assert.equal(authority.serial,serial);
assert.equal(authority.journey,caseId);
assert.equal(authority.max_boots,1);
assert(!fs.existsSync(out));fs.mkdirSync(out);
const contract=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r26/contract.json'),apk=read(`${rel}/apk.json`),run=runId,pkg='com.pawmate.pawmate_mobile';
const adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',bridge='files/day122-passive',remote=`/data/local/tmp/d122-r82-home`;
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const call=(args,options={})=>observedAdb({args:['-s',serial,...args],options:{encoding:'utf8',timeout:10000,...options},identity:{run,caseId,serial,package:pkg},execute:(a,o)=>execFileSync(adb,a,{windowsHide:true,...o}),record:r=>fs.appendFileSync(path.join(out,'adb-commands.jsonl'),JSON.stringify(r)+'\n')});
const shell=s=>call(['shell',s]).trim(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const check=p=>assert.deepEqual(ref(p.path),p);
function owner(pid){const s=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}';if($p){@{pid=$p.ProcessId;start=$p.CreationDate.ToUniversalTime().ToString('o');exe=$p.ExecutablePath;command=$p.CommandLine}|ConvertTo-Json -Compress}`],{windowsHide:true,encoding:'utf8',timeout:5000}).trim();return s?JSON.parse(s):null;}
const workers=[];
function worker(name,exe,args,env={}){const stdout=fs.openSync(path.join(out,name+'.stdout.log'),'wx'),stderr=fs.openSync(path.join(out,name+'.stderr.log'),'wx');const child=spawn(exe,args,{cwd:path.join(ROOT,'mobile'),env:{...process.env,...env},windowsHide:true,stdio:['ignore',stdout,stderr]});const w={name,child,owner:owner(child.pid),closed:false,exit:null};w.done=new Promise(resolve=>child.once('close',code=>{w.closed=true;w.exit=code;fs.closeSync(stdout);fs.closeSync(stderr);resolve(code);}));workers.push(w);write(name+'-owner',{...w.owner,args});return w;}
async function until(fn,ms,message){const end=Date.now()+ms;let last;while(Date.now()<end){const v=await fn();if(v)return v;last=v;await sleep(150);}throw Error(message+': '+String(last));}
function jsonBridge(name){const s=shell(`run-as ${pkg} sh -c 'if test -f ${bridge}/${name}.json; then cat ${bridge}/${name}.json; else echo PENDING; fi'`);return s==='PENDING'?null:JSON.parse(s);}
async function query(sequence,stage){const value={run,sequence,stage};write('query-'+sequence,value);const temp=`/data/local/tmp/d122-r82-query-${sequence}.json`;call(['push',path.join(out,`query-${sequence}.json`),temp]);shell(`run-as ${pkg} cp ${temp} ${bridge}/query-${sequence}.json`);const observed=await until(()=>jsonBridge('observation-'+sequence),5000,'State observation missing');write('observation-'+sequence,observed);assert.equal(observed.run,run);assert.equal(observed.sequence,sequence);assert.equal(observed.stage,stage);assert.equal(observed.input_method,'NONE_OBSERVER_ONLY');return observed;}
function snapshot(){const xml=shell(`cat ${remote}/screen.xml`);return {xml,tree:readCollectorTree(xml,{run,caseId,packageName:pkg,after:0})};}
function screenshot(name){fs.writeFileSync(path.join(out,name+'.png'),call(['exec-out','screencap','-p'],{encoding:null,maxBuffer:15e6}),{flag:'wx'});}
let notificationBefore, touch;
const traces=[];let failure=null,collectorStarted=false,collectorFinished=false,drive,record,logs;
const started=new Date().toISOString();
try{
 write('install-admission',requireHybridStartBudget({nowMs:Date.now(),deadlineMs:Date.parse(authority.deadline),stage:'beforeInstall'}));
 [apk.apk,contract.collector,...contract.inputs,...apk.inputs].forEach(check);
 assert.equal(read(`${rel}/setup.json`).api,35);requireExactAndroidPackage(shell('pm list packages com.google.android.marvin.talkback'),'com.google.android.marvin.talkback');
 assert(call(['install','-r',path.join(ROOT,apk.apk.path)],{timeout:120000}).includes('Success'));
 const installed=shell(`pm path ${pkg}`).split('\n')[0].replace('package:','');assert.equal(shell(`sha256sum ${installed}`).split(/\s/)[0],apk.apk.sha256);write('installed',{path:installed,sha256:apk.apk.sha256,at:new Date().toISOString()});
 assert.equal(shell(`pm clear ${pkg}`),'Success');shell(`settings put system font_scale 2.0`);shell(`run-as ${pkg} mkdir -p ${bridge}`);
 const identity={run,journey:caseId,width:360,height:800,font_scale:2,apk_sha256:apk.apk.sha256,source_fingerprint:contract.source_fingerprint};write('identity',identity);call(['push',path.join(out,'identity.json'),'/data/local/tmp/d122-r82-identity.json']);shell(`run-as ${pkg} cp /data/local/tmp/d122-r82-identity.json ${bridge}/identity.json`);
 logs=worker('logcat',adb,['-s',serial,'logcat','-v','threadtime','-T','1']);
 const args=['drive','--no-pub','--driver=test_driver/day122_host_driver.dart','--target=integration_test/day122_passive_home_native_test.dart',`--use-application-binary=../${apk.apk.path}`,'-d',serial];
 const observerDispatch=performance.now();
 drive=worker('drive','cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{D122_HOST_OUTPUT:out});
 let observerClock=observerDispatch;
 const ready=await until(()=>{if(drive.closed)throw Error('Driver exited before READY');const polled=performance.now();const observed=jsonBridge('ready');if(!observed)observerClock=polled;return observed;},60000,'Passive entry READY missing');write('ready',ready);assert.equal(ready.run,run);
 const talkback='com.google.android.marvin.talkback';const packageBefore=shell('dumpsys package '+talkback);fs.writeFileSync(path.join(out,'talkback-package-before.txt'),packageBefore,{flag:'wx'});notificationBefore=permissionSnapshot(packageBefore);write('talkback-permission-before',notificationBefore);shell('pm grant '+talkback+' '+notificationPermission);assert.equal(permissionSnapshot(shell('dumpsys package '+talkback)).granted,true);
 shell('settings put secure enabled_accessibility_services com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService');shell('settings put secure accessibility_enabled 1');shell('settings put secure touch_exploration_enabled 1');
 const bound=await awaitTalkBackReady({readState:async()=>({services:shell('dumpsys accessibility'),touch:shell('settings get secure touch_exploration_enabled'),enabled:shell('settings get secure accessibility_enabled'),configured:shell('settings get secure enabled_accessibility_services')}),record:s=>fs.appendFileSync(path.join(out,'talkback-readiness.jsonl'),JSON.stringify({at:new Date().toISOString(),...s})+'\n')});fs.writeFileSync(path.join(out,'service-before.txt'),bound.services,{flag:'wx'});
 const initial=await query(1,'home-first-pet-selected');
 assert(!shell('ps -A -o ARGS').split('\n').some(x=>x.includes('Day103AccessibilityDump')),'No competing collector');
 const jar='/data/local/tmp/d103-r82-collector.jar';call(['push',path.join(ROOT,contract.collector.path),jar]);assert.equal(shell('sha256sum '+jar).split(/\s/)[0],contract.collector.sha256);
 const mapping=mapPrimaryTouch(shell('dumpsys input'),shell('getevent -lp'));
 assert.equal(mapping.status,'PRIMARY_TOUCH_BOUND','Cannot distinguish the primary touchscreen');
 const touchNode=mapping.binding.node;
 assert(/^\/dev\/input\/event\d{1,3}$/.test(touchNode));
 assert.equal(shell(`test -r ${touchNode} && echo READABLE`),'READABLE');
 write('touch-binding',mapping);
 const collectorDispatch=performance.now();
 shell(`mkdir ${remote}`);shell(`setsid env CLASSPATH=${jar} app_process /system/bin Day103AccessibilityDump observe --output ${remote}/screen.xml --expected-package ${pkg} --run-id ${run} --case-id ${caseId} --ready-timeout-ms 5000 --observe-ms 115000 >${remote}/stdout.log 2>${remote}/stderr.log </dev/null & echo $! > ${remote}/pid`);collectorStarted=true;
 await until(()=>{const events=collectorEvents(shell(`if test -f ${remote}/screen.xml.events.jsonl; then cat ${remote}/screen.xml.events.jsonl; else echo PENDING; fi`));const terminal=events.find(e=>e.stage==='FINISHED');if(terminal)throw Error('Collector terminated before READY: '+JSON.stringify(terminal));return events.some(e=>e.stage==='READY');},8000,'Collector not READY');
 const collectorReadyAt=performance.now();
 const own=read(`${rel}/owner.json`);fs.writeFileSync(path.join(root,'device-owner.json'),JSON.stringify({...own,serial,run_id:run},null,2),{flag:'wx'});
 const recorderDispatch=performance.now();
 record=worker('recorder',process.execPath,[path.join(ROOT,'scripts/qa/day103/record-android-stream.mjs'),root,path.join(out,'video'),'120']);
 await until(()=>fs.existsSync(path.join(out,'video/ready.json'))&&read(`${rel}/native/video/ready.json`).status==='STREAM_FRAME_DECODED',15000,'Recorder no decoded first frame');
 const recorderReadyAt=performance.now();
 screenshot('1-home-before');
 const readEvents=()=>collectorEvents(shell(`cat ${remote}/screen.xml.events.jsonl`));
 const currentEvents=readEvents();
 const collectorPid=currentEvents.find(e=>e.stage==='READY')?.pid;
 // Compare against the collector's Android uptime epoch, not host time or
 // /proc/uptime (which can include time spent in device suspend).
 const deviceUptime=snapshot().tree.uptime;
 // Observe only the mapped touchscreen. Process memory holds raw records;
 // the journal retains only contact phase and monotonic timestamp.
 const touchStart=performance.now();
 const child=spawn(adb,['-s',serial,'shell','timeout','97','getevent','-lt',touchNode],
   {windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:110000});
 let stdout='',stderr='',fault=null;
 child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
 child.stdout.on('data',data=>{if(stdout.length+data.length>256*1024){fault='TOUCH_STREAM_TOO_LARGE';child.kill();return;}stdout+=data;});
 child.stderr.on('data',data=>{stderr=(stderr+data).slice(-8192);});
 touch=new Promise(resolve=>{child.once('error',()=>{fault='TOUCH_WATCHDOG_OR_SPAWN_FAILURE';});
  child.once('close',code=>{
    try {assert(!fault,fault);const observed=summarizeTouchObservation({exitCode:code,stdout,stderr});
      write('touch-witness',{...observed,run,case_id:caseId,binding:mapping.binding,exit_code:code});resolve(true);
    } catch(error){write('touch-witness',{status:'TOUCH_OBSERVATION_FAILED',run,case_id:caseId,exit_code:code,reason:error.message,talkback_acceptance:false});resolve(false);}
    finally{stdout='';stderr='';}
  });
 });
 await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});
 assert.equal(child.exitCode,null,'Touch observer stopped before operator admission');
 const operatorWindow=admitOperatorWindow({now:performance.now(),deviceUptime,
  collectorEnd:collectorDispatch+115000,recorderEnd:recorderDispatch+120000,
  latestCaptureEnd:Math.max(collectorReadyAt+115000,recorderReadyAt+120000),
  observerEnd:observerClock+180000,firstFrameDecoded:true,
  collectorReady:Number.isInteger(collectorPid)&&!currentEvents.some(e=>e.stage==='FINISHED'),
  recorderActive:!record.closed&&record.child.exitCode===null});
 assert(performance.now()+operatorWindow.windowMs+5000<=touchStart+97000,'Touch observer does not cover operator window');
 const deadlineUtc=new Date(Date.now()+operatorWindow.windowMs).toISOString();
 write('operator-window',{...operatorWindow,deadline_utc:deadlineUtc,run,case_id:caseId});
 const checkpoints={};
 // Operator uses a single native touch on visible Mochi to synchronize the first focus.
 // The next three checkpoints still need genuine TalkBack focus and app outcomes.
 async function observe(name,label,after) {
  let rejection='No post-admission focus observed';
  while(performance.now()<operatorWindow.end){
   if(drive.closed||record.closed)throw Error('Capture worker stopped before '+name);
   let captured;
   try {
    const sample=snapshot();
    assertWithinOperatorWindow(operatorWindow,performance.now(),sample.tree.uptime,after);
    const {node}=exactTouchTarget(sample.tree,label,{packageName:pkg,focus:true});
    const events=readEvents().filter(e=>e.run_id===run&&e.case_id===caseId&&e.pid===collectorPid);
    requireFocusEvent(events,{label,packageName:pkg,window:Number(node['window-id']),
      before:Math.max(operatorWindow.deviceUptime,after)+1,after:sample.tree.uptime});
    assertWithinOperatorWindow(operatorWindow,performance.now(),sample.tree.uptime,after);
    captured=sample;
   } catch(e) { rejection=e.message; }
   if(captured){
    checkpoints[name]=captured.xml;
    fs.writeFileSync(path.join(out,name+'.xml'),captured.xml,{flag:'wx'});
    traces.push({name,device_uptime_ms:captured.tree.uptime,label});
    return captured.tree.uptime;
   }
   await sleep(150);
  }
  write('operator-timeout',{name,label,rejection,deadline_utc:deadlineUtc,checkpoints:traces});
  throw Error('Operator window expired before '+name+': '+rejection);
 }
 console.log('OPERATOR_READY '+JSON.stringify({window_ms:operatorWindow.windowMs,deadline_utc:deadlineUtc}));
 const m=await observe('mochi','Mochi, tình trạng KHỎE',0);
 console.log('MOCHI_CAPTURED');
 const p=await observe('bap','Bắp, tình trạng KHỎE',m);
 console.log('BAP_CAPTURED');
 const d=await observe('detail','Back',p);
 const detail=await query(2,'second-pet-detail');
 console.log('DETAIL_CAPTURED');
 await observe('returned','Bắp, tình trạng KHỎE',d);
 screenshot('3-home-after-back');
 console.log('RETURN_CAPTURED');
 await until(()=>shell(`grep FINISHED ${remote}/screen.xml.events.jsonl || true`).includes('"stage":"FINISHED"'),100000,'Collector terminal missing');
 call(['pull',remote,path.join(out,'collector')],{timeout:15000});const events=fs.readFileSync(path.join(out,'collector/screen.xml.events.jsonl'),'utf8').trim().split(/\r?\n/).map(JSON.parse);const finished=events.findLast(e=>e.stage==='FINISHED');assert.equal(finished?.exit_code,0);assert.equal(finished.cleanup_complete,true);collectorFinished=true;
 assert.equal(await Promise.race([record.done,sleep(20000).then(()=>-99)]),0,'Recorder terminal failed');
 const after=shell('dumpsys accessibility');fs.writeFileSync(path.join(out,'service-after.txt'),after,{flag:'wx'});assert.match(after,/Bound services:\{Service\[label=TalkBack[,\]]/);assert.equal(shell('settings get secure touch_exploration_enabled'),'1');
 requireFinalQueryWindow({returned:'MATCHED_RETURN_FOCUS',collector:'FINISHED_CLEAN',recorder:'CLOSED_WITH_VIDEO',remainingMs:180000-(performance.now()-observerClock)});
 const back=await query(3,'home-retains-second-pet');assert.equal(back.selected_pet_id,'bap');
 assert.equal(await Promise.race([drive.done,sleep(30000).then(()=>-99)]),0,'Passive drive terminal failed');
 const actionEvents=events.filter(e=>e.stage!=='EVENT'||e.event_time>operatorWindow.deviceUptime);
 const correlation=verifyHomeFocusAndOutcome({run,packageName:pkg,events:actionEvents,checkpoints,observations:[initial,detail,back]});
 write('machine-oracles',{correlation,input_method:'NATIVE_EMULATOR_OPERATOR',decision:'MACHINE_ORACLES_MET_VISUAL_REVIEW_REQUIRED',run,case_id:caseId,actions:traces.length,observations:3,font_scale:2,source_fingerprint:contract.source_fingerprint,apk:apk.apk,collector:contract.collector,backend:'LOCAL_FIXTURE',video_review:'REQUIRED',talkback_acceptance:false});
}catch(e){failure=String(e.stack??e);}
finally{
 const cleanupErrors=[];
 if(touch && !await touch)cleanupErrors.push('Passive touch observation did not terminate normally');
 if(collectorStarted&&!collectorFinished){try{await until(()=>shell(`grep FINISHED ${remote}/screen.xml.events.jsonl || true`).includes('"stage":"FINISHED"'),100000,'Collector did not finish');call(['pull',remote,path.join(out,'collector-failure')],{timeout:15000});}catch(e){cleanupErrors.push(String(e));}}
 if(record){
  try{
   if(!record.closed)await until(()=>record.closed,40000,'Recorder did not finish before restore');
   assert.equal(record.exit,0,'Recorder did not exit cleanly before restore');
   write('capture-before-restore',{record_closed:true,recorder_exit:record.exit,at:new Date().toISOString()});
  }catch(e){
   cleanupErrors.push('Recorder boundary: '+String(e));
   if(!record.closed){
    try{stopOwnedProcess({owner:record.owner,closed:()=>record.closed,lookup:()=>owner(record.child.pid),terminate:()=>execFileSync('taskkill.exe',['/PID',String(record.child.pid),'/T','/F'],{windowsHide:true,timeout:15000,stdio:'pipe'})});
      await until(()=>record.closed,5000,'Owned recorder tree did not close');
    }catch(stopError){cleanupErrors.push(String(stopError));}
   }
  }
 }
 try{fs.writeFileSync(path.join(out,'service-finally.txt'),shell('dumpsys accessibility'),{flag:'wx'});}catch(e){cleanupErrors.push(String(e));}
 if(notificationBefore&&(!record||record.closed)){try{const tb='com.google.android.marvin.talkback';shell('settings delete secure enabled_accessibility_services');shell('settings put secure accessibility_enabled 0');shell('pm '+(notificationBefore.granted?'grant':'revoke')+' '+tb+' '+notificationPermission);for(const [field,flag] of [['user_set','user-set'],['user_fixed','user-fixed']]){shell('pm clear-permission-flags '+tb+' '+notificationPermission+' '+flag);if(notificationBefore[field])shell('pm set-permission-flags '+tb+' '+notificationPermission+' '+flag);}const dump=shell('dumpsys package '+tb);fs.writeFileSync(path.join(out,'talkback-package-restored.txt'),dump,{flag:'wx'});const restored=permissionSnapshot(dump);assert.deepEqual(restored,notificationBefore);write('talkback-permission-restore',{decision:'PASS',before:notificationBefore,after:restored});}catch(e){cleanupErrors.push('TalkBack notification permission restore: '+String(e));}}
 if(notificationBefore&&record&&!record.closed)cleanupErrors.push('Permission restore not attempted while recorder open');
 for(const w of workers){try{if(!w.closed){if(w.name==='recorder')await Promise.race([w.done,sleep(20000)]);if(!w.closed)stopOwnedProcess({owner:w.owner,closed:()=>w.closed,lookup:()=>owner(w.child.pid),terminate:()=>execFileSync('taskkill.exe',['/PID',String(w.child.pid),'/T','/F'],{windowsHide:true,timeout:15000,stdio:'pipe'})});await Promise.race([w.done,sleep(5000).then(()=>{throw Error('Worker not closed');})]);}}catch(e){cleanupErrors.push(w.name+': '+String(e));}}
 write('runtime-result',{started_at:started,finished_at:new Date().toISOString(),failure,actions:traces.length,collector_finished:collectorFinished,cleanup_errors:cleanupErrors,day122:'BLOCKED',day123:'NOT_STARTED'});
 if(cleanupErrors.length)process.exitCode=1;
}
if(failure){console.error(failure);process.exitCode=1;}
