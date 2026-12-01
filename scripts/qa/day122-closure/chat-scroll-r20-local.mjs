// Local QA-only repro and one correction. Never builds or dispatches a device.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261102-chat-scroll',out=path.join(ROOT,rel);
const files=['mobile/integration_test/day122_closure_journeys.dart','mobile/test/qa/day122_closure_journey_test.dart'];
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
function protectedSource(){const b=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');const pins=inventory().filter(p=>b.source.some(q=>p.path===q.path));assert.equal(pins.length,852);assert.equal(fingerprint(pins),b.source_fingerprint);return fingerprint(pins);}
const mode=process.argv[2];
if(mode==='init') {
 assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
 for(const file of files)fs.copyFileSync(path.join(ROOT,file),path.join(out,path.basename(file)+'.before'));
 write('baseline',{at:new Date().toISOString(),files:files.map(ref),source852:protectedSource(),max_corrections:1,builds:0,boots:0,native_entries:0,model_api_calls:0,scope:'Local reproduction and QA scroll correction only; not extension of expired R20',publication:ref('output-evidence/ui-v033-v034-runtime/day-122/publication-20261102-r20-terminal/manifest.json')});
} else if(mode==='seal') {
 for(const [name,code] of Object.entries({'red-ime-ready':1,'green-final':0,'focused-final':0,analyze:0}))assert.equal(read(`${rel}/${name}.json`).exit_code,code);
 const red=read(`${rel}/red-ime-ready.json`),green=read(`${rel}/green-final.json`);
 assert.equal(red.inputs[0].sha256,read(`${rel}/baseline.json`).files[0].sha256);
 assert.equal(red.inputs[1].sha256,green.inputs[1].sha256,'same regression test');
 for(const n of ['green-final','focused-final','analyze'])assert.deepEqual(read(`${rel}/${n}.json`).inputs,files.map(ref));
 write('validation',{at:new Date().toISOString(),decision:'PASS_LOCAL_CHAT_SCROLL_REGRESSION_ONLY',source852:protectedSource(),inputs:files.map(ref),red_exit:1,green_exit:0,focused_exit:0,analyze_exit:0,builds:0,native_entries:0,device_retest:'NOT_RUN',qa_apk_rebuild_required:true,day122:'BLOCKED',day123:'NOT_STARTED'});
 const artifacts=fs.readdirSync(out).sort().map(n=>ref(path.join(out,n)));await new Promise(r=>setTimeout(r,250));artifacts.forEach(p=>assert.deepEqual(ref(p.path),p));
 write('manifest',{at:new Date().toISOString(),artifacts,local_only:true,writer_stability_checked:true});console.log(JSON.stringify({manifest:ref(`${rel}/manifest.json`)}));
} else {
 const args={'red-repro':['test','--no-pub','--reporter=expanded','test/qa/day122_closure_journey_test.dart','--plain-name=scroll'],green:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_journey_test.dart','--plain-name=scroll'],focused:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_recipe_test.dart','test/qa/day122_closure_journey_test.dart','test/qa/day122_closure_stage_test.dart','test/qa/day122_closure_capture_sync_test.dart'],analyze:['analyze','--no-pub','integration_test/day122_closure_journeys.dart','test/qa/day122_closure_journey_test.dart']}[mode];
 const selectedArgs=['red-ime-ready','green-final'].includes(mode)?['test','--no-pub','--reporter=expanded','test/qa/day122_closure_journey_test.dart','--plain-name=scroll']:mode==='focused-final'?['test','--no-pub','--reporter=expanded','test/qa/day122_closure_recipe_test.dart','test/qa/day122_closure_journey_test.dart','test/qa/day122_closure_stage_test.dart','test/qa/day122_closure_capture_sync_test.dart']:args;
 assert(selectedArgs && !fs.existsSync(path.join(out,mode+'.json')) && !fs.existsSync(path.join(out,'manifest.json')));protectedSource();
 const lock=path.join(ROOT,'mobile/.day122-closure-flutter.lock'),fd=fs.openSync(lock,'wx');fs.writeFileSync(fd,JSON.stringify({pid:process.pid,scope:rel,mode}));
 try {
  const started=new Date().toISOString(),r=spawnSync('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${selectedArgs.join(' ')}`],{cwd:path.join(ROOT,'mobile'),encoding:'utf8',windowsHide:true,timeout:180000,maxBuffer:8e6});
  for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`${mode}.${stream}.log`),r[stream]??'',{flag:'wx'});
  write(mode,{started_at:started,finished_at:new Date().toISOString(),command:['flutter',...selectedArgs],exit_code:r.status,error:r.error?.message??null,inputs:files.map(ref)});
  const isRed=['red-repro','red-ime-ready'].includes(mode);
  assert(!r.error);assert.equal(r.status,isRed?1:0,r.stdout+r.stderr);
  assert.match(r.stdout,isRed?/Found 0 widgets with text/ :mode==='analyze'?/No issues found!/ :/All tests passed!/);
  console.log(JSON.stringify({mode,exit_code:r.status,local_only:true}));
 }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
