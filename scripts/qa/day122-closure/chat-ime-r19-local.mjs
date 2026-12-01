// Local-only correction after R19 was sealed. Never boots or builds a device.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261028-chat-requested-ime',out=path.join(ROOT,rel);
const files=['mobile/integration_test/day122_closure_capture_sync.dart','mobile/test/qa/day122_closure_capture_sync_test.dart'];
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const protectedSource=()=>{
 const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
 const pins=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));
 assert.equal(pins.length,852);assert.equal(fingerprint(pins),baseline.source_fingerprint);return fingerprint(pins);
};
const mode=process.argv[2];
assert(Date.now()<Date.parse('2026-10-28T06:23:18Z'),'R19 total deadline exhausted');
assert.equal(read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261028-r19/publication-validation.json').decision,'PASS_SCOPED_R19_PUBLICATION_ONLY');
if(mode==='init') {
 assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
 for(const file of files)fs.copyFileSync(path.join(ROOT,file),path.join(out,path.basename(file)+'.before'));
 write('baseline',{at:new Date().toISOString(),files:files.map(ref),source852:protectedSource(),builds:0,boots:0,native_entries:0,deadline:'2026-10-28T06:23:18Z',scope:'Pre-fix helper plus new regression test; native proof NOT_RUN',first_wrapper_failure:'Initial baseline mode collided with imported reconcile.mjs CLI baseline branch, exited 1 before diagnostic root creation. One correction: use init mode; no replayed native work.'});
} else {
 protectedSource();const commands={
  red:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_capture_sync_test.dart'],
  green:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_capture_sync_test.dart'],
  focused:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_recipe_test.dart','test/qa/day122_closure_journey_test.dart','test/qa/day122_closure_stage_test.dart','test/qa/day122_closure_capture_sync_test.dart'],
  analyze:['analyze','--no-pub','integration_test/day122_closure_capture_sync.dart','integration_test/day122_closure_journey_native_test.dart','test/qa/day122_closure_capture_sync_test.dart'],
 };
 if(mode==='seal') {
  for(const [name,expected]of Object.entries({red:1,green:0,focused:0,analyze:0}))assert.equal(read(`${rel}/${name}.json`).exit_code,expected);
  const red=read(`${rel}/red.json`),green=read(`${rel}/green.json`);
  assert.equal(red.inputs[0].sha256,read(`${rel}/baseline.json`).files[0].sha256,'RED must use actual pre-fix helper');
  assert.equal(red.inputs[1].sha256,green.inputs[1].sha256,'Same regression test before and after fix');
  for(const name of ['green','focused','analyze'])assert.deepEqual(read(`${rel}/${name}.json`).inputs,files.map(ref));
  write('validation',{at:new Date().toISOString(),decision:'PASS_LOCAL_CHAT_IME_REGRESSION_ONLY',source852:protectedSource(),red_exit:1,green_exit:0,focused_exit:0,analyze_exit:0,inputs:files.map(ref),native_retest:'NOT_RUN',device_resolution:false,production_changes:false,qa_apk_rebuild_required:true,day122:'BLOCKED',day123:'NOT_STARTED'});
  const artifacts=fs.readdirSync(out).sort().map(n=>ref(path.join(out,n)));
  await new Promise(r=>setTimeout(r,250));for(const p of artifacts)assert.deepEqual(ref(p.path),p);
  write('manifest',{at:new Date().toISOString(),artifacts,local_only:true,writer_stability_checked:true});
  console.log(JSON.stringify({manifest:ref(`${rel}/manifest.json`),artifacts:artifacts.length}));
 } else {
  assert(mode in commands);assert(!fs.existsSync(path.join(out,'manifest.json')));
  const args=commands[mode],lock=path.join(ROOT,'mobile/.day122-closure-flutter.lock'),fd=fs.openSync(lock,'wx');
  fs.writeFileSync(fd,JSON.stringify({pid:process.pid,scope:rel,mode}));
  try {
   const result=spawnSync('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{cwd:path.join(ROOT,'mobile'),encoding:'utf8',timeout:180000,maxBuffer:8e6,windowsHide:true});
   for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`${mode}.${stream}.log`),result[stream]??'',{flag:'wx'});
   write(mode,{at:new Date().toISOString(),command:['flutter',...args],exit_code:result.status,error:result.error?.message??null,inputs:files.map(ref)});
   assert.equal(result.error,undefined);assert.equal(result.status,mode==='red'?1:0,result.stdout+result.stderr);
   assert.match(result.stdout,mode==='red'?/Chat input checkpoint waits for actual requested keyboard/:mode==='analyze'?/No issues found!/:/All tests passed!/);
   console.log(JSON.stringify({mode,exit_code:result.status,local_only:true}));
  } finally{fs.closeSync(fd);fs.unlinkSync(lock);}
 }
}
