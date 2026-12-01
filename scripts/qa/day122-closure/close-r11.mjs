// Read-only native evidence replay and publication. Never dispatch a device.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {androidMetrics} from './native-metrics.mjs';
import {journeyPlan,validateCompleteJourney} from './journey-contract.mjs';
import {validateFrameContext} from './frame-contract.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r11';
const out=path.join(ROOT,rel),native=`${rel}/native/tb-home-pet-360`;
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const check=pin=>assert.deepEqual(ref(pin.path),pin,`Changed: ${pin.path}`);
assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed run');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')),'Active writer lock');
const contract=read(`${rel}/contract.json`),authority=read(`${rel}/native-authority.json`);
assert(Date.now()<Date.parse(authority.deadline),'Envelope expired; do not silently extend');
const coordinator=read(`${rel}/coordinator.json`),result=read(`${rel}/native-envelope-result.json`);
assert.equal(coordinator.exit_code,0);coordinator.logs.forEach(check);
assert.equal(result.failure,null);assert.equal(result.cleanup_failure,null);
const runtime=read(`${native}/runtime-result.json`);
const regression=read(`${rel}/regression.json`);assert.equal(regression.exit_code,0);
for(const line of ['# tests 108','# pass 108','# fail 0','# skipped 0'])assert(regression.summary.includes(line));
assert.equal(runtime.failure,null);assert.equal(runtime.exit_code,0);
assert.equal(runtime.checkpoints,3);assert.equal(runtime.expected,3);
assert.equal(runtime.finalization.cleanup_status,'PASS');
assert(runtime.finalization.cleanup_steps.every(step=>step.status==='PASS'));
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));
assert.equal(source.length,852);assert.equal(fingerprint(source),contract.source_fingerprint);
contract.historical.forEach(check);check(contract.original_gate);check(contract.avd_config);
const historicalArtifacts=contract.historical.flatMap(pin=>read(pin.path).artifacts);
historicalArtifacts.forEach(check);
const preflight=read(`${rel}/preflight.json`);preflight.inputs.forEach(check);
const apk=read(`${rel}/apk.json`);check(apk.apk);apk.inputs.forEach(check);
assert.equal(apk.reuse.new_builds,0);assert.equal(apk.packaging.verified.length,45);
assert.equal(read(`${native}/installed.json`).sha256,apk.apk.sha256);
const identity=read(`${native}/identity.json`),packets=[],pngs=[],metrics=[],images=[];
const plan=journeyPlan(identity.journey,'11111111-1111-4111-8111-111111111111');
let previous=-1;
for(let i=0;i<plan.length;i++) {
 const prefix=`${native}/${i+1}-${plan[i].stage}`;
 const packet=read(`${prefix}-request.json`),device=read(`${prefix}-device.json`);
 const png=fs.readFileSync(path.join(ROOT,`${prefix}.png`));
 const metric=androidMetrics({window:fs.readFileSync(path.join(ROOT,`${prefix}-windows.txt`),'utf8'),...device,packageName:'com.pawmate.pawmate_mobile'});
 const frame=validateFrameContext(packet,previous);previous=frame.frame_number;
 const ack=read(`${native}/ack-${i+1}.json`);
 assert.deepEqual(ack,{run:packet.run,sequence:packet.sequence,id:packet.id,stage:packet.stage});
 packets.push(packet);pngs.push(png);metrics.push(metric);images.push(ref(`${prefix}.png`));
}
validateCompleteJourney(packets,{...identity,not_before:runtime.started_at,rescue_case_id:'11111111-1111-4111-8111-111111111111',metrics_by_stage:metrics},pngs);
assert.equal(read(`${native}/complete.json`).transport_complete,true);
const selfReview=read(`${rel}/visual-self-check.json`);assert.equal(selfReview.scope,'THREE_CANARY_ENDPOINTS_ONLY');
assert.deepEqual(selfReview.images,images,'Visual review must bind every exact original PNG');
selfReview.images.forEach(check);assert.equal(selfReview.independent_review,false);
const textFiles=['logcat.txt','drive.stdout.log','drive.stderr.log'];
const pattern=/FATAL EXCEPTION|ANR in|Fatal signal|E\/flutter|Unhandled Exception|PlatformException|Exception caught|Error connecting/gi;
const scans=textFiles.map(file=>{const text=fs.readFileSync(path.join(ROOT,native,file),'utf8');return {file:ref(`${native}/${file}`),matches:[...text.matchAll(pattern)].map(m=>{
 const lineStart=text.lastIndexOf('\n',m.index)+1,lineEnd=text.indexOf('\n',m.index);
 const line=text.slice(lineStart,lineEnd<0?text.length:lineEnd).trim();
 const knownWarning=/^10-22 11:19:45\.518\s+606\s+650 W ZygoteProcess: Got error connecting to zygote, retrying\. msg= Connection refused$/.test(line);
 return {offset:m.index,match:m[0],line,classification:knownWarning?'RETAINED_SYSTEM_WARNING_NOT_FATAL':'UNRESOLVED'};
 })};});
assert(scans.every(scan=>scan.matches.every(m=>m.classification==='RETAINED_SYSTEM_WARNING_NOT_FATAL')),'Unresolved diagnostic match requires triage');
const log=fs.readFileSync(path.join(ROOT,native,'logcat.txt'),'utf8').trim().split(/\r?\n/);
assert(log.length>100,'Missing diagnostic capture');
write('diagnostics-validation.json',{at:new Date().toISOString(),decision:'PASS_BOUNDED_FATAL_SCAN_WITH_RETAINED_SYSTEM_WARNING',scans,
 log_first:log.slice(0,3),log_last:log.slice(-3),runtime_interval:[runtime.started_at,runtime.finished_at],
 logcat_exit:runtime.logcat_exit,collector_stop:'Intentional termination; ownership_verified in runtime finalization; exit1 retained',
 full_day_diagnostics:false,limits:'No claim of complete historical interval coverage, zero warnings or all Android/system errors; VM service slow-request and Zygote connection warnings retained. No fatal match dismissed by package.'});
