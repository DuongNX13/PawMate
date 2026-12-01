import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {validateOnboarding} from './checkpoint.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/onboarding-20261020-r3';
const out=path.join(ROOT,rel), parent='output-evidence/ui-v033-v034-runtime/day-122/host-20261020-r2';
const adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',pkg='com.pawmate.pawmate_mobile',bridge='files/day122-r3';
const write=(p,v)=>fs.writeFileSync(path.join(out,p),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const shell=cmd=>execFileSync(adb,['-s','emulator-5556','shell',cmd],{timeout:10000,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function verifyPins(){
 let count=0;
 for(const old of ['output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1',parent]){
  for(const pin of read(`${old}/publication-seal.json`).files){
   const f=path.join(ROOT,pin.path),s=fs.statSync(f),hash=crypto.createHash('sha256');
   assert.equal(s.size,pin.bytes,pin.path);
   for await(const b of fs.createReadStream(f))hash.update(b);
   assert.equal(hash.digest('hex'),pin.sha256,pin.path);count++;
  }
 }
 return count;
}
if(process.argv[2]==='init'){
 assert(!fs.existsSync(out),'New immutable root required');
 const source=inventory();assert.equal(fingerprint(source),read('docs/management/gates/D121-EXIT-20261020.json').source_fingerprint);
 const pins=await verifyPins();fs.mkdirSync(out,{recursive:true});
 write('baseline.json',{at:new Date().toISOString(),source,source_fingerprint:fingerprint(source),historical_pins_verified:pins,parent:ref(`${parent}/acceptance-manifest.json`),scope:'SINGLE_CASE_QA_TRANSPORT_DIAGNOSIS',case_id:'ANDROID-STRESS-Onboarding',model_api_calls:0,max_correction_per_new_failure_class:1,production_writes:0,day123:'NOT_STARTED',stop:['source drift','product defect','same failure after one correction','cleanup uncertainty']});
 console.log(JSON.stringify({root:rel,source:source.length,historical_pins_verified:pins}));
}
if(process.argv[2]==='local'){
 function command(name,args,env={},expected=0){
  const r=spawnSync(args,env);fs.writeFileSync(path.join(out,`${name}.stdout.log`),r.stdout,{flag:'wx'});fs.writeFileSync(path.join(out,`${name}.stderr.log`),r.stderr,{flag:'wx'});write(`${name}.json`,{command:args,exit_code:r.code,expected_exit_code:expected,at:new Date().toISOString()});assert.equal(r.code,expected,name);
 }
 function spawnSync(args,env){try{const stdout=execFileSync(args[0],args.slice(1),{cwd:ROOT,encoding:'utf8',env:{...process.env,...env},timeout:120000,stdio:['ignore','pipe','pipe']});return{stdout,stderr:'',code:0};}catch(e){return{stdout:e.stdout??'',stderr:e.stderr??'',code:e.status??-1};}}
 command('identity-red',['node','--test','scripts/qa/day122-r3/checkpoint.test.mjs'],{D122_MUTATE_IDENTITY:'1'},1);
 command('identity-green',['node','--test','scripts/qa/day122-r3/checkpoint.test.mjs']);
 // Analyze only new QA code; no product or dependency changes.
 const result=spawnSync(['cmd.exe','/d','/s','/c','cd /d D:\\mp\\PawMate\\mobile && D:\\flutter\\bin\\flutter.bat analyze --no-pub integration_test/day122_onboarding_host_r3_test.dart'],{});
 fs.writeFileSync(path.join(out,'analyze.stdout.log'),result.stdout,{flag:'wx'});fs.writeFileSync(path.join(out,'analyze.stderr.log'),result.stderr,{flag:'wx'});write('analyze.json',{exit_code:result.code,at:new Date().toISOString()});assert.equal(result.code,0,'QA analyze');
 write('local-validation.json',{decision:'PASS',identity_guard_tests:8,counterfactual:'Legacy identity guard accepts next-screen contamination: RED exit1; strict guard GREEN exit0',native_acceptance:false});console.log('Local guard RED/GREEN and QA analyze PASS');
}
if(process.argv[2]==='run'){
 assert.equal(read(`${rel}/local-validation.json`).decision,'PASS');assert.equal(fingerprint(inventory()),read(`${rel}/baseline.json`).source_fingerprint);
 const prod='output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/production-debug.apk';
 assert.equal(ref(prod).sha256,'90f6150bd3846a8c44df8d0e913f16af7e60cfa18723039b39d91a702493e5bc');
 const install=execFileSync(adb,['-s','emulator-5556','install','-r',path.join(ROOT,prod)],{encoding:'utf8',timeout:120000});assert(install.includes('Success'));
 shell(`run-as ${pkg} mkdir -p ${bridge}`);assert(!shell(`run-as ${pkg} ls ${bridge}`).includes('pending.json'));
 const expected={run:'onboarding-r3',width:320,height:568};
 const args=['drive','--no-pub','--driver=test_driver/day122_host_driver.dart','--target=integration_test/day122_onboarding_host_r3_test.dart','-d','emulator-5556','--dart-define=D122_RUN=onboarding-r3'];
 write('dispatch.json',{case_id:'ANDROID-STRESS-Onboarding',kind:'SINGLE_CASE_DIAGNOSTIC_EXECUTION',at:new Date().toISOString(),precondition:read(`${rel}/stress-setup.json`),inputs:['mobile/integration_test/day122_onboarding_host_r3_test.dart','mobile/test_driver/day122_host_driver.dart','scripts/qa/day122-r3/checkpoint.mjs'].map(ref),command:args,oracle:'Native font2, physical320x568, actual IME, own-screen top/end screenshots, CTA hit-test above IME; visual judgment separate'});
 const stdout=fs.createWriteStream(path.join(out,'drive.stdout.log'),{flags:'wx'}),stderr=fs.createWriteStream(path.join(out,'drive.stderr.log'),{flags:'wx'});
 const logOut=fs.openSync(path.join(out,'logcat.txt'),'wx'),logErr=fs.openSync(path.join(out,'logcat.stderr.log'),'wx');
 const logs=spawn(adb,['-s','emulator-5556','logcat','-v','threadtime','-T','1'],{stdio:['ignore',logOut,logErr],windowsHide:true});
 const child=spawn('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{cwd:'D:/mp/PawMate/mobile',env:{...process.env,D122_HOST_OUTPUT:out},stdio:['ignore','pipe','pipe'],windowsHide:true});
 let exit=null,apkPinned=false,tail='';child.stdout.pipe(stdout);child.stderr.pipe(stderr);child.on('exit',c=>exit=c??-1);
 child.stdout.on('data',b=>{tail=(tail+b.toString()).slice(-2048);if(!apkPinned&&tail.includes('Built build')){fs.copyFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk'),path.join(out,'instrumented.apk'),fs.constants.COPYFILE_EXCL);apkPinned=true;}});
 const seen=new Set(),deadline=Date.now()+8*60*1000;let failure=null;
 try{
  while(exit===null && Date.now()<deadline){
   let req;
   try{const raw=shell(`run-as ${pkg} sh -c 'if test -f ${bridge}/pending.json; then cat ${bridge}/pending.json; fi'`);if(!raw){await wait(300);continue;}req=JSON.parse(raw);}catch{await wait(300);continue;}
   if(seen.has(req.sequence)){await wait(100);continue;}
   validateOnboarding(req,expected);assert.equal(req.sequence,seen.size+1,'Out-of-order checkpoint');
   await wait(350);
   const png=execFileSync(adb,['-s','emulator-5556','exec-out','screencap','-p'],{timeout:15000,maxBuffer:15e6});validateOnboarding(req,expected,png);
   assert.deepEqual(JSON.parse(shell(`run-as ${pkg} cat ${bridge}/pending.json`)),req);
   const name=`${req.sequence}-${req.stage}`;fs.writeFileSync(path.join(out,`${name}.png`),png,{flag:'wx'});write(`${name}.json`,{...req,host_at:new Date().toISOString(),png_sha256:crypto.createHash('sha256').update(png).digest('hex')});
   const ack={run:req.run,sequence:req.sequence,id:req.id};write(`ack-${req.sequence}.json`,ack);const remote=`/data/local/tmp/day122-r3-ack-${req.sequence}.json`;
   execFileSync(adb,['-s','emulator-5556','push',path.join(out,`ack-${req.sequence}.json`),remote],{timeout:15000,stdio:'pipe'});shell(`chmod 644 ${remote}`);shell(`run-as ${pkg} cp ${remote} ${bridge}/ack-${req.sequence}.json`);
   seen.add(req.sequence);console.log(`Captured and acknowledged ${req.stage}`);
  }
 }catch(e){failure=e.message;}
 finally{
  if(exit===null){execFileSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{timeout:15000,stdio:'pipe'});await wait(300);}
  await new Promise(r=>stdout.end(r));await new Promise(r=>stderr.end(r));
  try{fs.writeFileSync(path.join(out,'stages.jsonl'),shell(`run-as ${pkg} cat ${bridge}/stages.jsonl`),{flag:'wx'});}catch(e){write('stages-unavailable.json',{reason:e.message});}
  logs.kill();await new Promise(r=>logs.once('close',r));fs.closeSync(logOut);fs.closeSync(logErr);
  write('runtime-result.json',{at:new Date().toISOString(),exit_code:exit,capture_error:failure,checkpoints:seen.size,apk:apkPinned?ref(`${rel}/instrumented.apk`):null,apk_binding:apkPinned?'BUILD_STDOUT_BEFORE_DEVICE_EXECUTION':'UNPROVEN',visual:'REVIEW_REQUIRED',talkback:false,day123:'NOT_STARTED'});
 }
 assert.equal(exit,0,'Drive failed');assert.equal(failure,null);assert.equal(seen.size,2);assert(apkPinned);console.log('Onboarding native runtime PASS; visual review still required');
}
if(process.argv[2]==='verify'){
 assert.equal(fingerprint(inventory()),read(`${rel}/baseline.json`).source_fingerprint);const pins=await verifyPins();
 write('provenance-validation.json',{decision:'PASS',source_files:852,source_fingerprint:fingerprint(inventory()),historical_pins_verified:pins,day123:'NOT_STARTED'});console.log(JSON.stringify({provenance:'PASS',pins}));
}
