// Freeze R12 as scoped render evidence, including NOT_RUN/first failures.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {journeyPlan,validateCompleteJourney} from './journey-contract.mjs';
import {validateFrameContext} from './frame-contract.mjs';
import {androidMetrics} from './native-metrics.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r12',out=path.join(ROOT,rel);
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const check=p=>assert.deepEqual(ref(p.path),p,`Changed: ${p.path}`);
assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed run');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')),'Active Flutter lock');
const contract=read(`${rel}/contract.json`),authority=read(`${rel}/native-authority.json`);
assert(Date.now()<Date.parse(authority.deadline),'Envelope expired, do not silently extend');
const coordinator=read(`${rel}/coordinator.json`),envelope=read(`${rel}/native-envelope-result.json`);
coordinator.logs.forEach(check);assert.equal(envelope.cleanup_failure,null);
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));
assert.equal(source.length,852);assert.equal(fingerprint(source),contract.source_fingerprint);
contract.historical.forEach(check);const historical=contract.historical.flatMap(p=>read(p.path).artifacts);historical.forEach(check);
check(contract.original_gate);check(contract.avd_config);read(`${rel}/preflight.json`).inputs.forEach(check);
const apk=read(`${rel}/apk.json`);check(apk.apk);apk.inputs.forEach(check);
assert.equal(apk.reuse.new_builds,0);assert.equal(apk.packaging.verified.length,45);
assert.equal(read(`${rel}/regression.json`).exit_code,0);
const rows=[],diagnostics=[],writers=[];
for(const item of contract.queue) {
 const native=`${rel}/native/${item.journey.toLowerCase()}-${item.width}`,dir=path.join(ROOT,native);
 if(!fs.existsSync(dir)){rows.push({journey:item.journey,status:'NOT_RUN',checkpoints:0,required:item.stages.length});continue;}
 const runtime=read(`${native}/runtime-result.json`);assert.equal(runtime.finalization.cleanup_status,'PASS');
 assert(runtime.finalization.cleanup_steps.every(p=>p.status==='PASS'));writers.push(...Object.values(read(`${native}/writers.json`)));
 const status=runtime.failure===null&&runtime.exit_code===0&&runtime.checkpoints===item.stages.length?'PASS_RENDER_TRANSPORT':'FAIL_RETAINED_FIRST_FAILURE';
 const identity=read(`${native}/identity.json`),packets=[],pngs=[],metrics=[],frames=[],images=[];
 assert.equal(read(`${native}/installed.json`).sha256,apk.apk.sha256);
 assert.equal(read(`${native}/fixture-reset.json`).result,'Success');
 const plan=journeyPlan(item.journey,'11111111-1111-4111-8111-111111111111');let previous=-1;
 for(let i=0;i<runtime.checkpoints;i++) {
  const prefix=`${native}/${i+1}-${plan[i].stage}`,p=read(`${prefix}-request.json`),device=read(`${prefix}-device.json`);
  const frame=validateFrameContext(p,previous);previous=frame.frame_number;frames.push(frame.frame_number);
  const m=androidMetrics({window:fs.readFileSync(path.join(ROOT,`${prefix}-windows.txt`),'utf8'),...device,packageName:'com.pawmate.pawmate_mobile'});
  assert.deepEqual(read(`${native}/ack-${i+1}.json`),{run:p.run,sequence:p.sequence,id:p.id,stage:p.stage});
  packets.push(p);pngs.push(fs.readFileSync(path.join(ROOT,`${prefix}.png`)));metrics.push(m);images.push(ref(`${prefix}.png`));
 }
 if(status==='PASS_RENDER_TRANSPORT') {
  validateCompleteJourney(packets,{...identity,not_before:runtime.started_at,rescue_case_id:'11111111-1111-4111-8111-111111111111',metrics_by_stage:metrics},pngs);
  assert.equal(read(`${native}/complete.json`).transport_complete,true);
 }
 rows.push({journey:item.journey,status,checkpoints:runtime.checkpoints,required:plan.length,failure:runtime.failure,exit_code:runtime.exit_code,frames,images,runtime:ref(`${native}/runtime-result.json`)});
 const files=['logcat.txt','drive.stdout.log','drive.stderr.log'];
 const fatal=/FATAL EXCEPTION|ANR in|Fatal signal|E\/flutter|Unhandled Exception|PlatformException|Exception caught/gi;
 diagnostics.push({journey:item.journey,interval:[runtime.started_at,runtime.finished_at],logcat_exit:runtime.logcat_exit,
  files:files.map(file=>{const text=fs.readFileSync(path.join(dir,file),'utf8'),lines=text.split(/\r?\n/);return {file:ref(`${native}/${file}`),fatal_matches:[...text.matchAll(fatal)].map(m=>({offset:m.index,match:m[0]})),
   connection_warnings:lines.filter(l=>/error connecting|Connection refused|taking a long time/i.test(l)).slice(0,20)};})});
}
const fatalMatches=diagnostics.flatMap(d=>d.files.flatMap(f=>f.fatal_matches));
write('diagnostics-validation.json',{at:new Date().toISOString(),decision:fatalMatches.length?'UNRESOLVED_FATAL_MATCHES':'PASS_BOUNDED_FATAL_PATTERN_SCAN_ONLY',diagnostics,
 full_day_diagnostics:false,limits:'Every fatal match retained regardless package; system/VM warnings not zero-warning proof. Logcat exit1 can be owned intentional termination per runtime finalization. No historical interval completion claim.'});