const before=read(`${rel}/device-before.json`),restore=read(`${rel}/restore.json`),cleanup=read(`${rel}/cleanup.json`);
assert.equal(restore.decision,'PASS');assert.deepEqual(restore.settings,before.settings);assert.equal(restore.display_matches,true);
assert.equal(cleanup.decision,'PASS');
for(const key of ['settings_restored_readback','avd_config_unchanged','serial_absent','owner_pid_absent','ports_absent'])assert.equal(cleanup[key],true,key);
const owners=[read(`${rel}/owner.json`),read(`${rel}/coordinator-owner.json`),...Object.values(read(`${native}/writers.json`))];
const ids=owners.map(p=>p.pid).join(',');
const ps=`$p=@(Get-CimInstance Win32_Process|Where-Object{$_.ProcessId -in @(${ids})}|ForEach-Object{@{pid=$_.ProcessId;created=$_.CreationDate.ToUniversalTime().ToString('o')}});$ports=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue);@{processes=$p;ports=$ports.Count}|ConvertTo-Json -Depth 4 -Compress`;
const probe=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',ps],{encoding:'utf8',windowsHide:true,timeout:10000});
assert.equal(probe.status,0);const live=JSON.parse(probe.stdout);assert.equal(live.ports,0);
for(const process of live.processes){const owner=owners.find(p=>p.pid===process.pid);assert.notEqual(Date.parse(process.created),Date.parse(owner.created??owner.creation_date??owner.started),'Owned writer still running');}
const devices=spawnSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',windowsHide:true,timeout:10000});
assert.equal(devices.status,0);assert(!/^emulator-5556\s/m.test(devices.stdout));
write('cleanup-provenance-validation.json',{at:new Date().toISOString(),decision:'PASS_R11_PROVENANCE_AND_CLEANUP_ONLY',
 protected_files:852,source_fingerprint:fingerprint(source),apk_inputs:apk.inputs.length,historical_artifacts:historicalArtifacts.length,
 apk:apk.apk,original_gate_unchanged:true,avd_config_unchanged:true,settings_restored_readback:true,display_restored_readback:true,
 live_probe:live,devices:devices.stdout,shared_adb_retained:true,historical_r8_cleanup:'INCONCLUSIVE_UNCHANGED'});
write('acceptance-validation.json',{at:new Date().toISOString(),decision:'PASS_NATIVE_RENDER_CANARY_ONLY',
 fullDay122Acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED',builds:0,boots:1,native_entries:1,native_corrections:0,
 checkpoints:3,required_canary_checkpoints:3,engine_frame_ids:packets.map(p=>p.raster_fence.frame_number),
 regression:ref(`${rel}/regression.json`),
 proof_scope:'NATIVE_RENDER_WIDGET_ACTION_REHEARSAL_NOT_TALKBACK',fixture_boundaries:'QA_BACKEND_AUTH_MAP_FIXTURES_NOT_LIVE',
 visual_self_review:ref(`${rel}/visual-self-check.json`),images,accepted_responsive_delta:0,talkback_delta:0,system_permission_delta:0,
 remaining:'Full113responsive including8stress; seven genuineTalkBack; five native system cases; unresolved visual findings and diagnostic intervals',
 historical_failures_preserved:true,budget:{started:authority.started_at,deadline:authority.deadline,max_minutes:25}});
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const files=walk(out).sort(),artifacts=files.map(ref);
const secret=/(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
for(const file of files.filter(f=>/\.(json|log|txt|md|mjs|ps1)$/.test(f))){const bytes=fs.readFileSync(file);assert(!secret.test(bytes[0]===255&&bytes[1]===254?bytes.toString('utf16le'):bytes.toString('utf8')),'Potential credential; stop publication');}
await new Promise(resolve=>setTimeout(resolve,250));artifacts.forEach(check);contract.historical.forEach(check);check(contract.original_gate);
const outside=['docs/qa/day122/DAY122_CLOSURE_R11_ANDROID_20261022.md','docs/goals/day122-android-closure/state.yaml',
 'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','scripts/qa/day122-closure/close-r11.mjs'].map(ref);
write('manifest.json',{at:new Date().toISOString(),scope:'NATIVE_RENDER_CANARY_ONLY_NOT_FULL_DAY',artifacts,outside_run_snapshot_refs:outside,
 acceptance:'PASS_NATIVE_RENDER_CANARY_ONLY',cleanup:'PASS_R11_PROVENANCE_AND_CLEANUP_ONLY',day122:'BLOCKED',day123:'NOT_STARTED',writer_stability_checked:true,
 scan:'Bounded credential patterns only; not fullPII audit; no upload'});
const manifest=ref(`${rel}/manifest.json`);artifacts.forEach(check);check(manifest);
write('publication-validation.json',{at:new Date().toISOString(),decision:'PASS_SCOPED_CANARY_PUBLICATION_ONLY',manifest,artifacts:artifacts.length,
 acceptance:'PASS_NATIVE_RENDER_CANARY_ONLY',cleanup:'PASS_R11_PROVENANCE_AND_CLEANUP_ONLY',day122:'BLOCKED',day123:'NOT_STARTED'});
console.log(JSON.stringify({manifest,artifacts:artifacts.length,canary:'PASS3/3',fullDay122Acceptance:false}));
