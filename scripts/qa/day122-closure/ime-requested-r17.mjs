// Integrated QA helper regression; no device acceptance claim.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261023-r17',out=path.join(ROOT,rel);
const files=['mobile/integration_test/day122_closure_journey_native_test.dart','mobile/integration_test/day122_closure_checkpoint.dart',
 'scripts/qa/day122-closure/native-journey.mjs','scripts/qa/day122-closure/isolated-build.mjs','scripts/qa/day122-closure/DeviceCanary.ps1'];
const write=(n,v)=>fs.writeFileSync(path.join(out,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const check=p=>assert.deepEqual(ref(p.path),p);
const protectedSource=()=>{const b=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');const pins=inventory().filter(p=>b.source.some(q=>q.path===p.path));assert.equal(pins.length,852);assert.equal(fingerprint(pins),b.source_fingerprint);return fingerprint(pins);};
const mode=process.argv[2],deadline='2026-10-23T08:07:00Z';
assert(Date.now()<Date.parse(deadline)-600000,'R17 cleanup reserve');
 assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed run');protectedSource();
 const cmd={
  red:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_capture_sync_test.dart','--dart-define=D122_MUTATE_REQUESTED_VISIBLE=true'],
  green:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_capture_sync_test.dart'],
  focused:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_recipe_test.dart','test/qa/day122_closure_journey_test.dart','test/qa/day122_closure_stage_test.dart','test/qa/day122_closure_capture_sync_test.dart'],
  analyze:['analyze','--no-pub','integration_test/day122_closure_capture_sync.dart','integration_test/day122_closure_journey_native_test.dart','test/qa/day122_closure_capture_sync_test.dart'],
 };
 assert(mode in cmd);const args=cmd[mode];assert(args.every(a=>/^[a-zA-Z0-9_./=:-]+$/.test(a)));
 const lock=path.join(ROOT,'mobile/.day122-closure-flutter.lock');const fd=fs.openSync(lock,'wx');fs.writeFileSync(fd,JSON.stringify({pid:process.pid,scope:rel,mode}));
 try {
  const result=spawnSync('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{cwd:path.join(ROOT,'mobile'),encoding:'utf8',timeout:180000,maxBuffer:8e6,windowsHide:true});
  for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`${mode}.${stream}.log`),result[stream]??'',{flag:'wx'});
  write(`${mode}.json`,{at:new Date().toISOString(),command:['flutter',...args],exit_code:result.status,error:result.error?.message??null,
   inputs:['mobile/integration_test/day122_closure_capture_sync.dart','mobile/test/qa/day122_closure_capture_sync_test.dart','mobile/integration_test/day122_closure_journey_native_test.dart'].map(ref)});
  assert.equal(result.error,undefined);assert.equal(result.status,mode==='red'?1:0,result.stdout+result.stderr);
  if(mode==='red')assert.match(result.stdout,/pending requested IME cannot accept a stable zero sample/);
  else assert.match(result.stdout,mode==='analyze'?/No issues found!/:/All tests passed!/);
  console.log(JSON.stringify({mode,exit_code:result.status,local_only:true}));
 }finally {fs.closeSync(fd);fs.unlinkSync(lock);}

