import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
import {permissionSnapshot,notificationPermission,collectorEvents} from './notification-permission.mjs';
import {awaitTalkBackReady} from './talkback-readiness.mjs';
import {requireExactAndroidPackage} from './android-package-list.mjs';
import {observedAdb} from './observed-adb.mjs';
import {stopOwnedProcess} from './process-lifecycle.mjs';
import {readCollectorTree,exactTouchTarget} from './passive-touch-oracle.mjs';
import {verifyHomeFocusAndOutcome} from './hybrid-home-proof.mjs';
import {requireFinalQueryWindow,requireHybridStartBudget} from './hybrid-home-preflight.mjs';
const flags=process.argv.slice(2);
assert(flags.length===0 || (flags.length===1 && flags[0]==='--readiness-only'),'Unknown native run mode');
const readinessOnly=flags.length===1;
const runId=readinessOnly?'closure-r75-passive-readiness':'closure-r74-home-pet';
const runDir=readinessOnly?'closure-20261118-r75-readiness':'closure-20261118-r74-hybrid-home';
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
const adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',bridge='files/day122-passive',remote=`/data/local/tmp/d122-${readinessOnly?'r75':'r74'}-home`;
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const call=(args,options={})=>observedAdb({args:['-s',serial,...args],options:{encoding:'utf8',timeout:10000,...options},identity:{run,caseId,serial,package:pkg},execute:(a,o)=>execFileSync(adb,a,{windowsHide:true,...o}),record:r=>fs.appendFileSync(path.join(out,'adb-commands.jsonl'),JSON.stringify(r)+'\n')});
const shell=s=>call(['shell',s]).trim(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const check=p=>assert.deepEqual(ref(p.path),p);
function owner(pid){const s=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}';if($p){@{pid=$p.ProcessId;start=$p.CreationDate.ToUniversalTime().ToString('o');exe=$p.ExecutablePath;command=$p.CommandLine}|ConvertTo-Json -Compress}`],{windowsHide:true,encoding:'utf8',timeout:5000}).trim();return s?JSON.parse(s):null;}
const workers=[];
function worker(name,exe,args,env={}){const stdout=fs.openSync(path.join(out,name+'.stdout.log'),'wx'),stderr=fs.openSync(path.join(out,name+'.stderr.log'),'wx');const child=spawn(exe,args,{cwd:path.join(ROOT,'mobile'),env:{...process.env,...env},windowsHide:true,stdio:['ignore',stdout,stderr]});const w={name,child,owner:owner(child.pid),closed:false,exit:null};w.done=new Promise(resolve=>child.once('close',code=>{w.closed=true;w.exit=code;fs.closeSync(stdout);fs.closeSync(stderr);resolve(code);}));workers.push(w);write(name+'-owner',{...w.owner,args});return w;}
async function until(fn,ms,message){const end=Date.now()+ms;let last;while(Date.now()<end){const v=await fn();if(v)return v;last=v;await sleep(150);}throw Error(message+': '+String(last));}
function jsonBridge(name){const s=shell(`run-as ${pkg} sh -c 'if test -f ${bridge}/${name}.json; then cat ${bridge}/${name}.json; else echo PENDING; fi'`);return s==='PENDING'?null:JSON.parse(s);}
async function query(sequence,stage){const value={run,sequence,stage};write('query-'+sequence,value);const temp=`/data/local/tmp/d122-r74-query-${sequence}.json`;call(['push',path.join(out,`query-${sequence}.json`),temp]);shell(`run-as ${pkg} cp ${temp} ${bridge}/query-${sequence}.json`);const observed=await until(()=>jsonBridge('observation-'+sequence),5000,'State observation missing');write('observation-'+sequence,observed);assert.equal(observed.run,run);assert.equal(observed.sequence,sequence);assert.equal(observed.stage,stage);assert.equal(observed.input_method,'NONE_OBSERVER_ONLY');return observed;}
function uptime(){return Math.floor(Number(shell('cat /proc/uptime').split(/\s/)[0])*1000);}
function snapshot(){const xml=shell(`cat ${remote}/screen.xml`);return {xml,tree:readCollectorTree(xml,{run,caseId,packageName:pkg,after:0})};}
async function target(label,focus,after=0){let rejection='';return until(()=>{try{const s=snapshot();if(s.tree.uptime<=after)return null;return {...s,target:exactTouchTarget(s.tree,label,{packageName:pkg,focus})};}catch(e){rejection=e.message;fs.writeFileSync(path.join(out,'last-target-error.txt'),rejection);return null;}},5000,'Expected exact target '+label);}
function screenshot(name){fs.writeFileSync(path.join(out,name+'.png'),call(['exec-out','screencap','-p'],{encoding:null,maxBuffer:15e6}),{flag:'wx'});}
let notificationBefore;
const traces=[];let failure=null,collectorStarted=false,collectorFinished=false,drive,record,logs;
const started=new Date().toISOString();
try{
 write('install-admission',requireHybridStartBudget({nowMs:Date.now(),deadlineMs:Date.parse(authority.deadline),stage:'beforeInstall'}));
 [apk.apk,contract.collector,...contract.inputs,...apk.inputs].forEach(check);
 assert.equal(read(`${rel}/setup.json`).api,35);requireExactAndroidPackage(shell('pm list packages com.google.android.marvin.talkback'),'com.google.android.marvin.talkback');
 assert(call(['install','-r',path.join(ROOT,apk.apk.path)],{timeout:120000}).includes('Success'));
 const installed=shell(`pm path ${pkg}`).split('\n')[0].replace('package:','');assert.equal(shell(`sha256sum ${installed}`).split(/\s/)[0],apk.apk.sha256);write('installed',{path:installed,sha256:apk.apk.sha256,at:new Date().toISOString()});
 assert.equal(shell(`pm clear ${pkg}`),'Success');shell(`settings put system font_scale 2.0`);shell(`run-as ${pkg} mkdir -p ${bridge}`);
 const identity={run,journey:caseId,width:360,height:800,font_scale:2,apk_sha256:apk.apk.sha256,source_fingerprint:contract.source_fingerprint};write('identity',identity);call(['push',path.join(out,'identity.json'),'/data/local/tmp/d122-r74-identity.json']);shell(`run-as ${pkg} cp /data/local/tmp/d122-r74-identity.json ${bridge}/identity.json`);
 logs=worker('logcat',adb,['-s',serial,'logcat','-v','threadtime','-T','1']);
 const args=['drive','--no-pub','--driver=test_driver/day122_host_driver.dart','--target=integration_test/day122_passive_home_native_test.dart',`--use-application-binary=../${apk.apk.path}`,'-d',serial];
 drive=worker('drive','cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{D122_HOST_OUTPUT:out});
 const ready=await until(()=>{if(drive.closed)throw Error('Driver exited before READY');return jsonBridge('ready');},60000,'Passive entry READY missing');write('ready',ready);assert.equal(ready.run,run);const observerClock=performance.now();
 const talkback='com.google.android.marvin.talkback';const packageBefore=shell('dumpsys package '+talkback);fs.writeFileSync(path.join(out,'talkback-package-before.txt'),packageBefore,{flag:'wx'});notificationBefore=permissionSnapshot(packageBefore);write('talkback-permission-before',notificationBefore);shell('pm grant '+talkback+' '+notificationPermission);assert.equal(permissionSnapshot(shell('dumpsys package '+talkback)).granted,true);
 shell('settings put secure enabled_accessibility_services com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService');shell('settings put secure accessibility_enabled 1');shell('settings put secure touch_exploration_enabled 1');
 const bound=await awaitTalkBackReady({readState:async()=>({services:shell('dumpsys accessibility'),touch:shell('settings get secure touch_exploration_enabled'),enabled:shell('settings get secure accessibility_enabled'),configured:shell('settings get secure enabled_accessibility_services')}),record:s=>fs.appendFileSync(path.join(out,'talkback-readiness.jsonl'),JSON.stringify({at:new Date().toISOString(),...s})+'\n')});fs.writeFileSync(path.join(out,'service-before.txt'),bound.services,{flag:'wx'});
 const initial=await query(1,'home-first-pet-selected');
 assert(!shell('ps -A -o ARGS').split('\n').some(x=>x.includes('Day103AccessibilityDump')),'No competing collector');
 const jar='/data/local/tmp/d103-r74-collector.jar';call(['push',path.join(ROOT,contract.collector.path),jar]);assert.equal(shell('sha256sum '+jar).split(/\s/)[0],contract.collector.sha256);
 shell(`mkdir ${remote}`);shell(`setsid env CLASSPATH=${jar} app_process /system/bin Day103AccessibilityDump observe --output ${remote}/screen.xml --expected-package ${pkg} --run-id ${run} --case-id ${caseId} --ready-timeout-ms 5000 --observe-ms ${readinessOnly?16000:115000} >${remote}/stdout.log 2>${remote}/stderr.log </dev/null & echo $! > ${remote}/pid`);collectorStarted=true;
 await until(()=>{const events=collectorEvents(shell(`if test -f ${remote}/screen.xml.events.jsonl; then cat ${remote}/screen.xml.events.jsonl; else echo PENDING; fi`));const terminal=events.find(e=>e.stage==='FINISHED');if(terminal)throw Error('Collector terminated before READY: '+JSON.stringify(terminal));return events.some(e=>e.stage==='READY');},8000,'Collector not READY');
 if(readinessOnly){
  assert.equal(initial.selected_pet_id,'mochi');
  assert.equal(initial.mounted_route,'/pets');
  assert.equal(initial.foreground_route_current,true);
  const mochi=await target('Mochi, tình trạng KHỎE',false);
  fs.writeFileSync(path.join(out,'readiness.xml'),mochi.xml,{flag:'wx'});
  await until(()=>shell(`grep FINISHED ${remote}/screen.xml.events.jsonl || true`).includes('"stage":"FINISHED"'),24000,'Collector terminal missing');
  call(['pull',remote,path.join(out,'collector')],{timeout:15000});
  const events=collectorEvents(fs.readFileSync(path.join(out,'collector/screen.xml.events.jsonl'),'utf8'));
  const readyEvent=events.find(e=>e.stage==='READY'),finished=events.at(-1);
  assert(readyEvent && finished?.stage==='FINISHED' && finished.exit_code===0 && finished.cleanup_complete===true);
  assert(events.every(e=>e.run_id===run && e.case_id===caseId && e.pid===readyEvent.pid));
  collectorFinished=true;
  const service=shell('dumpsys accessibility');
  fs.writeFileSync(path.join(out,'service-after.txt'),service,{flag:'wx'});
  assert.match(service,/Bound services:\{Service\[label=TalkBack[,\]]/);
  assert.equal(shell('settings get secure touch_exploration_enabled'),'1');
  write('passive-readiness',{decision:'APP_AND_COLLECTOR_READY',run,case_id:caseId,apk:apk.apk,
    initial,collector:contract.collector,first_target:mochi.target.node['content-desc'],actions:0,video:'NOT_RUN',
    talkback_acceptance:false,fixture_only:true,driver_terminal:'INTENTIONAL_OWNER_CLEANUP_AFTER_INITIAL_OBSERVATION'});
  console.log('PASSIVE_READINESS_OK');
 }else{
 const own=read(`${rel}/owner.json`);fs.writeFileSync(path.join(root,'device-owner.json'),JSON.stringify({...own,serial,run_id:run},null,2),{flag:'wx'});
 record=worker('recorder',process.execPath,[path.join(ROOT,'scripts/qa/day103/record-android-stream.mjs'),root,path.join(out,'video'),'120']);
 await until(()=>fs.existsSync(path.join(out,'video/ready.json'))&&read(`${rel}/native/video/ready.json`).status==='STREAM_FRAME_DECODED',15000,'Recorder no decoded first frame');screenshot('1-home-before');
 const checkpoints={};
 async function observe(name,label,after,limit=85000) {
  const end=performance.now()+limit;
  const captured=await until(()=>{
   if(drive.closed || record.closed)throw Error('Capture worker stopped before '+name);
   try{const sample=snapshot();if(sample.tree.uptime<=after)return null;
    return {...sample,target:exactTouchTarget(sample.tree,label,{packageName:pkg,focus:true})};
   }catch{return null;}
  },Math.min(limit,Math.max(1,end-performance.now())),'Operator checkpoint '+name);
  checkpoints[name]=captured.xml;
  fs.writeFileSync(path.join(out,name+'.xml'),captured.xml,{flag:'wx'});
  traces.push({name,device_uptime_ms:captured.tree.uptime,label});
  return captured.tree.uptime;
 }
 console.log('OPERATOR_READY');
 const m=await observe('mochi','Mochi, tình trạng KHỎE',0,45000);
 console.log('MOCHI_CAPTURED');
 const p=await observe('bap','Bắp, tình trạng KHỎE',m,30000);
 console.log('BAP_CAPTURED');
 const d=await observe('detail','Back',p,30000);
 const detail=await query(2,'second-pet-detail');
 console.log('DETAIL_CAPTURED');
 await observe('returned','Bắp, tình trạng KHỎE',d,30000);
 screenshot('3-home-after-back');
 console.log('RETURN_CAPTURED');
 await until(()=>shell(`grep FINISHED ${remote}/screen.xml.events.jsonl || true`).includes('"stage":"FINISHED"'),100000,'Collector terminal missing');
 call(['pull',remote,path.join(out,'collector')],{timeout:15000});const events=fs.readFileSync(path.join(out,'collector/screen.xml.events.jsonl'),'utf8').trim().split(/\r?\n/).map(JSON.parse);const finished=events.findLast(e=>e.stage==='FINISHED');assert.equal(finished?.exit_code,0);assert.equal(finished.cleanup_complete,true);collectorFinished=true;
 assert.equal(await Promise.race([record.done,sleep(20000).then(()=>-99)]),0,'Recorder terminal failed');
 const after=shell('dumpsys accessibility');fs.writeFileSync(path.join(out,'service-after.txt'),after,{flag:'wx'});assert.match(after,/Bound services:\{Service\[label=TalkBack[,\]]/);assert.equal(shell('settings get secure touch_exploration_enabled'),'1');
 requireFinalQueryWindow({returned:'MATCHED_RETURN_FOCUS',collector:'FINISHED_CLEAN',recorder:'CLOSED_WITH_VIDEO',remainingMs:180000-(performance.now()-observerClock)});
 const back=await query(3,'home-retains-second-pet');assert.equal(back.selected_pet_id,'bap');
 assert.equal(await Promise.race([drive.done,sleep(30000).then(()=>-99)]),0,'Passive drive terminal failed');
 const correlation=verifyHomeFocusAndOutcome({run,packageName:pkg,events,checkpoints,observations:[initial,detail,back]});
 write('machine-oracles',{correlation,input_method:'NATIVE_EMULATOR_OPERATOR',decision:'MACHINE_ORACLES_MET_VISUAL_REVIEW_REQUIRED',run,case_id:caseId,actions:traces.length,observations:3,font_scale:2,source_fingerprint:contract.source_fingerprint,apk:apk.apk,collector:contract.collector,backend:'LOCAL_FIXTURE',video_review:'REQUIRED',talkback_acceptance:false});
 }
}catch(e){failure=String(e.stack??e);}
finally{
 const cleanupErrors=[];
 if(collectorStarted&&!collectorFinished){try{await until(()=>shell(`grep FINISHED ${remote}/screen.xml.events.jsonl || true`).includes('"stage":"FINISHED"'),100000,'Collector did not finish');call(['pull',remote,path.join(out,'collector-failure')],{timeout:15000});}catch(e){cleanupErrors.push(String(e));}}
 try{fs.writeFileSync(path.join(out,'service-finally.txt'),shell('dumpsys accessibility'),{flag:'wx'});}catch(e){cleanupErrors.push(String(e));}
 if(notificationBefore){try{const tb='com.google.android.marvin.talkback';shell('settings delete secure enabled_accessibility_services');shell('settings put secure accessibility_enabled 0');shell('pm '+(notificationBefore.granted?'grant':'revoke')+' '+tb+' '+notificationPermission);for(const [field,flag] of [['user_set','user-set'],['user_fixed','user-fixed']]){shell('pm clear-permission-flags '+tb+' '+notificationPermission+' '+flag);if(notificationBefore[field])shell('pm set-permission-flags '+tb+' '+notificationPermission+' '+flag);}const dump=shell('dumpsys package '+tb);fs.writeFileSync(path.join(out,'talkback-package-restored.txt'),dump,{flag:'wx'});const restored=permissionSnapshot(dump);assert.deepEqual(restored,notificationBefore);write('talkback-permission-restore',{decision:'PASS',before:notificationBefore,after:restored});}catch(e){cleanupErrors.push('TalkBack notification permission restore: '+String(e));}}
 for(const w of workers){try{if(!w.closed){if(w.name==='recorder')await Promise.race([w.done,sleep(20000)]);if(!w.closed)stopOwnedProcess({owner:w.owner,closed:()=>w.closed,lookup:()=>owner(w.child.pid),terminate:()=>execFileSync('taskkill.exe',['/PID',String(w.child.pid),'/T','/F'],{windowsHide:true,timeout:15000,stdio:'pipe'})});await Promise.race([w.done,sleep(5000).then(()=>{throw Error('Worker not closed');})]);}}catch(e){cleanupErrors.push(w.name+': '+String(e));}}
 write('runtime-result',{started_at:started,finished_at:new Date().toISOString(),failure,actions:traces.length,collector_finished:collectorFinished,cleanup_errors:cleanupErrors,day122:'BLOCKED',day123:'NOT_STARTED'});
 if(cleanupErrors.length)process.exitCode=1;
}
if(failure){console.error(failure);process.exitCode=1;}
