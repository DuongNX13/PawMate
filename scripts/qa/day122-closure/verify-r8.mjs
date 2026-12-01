// R8 bounded progress publication. Never a native/TalkBack/Day122 acceptance gate.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {androidMetrics} from './native-metrics.mjs';
import {validateCompleteJourney} from './journey-contract.mjs';

const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r8';
const out=path.join(ROOT,rel), native=`${rel}/native/tb-home-pet-360`;
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const pinCheck=pin=>assert.deepEqual(ref(pin.path),pin,`Changed pin: ${pin.path}`);
assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed R8 must not be changed');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')),'Active Flutter writer');
const contract=read(`${rel}/contract.json`), baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const protectedFiles=inventory().filter(pin=>baseline.source.some(old=>old.path===pin.path));
assert.equal(protectedFiles.length,852);
assert.equal(fingerprint(protectedFiles),contract.source_fingerprint);
contract.historical_manifests.forEach(pinCheck);
const apk=read(`${rel}/apk.json`);pinCheck(apk.apk);
const build=read(`${rel}/qa-build.json`);assert.equal(build.exit_code,0);build.logs.forEach(pinCheck);
const copies=read(`${rel}/source-copy.json`).files;
copies.forEach(file=>pinCheck(file.copy));
const sourceDrift=copies.filter(file=>ref(file.source.path).sha256!==file.source.sha256).map(file=>file.source.path);
assert.deepEqual(sourceDrift,['mobile/test/qa/day122_closure_stage_test.dart'], 'Only post-build local diagnostic test may differ');
const observation=read(`${rel}/interruption-observation.json`);
assert.equal(observation.adb.exit_code,0);assert.equal(observation.serial_present,false);
assert.equal(observation.listeners.length,0);assert(observation.process_observations.every(p=>!p.present));
assert.equal(observation.owner_config.unchanged,true);assert.equal(observation.flutter_lock_present,false);
assert.equal(observation.restore.decision,'INCONCLUSIVE');assert.equal(observation.restore.settings_readback,false);
const runtime=read(`${native}/runtime-result.json`), dispatch=read(`${native}/dispatch.json`);
assert.equal(runtime.exit_code,0);assert.equal(runtime.failure,null);assert.equal(runtime.checkpoints,3);
assert.equal(runtime.finalization.cleanup_status,'PASS');assert.equal(runtime.logcat_exit,1);
[dispatch.adapter,dispatch.metrics_parser,dispatch.driver].forEach(pinCheck);
assert.equal(read(`${native}/installed.json`).sha256,apk.apk.sha256);
const stages=dispatch.plan.map((stage,index)=>`${index+1}-${stage.stage}`);
const packets=stages.map(stage=>read(`${native}/${stage}-request.json`));
const pngs=stages.map(stage=>fs.readFileSync(path.join(ROOT,native,`${stage}.png`)));
const metrics=stages.map(stage=>androidMetrics({window:fs.readFileSync(path.join(ROOT,native,`${stage}-windows.txt`),'utf8'),
  ...read(`${native}/${stage}-device.json`),packageName:'com.pawmate.pawmate_mobile'}));
const transport=validateCompleteJourney(packets,{...dispatch.identity,not_before:dispatch.started_at,
  rescue_case_id:'11111111-1111-4111-8111-111111111111',metrics_by_stage:metrics},pngs);
const checkLocal=(name,signal,checkCurrent)=>{
  const receipt=read(`${rel}/local/${name}.json`);assert.equal(receipt.exit_code,0);assert.equal(receipt.error,null);
  receipt.logs.forEach(pinCheck);if(checkCurrent)receipt.inputs.forEach(pinCheck);
  assert(fs.readFileSync(path.join(ROOT,receipt.logs[0].path),'utf8').includes(signal));
  return ref(`${rel}/local/${name}.json`);
};
const local=[checkLocal('final-focused','+34: All tests passed!',true),
  checkLocal('final-analyze','No issues found!',true),checkLocal('route-media-diagnostic','D122_MEDIA_PROBE',false)];