const restore=read(`${rel}/restore.json`),before=read(`${rel}/device-before.json`),cleanup=read(`${rel}/cleanup.json`);
assert.equal(restore.decision,'PASS');assert.deepEqual(restore.settings,before.settings);assert.equal(restore.display_matches,true);assert.equal(cleanup.decision,'PASS');
for(const key of ['settings_restored_readback','avd_config_unchanged','serial_absent','owner_pid_absent','ports_absent'])assert.equal(cleanup[key],true,key);
const owners=[read(`${rel}/owner.json`),read(`${rel}/coordinator-owner.json`),...writers];
const ps=`$p=@(Get-CimInstance Win32_Process|Where-Object{$_.ProcessId -in @(${owners.map(p=>p.pid).join(',')})}|ForEach-Object{@{pid=$_.ProcessId;created=$_.CreationDate.ToUniversalTime().ToString('o')}});$ports=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue);@{processes=$p;ports=$ports.Count}|ConvertTo-Json -Depth 4 -Compress`;
const probe=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',ps],{encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(probe.status,0);
const live=JSON.parse(probe.stdout);assert.equal(live.ports,0);
for(const p of live.processes){const owner=owners.find(o=>o.pid===p.pid);assert.notEqual(Date.parse(p.created),Date.parse(owner.created??owner.creation_date??owner.started),'Owned writer active');}
const devices=spawnSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(devices.status,0);assert(!/^emulator-5556\s/m.test(devices.stdout));
write('cleanup-provenance-validation.json',{at:new Date().toISOString(),decision:'PASS_R12_PROVENANCE_AND_CLEANUP_ONLY',protected_files:852,source_fingerprint:fingerprint(source),apk_inputs:apk.inputs.length,historical_artifacts:historical.length,
 original_gate_unchanged:true,avd_config_unchanged:true,restore_readback:true,live,devices:devices.stdout,shared_adb_retained:true,historical_r8_cleanup:'INCONCLUSIVE_UNCHANGED'});
const success=rows.every(r=>r.status==='PASS_RENDER_TRANSPORT')&&fatalMatches.length===0;
write('acceptance-validation.json',{at:new Date().toISOString(),decision:success?'PASS_NATIVE_RENDER_BATCH_ONLY':'PARTIAL_OR_FAILED_NATIVE_RENDER_BATCH',
 rows,passed_journeys:rows.filter(r=>r.status==='PASS_RENDER_TRANSPORT').length,required_journeys:6,checkpoints:rows.reduce((n,r)=>n+r.checkpoints,0),required_checkpoints:38,
 builds:0,boots:1,native_corrections:0,coordinator_exit:coordinator.exit_code,envelope_failure:envelope.failure,
 fullDay122Acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED',accepted_responsive_delta:0,talkback_delta:0,system_permission_delta:0,
 visual_review:ref(`${rel}/visual-self-check.json`),scope:'NATIVE_RENDER_WIDGET_ACTION_REHEARSAL_NOT_TALKBACK',fixtures:'QA_BACKEND_AUTH_MAP_NOT_LIVE'});
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const files=walk(out).sort(),artifacts=files.map(ref),secret=/(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
for(const file of files.filter(f=>/\.(json|log|txt|md|mjs|ps1)$/.test(f))){const b=fs.readFileSync(file);assert(!secret.test(b[0]===255&&b[1]===254?b.toString('utf16le'):b.toString('utf8')),'Potential credential; stop publication');}
await new Promise(resolve=>setTimeout(resolve,250));artifacts.forEach(check);contract.historical.forEach(check);check(contract.original_gate);
const outside=['docs/qa/day122/DAY122_CLOSURE_R12_ANDROID_20261022.md','docs/goals/day122-android-closure/state.yaml','docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','scripts/qa/day122-closure/close-r12.mjs'].map(ref);
write('manifest.json',{at:new Date().toISOString(),scope:'SIX_NEW_NATIVE_RENDER_JOURNEYS_ONLY',artifacts,outside_run_snapshot_refs:outside,acceptance:success?'PASS_NATIVE_RENDER_BATCH_ONLY':'PARTIAL_OR_FAILED_NATIVE_RENDER_BATCH',cleanup:'PASS_R12_PROVENANCE_AND_CLEANUP_ONLY',day122:'BLOCKED',day123:'NOT_STARTED',writer_stability_checked:true,scan:'Bounded credential patterns only; not fullPII audit; no upload'});
const manifest=ref(`${rel}/manifest.json`);artifacts.forEach(check);check(manifest);
write('publication-validation.json',{at:new Date().toISOString(),decision:'PASS_SCOPED_BATCH_PUBLICATION_ONLY',manifest,artifacts:artifacts.length,passed_journeys:rows.filter(r=>r.status==='PASS_RENDER_TRANSPORT').length,checkpoints:rows.reduce((n,r)=>n+r.checkpoints,0),fullDay122Acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED'});
console.log(JSON.stringify({manifest,artifacts:artifacts.length,passed_journeys:rows.filter(r=>r.status==='PASS_RENDER_TRANSPORT').length,fullDay122Acceptance:false}));
