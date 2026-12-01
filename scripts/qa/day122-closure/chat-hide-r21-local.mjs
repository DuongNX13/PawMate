import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261102-chat-hide',out=path.join(ROOT,rel);
const files=['mobile/integration_test/day122_closure_journeys.dart','mobile/test/qa/day122_closure_journey_test.dart'];
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
function sourceGuard(){const b=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');const s=inventory().filter(p=>b.source.some(q=>p.path===q.path));assert.equal(s.length,852);assert.equal(fingerprint(s),b.source_fingerprint);return fingerprint(s);}
const mode=process.argv[2];
if(mode==='init'){
 assert(!fs.existsSync(out));fs.mkdirSync(out);
 for(const f of files)fs.copyFileSync(path.join(ROOT,f),path.join(out,path.basename(f)+'.before'));
 write('baseline',{at:new Date().toISOString(),inputs:files.map(ref),source852:sourceGuard(),r21_manifest:ref('output-evidence/ui-v033-v034-runtime/day-122/closure-20261102-r21/manifest.json'),scope:'One local correction of TestTextInput.hide on unregistered integration binding; zero new device/build/boot',max_corrections:1});
}else if(mode==='seal'){
 for(const [n,code] of [['red',1],['green',0],['focused',0],['analyze',0]])assert.equal(read(`${rel}/${n}.json`).exit_code,code);
 const red=read(`${rel}/red.json`),green=read(`${rel}/green.json`);assert.equal(red.inputs[0].sha256,read(`${rel}/baseline.json`).inputs[0].sha256);assert.equal(red.inputs[1].sha256,green.inputs[1].sha256);
 for(const n of ['green','focused','analyze'])assert.deepEqual(read(`${rel}/${n}.json`).inputs,files.map(ref));
 write('validation',{at:new Date().toISOString(),decision:'PASS_LOCAL_CHAT_HIDE_REGRESSION_ONLY',inputs:files.map(ref),source852:sourceGuard(),red_exit:1,green_exit:0,focused_exit:0,analyze_exit:0,builds:0,boots:0,native_entries:0,qa_apk_rebuild_required:true,device_retest:'NOT_RUN',day122:'BLOCKED',day123:'NOT_STARTED'});
 const artifacts=fs.readdirSync(out).map(n=>ref(`${rel}/${n}`));await new Promise(r=>setTimeout(r,250));artifacts.forEach(p=>assert.deepEqual(ref(p.path),p));write('manifest',{at:new Date().toISOString(),artifacts,local_only:true,writer_stability_checked:true});console.log(JSON.stringify(ref(`${rel}/manifest.json`)));
}else{
 const args=['red','green'].includes(mode)?['test','--no-pub','--reporter=expanded','test/qa/day122_closure_journey_test.dart','--plain-name=unregistered']:mode==='focused'?['test','--no-pub','--reporter=expanded','test/qa/day122_closure_recipe_test.dart','test/qa/day122_closure_journey_test.dart','test/qa/day122_closure_stage_test.dart','test/qa/day122_closure_capture_sync_test.dart']:mode==='analyze'?['analyze','--no-pub','integration_test/day122_closure_journeys.dart','test/qa/day122_closure_journey_test.dart']:null;
 assert(args&&!fs.existsSync(path.join(out,'manifest.json'))&&!fs.existsSync(path.join(out,mode+'.json')));sourceGuard();
 const lock=path.join(ROOT,'mobile/.day122-closure-flutter.lock'),fd=fs.openSync(lock,'wx');fs.writeFileSync(fd,JSON.stringify({pid:process.pid,mode,scope:rel}));
 try{const start=new Date().toISOString(),r=spawnSync('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{cwd:path.join(ROOT,'mobile'),windowsHide:true,encoding:'utf8',timeout:180000,maxBuffer:8e6});
  for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`${mode}.${stream}.log`),r[stream]??'',{flag:'wx'});
  write(mode,{started_at:start,finished_at:new Date().toISOString(),command:['flutter',...args],exit_code:r.status,error:r.error?.message??null,inputs:files.map(ref)});
  assert(!r.error);assert.equal(r.status,mode==='red'?1:0,r.stdout+r.stderr);assert.match(r.stdout,mode==='red'?/isRegistered/:mode==='analyze'?/No issues found!/:/All tests passed!/);console.log(JSON.stringify({mode,exit_code:r.status}));
 }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