if(process.argv[2]==='seal') {
  const verification=read(`${rel}/progress-validation.json`);
  assert.equal(verification.acceptance,'BLOCKED');assert.equal(verification.cleanup,'INCONCLUSIVE');
  verification.evidence.forEach(pinCheck);
  const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
  const files=walk(out).sort(), artifacts=files.map(ref);
  const secret=/(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
  for(const file of files.filter(file=>/\.(json|log|txt|md)$/.test(file)))assert(!secret.test(fs.readFileSync(file,'utf8')),'Potential secret; do not publish');
  await new Promise(resolve=>setTimeout(resolve,200));artifacts.forEach(pinCheck);
  const docs=['docs/qa/day122/DAY122_CLOSURE_R8_PROGRESS_20261021.md','docs/goals/day122-android-closure/state.yaml',
    'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','scripts/qa/day122-closure/verify-r8.mjs'].map(ref);
  write('manifest.json',{at:new Date().toISOString(),scope:'R8_PROGRESS_ONLY_NOT_ACCEPTANCE',artifacts,outside_run_refs:docs,
    acceptance:'BLOCKED',cleanup:'INCONCLUSIVE',writer_stability_checked:true,secret_scan:'Bounded credential patterns only; no full PII audit or upload'});
  write('publication-validation.json',{at:new Date().toISOString(),decision:'PASS_IMMUTABLE_PROGRESS_MANIFEST_ONLY',
    manifest:ref(`${rel}/manifest.json`),artifacts:artifacts.length,acceptance:'BLOCKED',cleanup:'INCONCLUSIVE',day123:'NOT_STARTED'});
  console.log('R8 progress manifest sealed; not acceptance or cleanup PASS');
} else {
  assert.equal(process.argv[2],undefined);
  const tests=['checkpoint.test.mjs','runtime-guards.test.mjs','process-lifecycle.test.mjs','journey-contract.test.mjs','native-metrics.test.mjs'];
  const args=['--experimental-test-coverage','--test',...tests.map(file=>`scripts/qa/day122-closure/${file}`)];
  const started=new Date().toISOString();
  const result=spawnSync(process.execPath,args,{cwd:ROOT,encoding:'utf8',timeout:30000,windowsHide:true});
  for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`local/node-final.${stream}.log`),result[stream]??'',{flag:'wx'});
  const node={started_at:started,finished_at:new Date().toISOString(),command:[process.execPath,...args],exit_code:result.status,
    error:result.error?String(result.error):null,inputs:tests.map(file=>ref(`scripts/qa/day122-closure/${file}`)),
    logs:['stdout','stderr'].map(stream=>ref(`${rel}/local/node-final.${stream}.log`))};
  write('local/node-final.json',node);assert.equal(result.status,0);assert.match(result.stdout,/tests\s+90/);assert.match(result.stdout,/fail\s+0/);
  const raw=fs.readFileSync(path.join(ROOT,native,'logcat.txt'),'utf8').split(/\r?\n/);
  const critical=raw.map((text,i)=>({line:i+1,text})).filter(row=>/FATAL EXCEPTION|ANR in|Fatal signal|E\/flutter|Unhandled Exception|PlatformException/i.test(row.text));
  const other=raw.map((text,i)=>({line:i+1,text})).filter(row=>/Binder transaction failure/.test(row.text));
  write('diagnostic-scan.json',{at:new Date().toISOString(),log:ref(`${native}/logcat.txt`),critical_matches:critical,
    other_system_errors:other,writer_exit:runtime.logcat_exit,strict_diagnostics_acceptance:'NOT_ESTABLISHED',
    reason:'Intentional host stop returned logcat exit1; no full device-time/process interval proof; system Binder error retained'});
  const evidence=[...local,ref(`${rel}/local/node-final.json`),...node.logs,ref(`${rel}/interruption-observation.json`),ref(`${rel}/diagnostic-scan.json`),
    ref(`${native}/runtime-result.json`),...stages.map(stage=>ref(`${native}/${stage}.png`)),apk.apk];
  write('progress-validation.json',{at:new Date().toISOString(),local_checks:'PASS',flutter_pass:34,node_pass:90,analyze:'PASS_7_QA_FILES',
    protected_source:{files:852,fingerprint:fingerprint(protectedFiles),unchanged:true},historical_manifests:contract.historical_manifests,
    apk:apk.apk,source_copies_verified:copies.length,post_build_qa_diagnostic_changes:sourceDrift,
    native_transport:transport,diagnostics:'NOT_ESTABLISHED',cleanup:'INCONCLUSIVE',acceptance:'BLOCKED',day123:'NOT_STARTED',
    builds:1,boots:1,native_entries:1,model_api_calls:0,budget_state:'NO_MORE_R8_BUILD_BOOT_OR_CORRECTION',evidence,
    limitations:['Three native screenshots with widget-test actions; not native input/TalkBack or three accepted canonical cases',
      'Safe-area/frame relationship unresolved; local MediaQuery probe is not Android proof',
      'Settings restore cannot be read back after emulator disappeared',
      'Focused tests/Node coverage only; no new full app regression, dependency audit, CI or independent review']});
  console.log(JSON.stringify({flutter:34,node:90,native_captures:3,source852:'UNCHANGED',acceptance:'BLOCKED',cleanup:'INCONCLUSIVE'}));
}
