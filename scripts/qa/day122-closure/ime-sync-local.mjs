// Bounded local QA preparation for R13. Device work is a separate guarded phase.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r13',out=path.join(ROOT,rel);
const files=['mobile/integration_test/day122_closure_journey_native_test.dart','mobile/integration_test/day122_closure_checkpoint.dart',
 'scripts/qa/day122-closure/native-journey.mjs','scripts/qa/day122-closure/isolated-build.mjs','scripts/qa/day122-closure/DeviceCanary.ps1'];
const write=(n,v)=>fs.writeFileSync(path.join(out,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const check=p=>assert.deepEqual(ref(p.path),p);
const protectedSource=()=>{const b=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');const pins=inventory().filter(p=>b.source.some(q=>q.path===p.path));assert.equal(pins.length,852);assert.equal(fingerprint(pins),b.source_fingerprint);return fingerprint(pins);};
const mode=process.argv[2],deadline='2026-10-22T06:40:00Z';
assert(Date.now()<Date.parse(deadline),'R13 hard deadline expired');
if(mode==='prepare') {
 assert(!fs.existsSync(out));fs.mkdirSync(path.join(out,'rollback'),{recursive:true});
 const source_fingerprint=protectedSource();
 const historical=['closure-20261022-r11','closure-20261022-r12','diagnostic-20261022-ime-grammar'].map(n=>ref(`output-evidence/ui-v033-v034-runtime/day-122/${n}/manifest.json`));
 historical.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});
 for(const p of files)fs.copyFileSync(path.join(ROOT,p),path.join(out,'rollback',path.basename(p)),fs.constants.COPYFILE_EXCL);
 write('contract.json',{at:new Date().toISOString(),source_fingerprint,historical,preimages:files.map(ref),
  original_gate:ref('docs/management/gates/D122-EXIT-20261020.json'),avd_config:ref('C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini'),
  scope:'QA_CAPTURE_IME_STABILITY_AND_AUTH_RETEST_ONLY_NOT_TALKBACK',started_at:'2026-10-22T06:00:00Z',deadline,
  max_total_minutes:40,max_builds:1,max_boots:1,max_native_entries:1,max_native_corrections:0,max_model_api_calls:0,
  allowlist:['QA integration/test/host helpers','R13 evidence','report/board/ledger/checkpoint'],
  expectation:'Auth base/form-state captures deliberately dismiss IME; no keyboard accessibility/stress claim. Other journeys retain their actual stable IME state. Before/after Android readback must match the original packet exactly.',
  rollback:'QA preimages; isolated generated build; owned read-only AVD settings/display snapshot restore+readback; no historical rewrite',
  stop:'Local failure recurring after one evidence-based correction; first native/build failure; reserve final10minutes for cleanup; no production changes',day122:'BLOCKED',day123:'NOT_STARTED'});
 console.log('R13_BASELINE_LOCKED');
} else {
 assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed run');protectedSource();
 const cmd={
  red:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_capture_sync_test.dart','--dart-define=D122_MUTATE_CAPTURE_STABILITY=true'],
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
  if(mode==='red')assert.match(result.stdout,/must not accept the first IME sample/);
  else assert.match(result.stdout,mode==='analyze'?/No issues found!/:/All tests passed!/);
  console.log(JSON.stringify({mode,exit_code:result.status,local_only:true}));
 }finally {fs.closeSync(fd);fs.unlinkSync(lock);}
}
