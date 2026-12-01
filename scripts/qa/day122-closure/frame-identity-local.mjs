// Local-only diagnosis; deliberately has no build, ADB or emulator entrypoint.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261021-frame-identity';
const out=path.join(ROOT,rel), mode=process.argv[2];
const files=['mobile/integration_test/day122_closure_stages.dart',
 'mobile/integration_test/day122_closure_journey_native_test.dart',
 'mobile/test/qa/day122_closure_stage_test.dart',
 'scripts/qa/day122-closure/frame-contract.mjs','scripts/qa/day122-closure/frame-contract.test.mjs'];
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
function protectedSource(){
 const pins=inventory().filter(pin=>baseline.source.some(old=>old.path===pin.path));
 assert.equal(pins.length,852);assert.equal(fingerprint(pins),baseline.source_fingerprint);
 return {files:pins.length,fingerprint:fingerprint(pins)};
}
const source=protectedSource();
const lock=path.join(ROOT,'mobile/.day122-closure-flutter.lock');
assert(!fs.existsSync(lock),'Shared Flutter lock occupied');
if(mode==='prepare'){
 assert(!fs.existsSync(out),'Do not reset diagnostic evidence');
 fs.mkdirSync(path.join(out,'rollback'),{recursive:true});
 for(const file of files)fs.copyFileSync(path.join(ROOT,file),path.join(out,'rollback',path.basename(file)),fs.constants.COPYFILE_EXCL);
 write('contract.json',{at:new Date().toISOString(),scope:'LOCAL_FRAME_IDENTITY_DIAGNOSIS_ONLY',source,
  authority:'User continue; QA-only local diagnosis within existing scope. NOT a native budget renewal.',
  preimages:files.map(ref),historical_manifests:[5,6,7,8,9].map(n=>ref(`output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r${n}/manifest.json`)),
  max_builds:0,max_boots:0,max_native_entries:0,max_model_api_calls:0,max_correction_per_failure_class:1,
  stop:'Protected drift, repeated corrected failure, or need for device proof; no implicit native retry',
  rollback:'Restore only exact QA preimages, never erase evidence',day122:'BLOCKED',day123:'NOT_STARTED'});
 console.log('Prepared LOCAL ONLY frame identity diagnosis');
}else{
 assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed diagnosis is immutable');
 const contract=read(`${rel}/contract.json`);
 for(const pin of contract.historical_manifests)assert.deepEqual(ref(pin.path),pin);
 const commands={
  'red-corrected':['test','--no-pub','--reporter=expanded','test/qa/day122_closure_stage_test.dart','--name=frame.identity.selects'],
  green:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_stage_test.dart','--name=frame.identity.selects'],
  focused:['test','--no-pub','--reporter=expanded','test/qa/day122_closure_recipe_test.dart','test/qa/day122_closure_journey_test.dart','test/qa/day122_closure_stage_test.dart'],
  analyze:['analyze','--no-pub',...files.filter(file=>file.endsWith('.dart')).map(file=>file.slice(7))],
  node:['--experimental-test-coverage','--test',...['checkpoint','runtime-guards','process-lifecycle','journey-contract','native-metrics','frame-contract'].map(file=>`scripts/qa/day122-closure/${file}.test.mjs`)],
 };
 assert(Object.hasOwn(commands,mode),'Only fixed local test/analyze commands allowed');
 const args=commands[mode], expected=mode==='red-corrected'?1:0;
 assert(!fs.existsSync(path.join(out,`${mode}.json`)),'No overwriting attempts');
 const fd=fs.openSync(lock,'wx');fs.writeFileSync(fd,JSON.stringify({pid:process.pid,mode,scope:rel}));
 const started=new Date().toISOString();
 try{
  assert(args.every(a=>/^[a-zA-Z0-9_./=:-]+$/.test(a)),'No shell metacharacters');
  const result=mode==='node'
   ?spawnSync(process.execPath,args,{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:8*1024*1024})
   :spawnSync('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],
    {cwd:path.join(ROOT,'mobile'),encoding:'utf8',windowsHide:true,timeout:180000,maxBuffer:8*1024*1024});
  for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`${mode}.${stream}.log`),result[stream]??'',{flag:'wx'});
  write(`${mode}.json`,{started_at:started,finished_at:new Date().toISOString(),command:[mode==='node'?process.execPath:'flutter',...args],
   exit_code:result.status,expected_exit_code:expected,error:result.error?String(result.error):null,inputs:files.map(ref),source:protectedSource(),
   logs:['stdout','stderr'].map(s=>ref(`${rel}/${mode}.${s}.log`)),native_dispatched:false,acceptance:'BLOCKED'});
  assert.equal(result.error,undefined);assert.equal(result.status,expected,result.stdout+'\n'+result.stderr);
  if(mode==='red-corrected')assert.match(result.stdout,/Expected: <42>[\s\S]*Actual: <43>/);
  else if(mode==='node'){assert.match(result.stdout,/tests\s+108/);assert.match(result.stdout,/fail\s+0/);assert.match(result.stdout,/skipped\s+0/);}
  else if(mode!=='analyze')assert.match(result.stdout,/All tests passed!/);
  else assert.match(result.stdout,/No issues found!/);
  console.log(JSON.stringify({mode,exit_code:result.status,expected_exit_code:expected,native_dispatched:false}));
 }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
