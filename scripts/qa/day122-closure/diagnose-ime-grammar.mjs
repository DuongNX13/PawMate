// Local regression only. Never starts a device or promotes a rejected packet.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-ime-grammar';
const out=path.join(ROOT,rel),native='output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r12/native/tb-auth-360';
const files=['native-metrics.mjs','native-metrics.test.mjs'];
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const check=p=>assert.deepEqual(ref(p.path),p,`Changed ${p.path}`);
const source=()=>{const b=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');return inventory().filter(p=>b.source.some(q=>q.path===p.path));};
const phase=process.argv[2];
// New local-only continuation; never extends the sealed native R12 authority.
const deadline='2026-10-22T06:09:22Z';
assert(Date.now()<Date.parse(deadline),'Local-only continuation expired');
if(phase==='prepare') {
 assert(!fs.existsSync(out));fs.mkdirSync(path.join(out,'rollback'),{recursive:true});
 const protectedFiles=source();assert.equal(protectedFiles.length,852);
 const contract=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r12/contract.json');
 assert.equal(fingerprint(protectedFiles),contract.source_fingerprint);
 const historical=['closure-20261022-r11','closure-20261022-r12'].map(n=>ref(`output-evidence/ui-v033-v034-runtime/day-122/${n}/manifest.json`));
 historical.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});
 for(const file of files)fs.copyFileSync(path.join(ROOT,'scripts/qa/day122-closure',file),path.join(out,'rollback',file),fs.constants.COPYFILE_EXCL);
 write('baseline.json',{at:new Date().toISOString(),started_at:'2026-10-22T05:54:22Z',deadline,scope:'LOCAL_PARSER_REGRESSION_ONLY',protected_fingerprint:fingerprint(protectedFiles),protected_files:852,
  historical,gate:contract.original_gate,avd:contract.avd_config,preimages:files.map(n=>ref(`scripts/qa/day122-closure/${n}`)),
  actual_fixture:['3-register-empty-disabled-request.json','3-register-empty-disabled-device.json','3-register-empty-disabled-windows.txt'].map(n=>ref(`${native}/${n}`)),
  native_retries:0,production_changes:false,fullDay122Acceptance:false});
 console.log('LOCAL_BASELINE_LOCKED');
} else {
 assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed diagnostic');
 const baseline=read(`${rel}/baseline.json`);baseline.actual_fixture.forEach(check);
 const invoke=(label,args,expected)=>{
  const result=spawnSync(process.execPath,args,{cwd:ROOT,encoding:'utf8',timeout:120000,windowsHide:true});
  fs.writeFileSync(path.join(out,`${label}.stdout.log`),result.stdout??'',{flag:'wx'});
  fs.writeFileSync(path.join(out,`${label}.stderr.log`),result.stderr??'',{flag:'wx'});
  write(`${label}.json`,{at:new Date().toISOString(),command:[process.execPath,...args],exit_code:result.status,error:result.error?.message??null,expected_exit:expected});
  assert.equal(result.status,expected,`${label} unexpected exit`);return result;
 };
 if(phase==='red') {
  check(baseline.preimages[0]);
  const result=invoke('red',['--test','scripts/qa/day122-closure/native-metrics.test.mjs'],1);
  assert.match(result.stdout,/(?:#|ℹ) fail 2\b/);console.log('RED_RETAINED_TWO_VISIBLE_FRAME_FAILURES');
 } else if(phase==='green'||phase==='replay') {
  // Preserve the first RED output: Node's default reporter uses the info glyph,
  // not TAP's '#'. Validate the retained result without rerunning/overwriting it.
  assert.equal(read(`${rel}/red.json`).exit_code,1);
  assert.match(fs.readFileSync(path.join(out,'red.stdout.log'),'utf8'),/(?:#|ℹ) fail 2\b/);
  if(phase==='green')write('red-receipt-validation.json',{decision:'EXPECTED_RED_CONFIRMED',test_exit:1,failures:2,
   first_wrapper_failure:'Reporter format assumed TAP; actual Node default uses info glyph',correction:'Validate retained stdout; no RED rerun'});
  const tests=fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(n=>n.endsWith('.test.mjs')).map(n=>`scripts/qa/day122-closure/${n}`);
  if(phase==='green')invoke('green',['--test','--experimental-test-coverage',...tests],0);
  else {
   assert.equal(read(`${rel}/green.json`).exit_code,0);
   write('replay-wrapper-correction.json',{first_failure:'ERR_UNSUPPORTED_ESM_URL_SCHEME: Windows absolute path needs file URL',correction:'pathToFileURL; replay only, no GREEN test rerun'});
  }
  const {androidMetrics}=await import('./native-metrics.mjs');
  const old=await import(pathToFileURL(path.join(out,'rollback/native-metrics.mjs')).href);
  const device=read(`${native}/3-register-empty-disabled-device.json`);
  const input={window:fs.readFileSync(path.join(ROOT,native,'3-register-empty-disabled-windows.txt'),'utf8'),...device,packageName:'com.pawmate.pawmate_mobile'};
  assert.throws(()=>old.androidMetrics(input),/Missing ime source/);
  const actual=androidMetrics(input);assert.equal(actual.view_insets[3],0);
  const packet=read(`${native}/3-register-empty-disabled-request.json`);
  assert.equal(packet.view_metrics.view_insets[3],909);
  const {validateStageMetadata,journeyPlan}=await import('./journey-contract.mjs');
  assert.throws(()=>validateStageMetadata(packet,journeyPlan('TB-AUTH','11111111-1111-4111-8111-111111111111')[2],'TB-AUTH',actual),/Metrics must match independent checkpoint readback/);
  write('actual-fixture-replay.json',{at:new Date().toISOString(),old_parser:'REJECTED_MISSING_IME_SOURCE',fixed_parser:actual,flutter_packet:packet.view_metrics,
   mismatch_guard:'EXPECTED_REJECTION_RETAINED',native_acceptance:false,reason:'Parser grammar fixed; asynchronous Android/Flutter IME disagreement remains unaccepted',inputs:baseline.actual_fixture});
  console.log('GREEN_LOCAL_ONLY_AND_REAL_PACKET_STILL_REJECTED');
 } else if(phase==='seal') {
  assert.equal(read(`${rel}/red.json`).exit_code,1);assert.equal(read(`${rel}/green.json`).exit_code,0);
  assert.equal(read(`${rel}/actual-fixture-replay.json`).native_acceptance,false);
  baseline.historical.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});check(baseline.gate);check(baseline.avd);
  assert.equal(fingerprint(source()),baseline.protected_fingerprint);
  for(const name of [...files,'diagnose-ime-grammar.mjs'])invoke(`syntax-${name}`,['--check',`scripts/qa/day122-closure/${name}`],0);
  const diff=spawnSync('git',['diff','--check','--','scripts/qa/day122-closure/native-metrics.mjs','scripts/qa/day122-closure/native-metrics.test.mjs'],{cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true});
  write('diff-check.json',{command:'git diff --check -- native-metrics.mjs native-metrics.test.mjs',exit_code:diff.status,stdout:diff.stdout,stderr:diff.stderr});assert.equal(diff.status,0);
  write('validation.json',{at:new Date().toISOString(),decision:'PASS_LOCAL_PARSER_REGRESSION_ONLY',protected_files:852,protected_source_unchanged:true,sealed_r11_r12_unchanged:true,
   original_gate_unchanged:true,avd_config_unchanged:true,native_retries:0,new_builds:0,day122:'BLOCKED',day123:'NOT_STARTED',fullDay122Acceptance:false,
   remaining:'Independent Flutter/Android IME metrics coherence, unfinished native journeys and original Day122 acceptance requirements'});
  const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
  const artifacts=walk(out).sort().map(ref);
  const secret=/(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
  for(const p of artifacts)assert(!secret.test(fs.readFileSync(path.join(ROOT,p.path),'utf8')),'Potential credential; no publication');
  await new Promise(r=>setTimeout(r,250));artifacts.forEach(check);
  write('manifest.json',{at:new Date().toISOString(),artifacts,scope:'LOCAL_PARSER_REGRESSION_ONLY',fullDay122Acceptance:false});
  artifacts.forEach(check);console.log(JSON.stringify({decision:'PASS_LOCAL_ONLY',manifest:ref(`${rel}/manifest.json`),artifacts:artifacts.length}));
 } else throw Error('prepare | red | green | seal');
}
