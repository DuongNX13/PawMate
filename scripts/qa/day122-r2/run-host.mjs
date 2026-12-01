import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {abs,save,OUT} from './init.mjs';
import {ROOT,ref} from '../day113/reconcile.mjs';
import {validateCheckpoint} from './checkpoint-contract.mjs';
const adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const pkg='com.pawmate.pawmate_mobile';
const bridge='files/day122-r2';
const shell=command=>execFileSync(adb,['-s','emulator-5556','shell',command],{encoding:'utf8',timeout:10000});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const mode=process.argv[2];
if(['fixture-host122','fixture-readback122','fixture-refresh122'].includes(mode)) {
 const refresh=mode==='fixture-refresh122';
 const attempt=refresh?process.argv[3]:null;
 if(refresh)assert(/^host-[a-z0-9-]+$/.test(attempt));
 const host='output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/production-debug.apk';
 const install=refresh?`${OUT}/host-canary-1/instrumented.apk`:host;
 if(refresh){const result=execFileSync(adb,['-s','emulator-5556','install','-r',path.join(ROOT,install)],{encoding:'utf8',timeout:120000});assert(result.includes('Success'));}
 if(mode==='fixture-host122'){
  const result=execFileSync(adb,['-s','emulator-5556','install','-r',path.join(ROOT,host)],{encoding:'utf8',timeout:120000});
  assert(result.includes('Success'));
 }
 const fixture='mobile/test/fixtures/images/golden_retriever_hero_v1.png';
 const temp='/data/local/tmp/day122-r2-hero.png';
 if(mode==='fixture-host122' || refresh){
  execFileSync(adb,['-s','emulator-5556','push',path.join(ROOT,fixture),temp],{timeout:30000});
  shell(`chmod 644 ${temp}`);
 }
 const cwd=shell(`run-as ${pkg} pwd`).trim();
 assert(['/data/user/0/'+pkg,'/data/data/'+pkg].includes(cwd),'Observed package UID home');
 if(mode==='fixture-host122' || refresh){
  shell(`run-as ${pkg} mkdir -p ${bridge}`);
  shell(`run-as ${pkg} cp ${temp} ${bridge}/hero.png`);
 }
 const hash=shell(`run-as ${pkg} sha256sum ${bridge}/hero.png`).trim();
 assert(hash.startsWith(ref(fixture).sha256));
 const bytes=execFileSync(adb,['-s','emulator-5556','exec-out','run-as',pkg,'cat',`${bridge}/hero.png`],{timeout:15000,maxBuffer:4*1024*1024});
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),ref(fixture).sha256);
 save(refresh?`${attempt}-fixture.json`:'fixture-preflight.json',{at:new Date().toISOString(),observed_home:cwd,path:`${bridge}/hero.png`,fixture:ref(fixture),device_hash:hash,readback_bytes:bytes.length,readback_hash_matches:true,installed_apk:ref(install)});
 console.log('Exact fixture round-trip verified under observed application UID');
}
if(mode==='run-host122') {
 const name=process.argv[3],selection=process.argv[4],width=process.argv[5]??'390',height=process.argv[6]??'844';
 const stress=process.argv[7]==='stress';
 assert(/^host-[a-z0-9-]+$/.test(name));assert(/^[A-Za-z0-9,-]+$/.test(selection));
 assert(fs.existsSync(abs('fixture-preflight.json')),'Preflight first');
 const out=abs(name);assert(!fs.existsSync(out));fs.mkdirSync(out);
 const pending=shell(`run-as ${pkg} ls ${bridge}`).trim().split(/\s+/);
 assert(!pending.includes('pending.json'),'Previous checkpoint not acknowledged');
 for(const entry of pending.filter(s=>/^ack-\d+\.json$/.test(s)))shell(`run-as ${pkg} rm ${bridge}/${entry}`);
 const started=new Date().toISOString();
 const target=stress?'day122_host_stress_test.dart':'day122_host_checkpoint_test.dart';
 const inputs=[`mobile/integration_test/${target}`,'mobile/test_driver/day122_host_driver.dart','scripts/qa/day122-r2/run-host.mjs','scripts/qa/day122-r2/checkpoint-contract.mjs'].map(ref);
 save(`${name}-inputs.json`,{at:new Date().toISOString(),inputs,stress});
 const args=['drive','--no-pub','--driver=test_driver/day122_host_driver.dart',`--target=integration_test/${target}`,'-d','emulator-5556',`--dart-define=D122_RUN=${name}`,`--dart-define=D122_FAMILIES=${selection}`,`--dart-define=D122_WIDTH=${width}`,`--dart-define=D122_HEIGHT=${height}`];
 const stdout=fs.createWriteStream(path.join(out,'stdout.log'),{flags:'wx'}),stderr=fs.createWriteStream(path.join(out,'stderr.log'),{flags:'wx'});
 const child=spawn('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{cwd:'D:/mp/PawMate/mobile',env:{...process.env,D122_HOST_OUTPUT:out},windowsHide:true,stdio:['ignore','pipe','pipe']});
 child.stdout.pipe(stdout);child.stderr.pipe(stderr);
 let apkPinned=false;
 child.stdout.on('data',chunk=>{
  if(!apkPinned && chunk.toString().includes('Built build')){
   fs.copyFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk'),path.join(out,'instrumented.apk'),fs.constants.COPYFILE_EXCL);
   apkPinned=true;
  }
 });
 let exit=null;child.on('exit',code=>exit=code??-1);
 const seen=new Set();let captureError=null;const deadline=Date.now()+15*60*1000;
 while(exit===null && Date.now()<deadline){
  let request;
  try{const raw=shell(`run-as ${pkg} sh -c 'if test -f ${bridge}/pending.json; then cat ${bridge}/pending.json; fi'`);if(!raw.trim()){await delay(300);continue;}request=JSON.parse(raw);}catch{await delay(300);continue;}
  if(seen.has(request.sequence)){await delay(100);continue;}
  try {
   const expected={run:name,families:selection.split(','),width:Number(width),height:Number(height),stress};
   validateCheckpoint(request,expected);
   const key=`${String(request.sequence).padStart(3,'0')}-${request.id}-${request.stage}`;
   // Give compositor an actual host-time frame interval while Flutter waits
   // inside runAsync. No test image conversion, ACTION_CLICK or fake pixels.
   await delay(350);
   const png=execFileSync(adb,['-s','emulator-5556','exec-out','screencap','-p'],{timeout:15000,maxBuffer:15e6});
   validateCheckpoint(request,expected,png);
   const second=JSON.parse(shell(`run-as ${pkg} cat ${bridge}/pending.json`));
   assert.deepEqual(second,request,'Checkpoint changed while capturing');
   fs.writeFileSync(path.join(out,`${key}.png`),png,{flag:'wx'});
   fs.writeFileSync(path.join(out,`${key}.json`),JSON.stringify({...request,host_capture_at:new Date().toISOString(),png_sha256:crypto.createHash('sha256').update(png).digest('hex'),visual_review:'REQUIRED'},null,2)+'\n',{flag:'wx'});
   const ack={run:name,id:request.id,sequence:request.sequence};
   const local=path.join(out,`ack-${request.sequence}.json`);fs.writeFileSync(local,JSON.stringify(ack),{flag:'wx'});
   const remote=`/data/local/tmp/day122-r2-ack-${request.sequence}.json`;
   execFileSync(adb,['-s','emulator-5556','push',local,remote],{timeout:15000});shell(`chmod 644 ${remote}`);
   shell(`run-as ${pkg} cp ${remote} ${bridge}/ack-${request.sequence}.json`);
   seen.add(request.sequence);console.log(`Captured ${request.id}/${request.stage}`);
  }catch(error){captureError=error.message;console.error(captureError);break;}
 }
 if(exit===null){execFileSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{timeout:10000});await delay(500);}
 await new Promise(r=>stdout.end(r));await new Promise(r=>stderr.end(r));
 const apk='mobile/build/app/outputs/flutter-apk/app-debug.apk';
 if(!apkPinned && fs.existsSync(path.join(ROOT,apk)))fs.copyFileSync(path.join(ROOT,apk),path.join(out,'instrumented.apk'),fs.constants.COPYFILE_EXCL);
 save(`${name}-result.json`,{started_at:started,ended_at:new Date().toISOString(),exit_code:exit,capture_error:captureError,checkpoints:seen.size,command:args,cwd:'D:/mp/PawMate/mobile',apk:ref(`${OUT}/${name}/instrumented.apk`),apk_binding:apkPinned?'BUILD_STDOUT_BEFORE_DEVICE_EXECUTION':'POST_RUN_PRESERVED',visual:'REVIEW_REQUIRED',talkback:false});
 assert.equal(exit,0);assert.equal(captureError,null);assert.equal(seen.size,selection.split(',').length*2);
 console.log(JSON.stringify({exit:0,checkpoints:seen.size,visual_review:'REQUIRED'}));
}
