// Replay only. Preserve incomplete/failed journeys and seal owned-resource cleanup.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {androidMetrics} from './native-metrics.mjs';
import {validateCaptureBracket} from './capture-bracket.mjs';
import {validateFrameContext} from './frame-contract.mjs';
import {journeyPlan,validateJourneyCheckpoint,validateCompleteJourney} from './journey-contract.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261102-r21',out=path.join(ROOT,rel);
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const check=p=>assert.deepEqual(ref(p.path),p,`Changed ${p.path}`);
assert(!fs.existsSync(path.join(out,'manifest.json')));assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')));
const contract=read(`${rel}/contract.json`);assert(Date.now()<Date.parse(contract.deadline));
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const protectedFiles=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));assert.equal(protectedFiles.length,852);assert.equal(fingerprint(protectedFiles),contract.source_fingerprint);
contract.historical.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});check(contract.original_gate);check(contract.avd_config);read(`${rel}/preflight.json`).inputs.forEach(check);
const apk=read(`${rel}/apk.json`);check(apk.apk);apk.inputs.forEach(check);assert.equal(read(`${rel}/node.json`).exit_code,0);assert.equal(read(`${rel}/syntax.json`).exit_code,0);
const coordinator=read(`${rel}/coordinator.json`),envelope=read(`${rel}/native-envelope-result.json`);coordinator.logs.forEach(check);assert.equal(envelope.cleanup_failure,null);
const results=[],images=[],owners=[read(`${rel}/owner.json`),read(`${rel}/coordinator-owner.json`)];
const scans=[];const fatal=/FATAL EXCEPTION|ANR in|Fatal signal|E\/flutter|Unhandled Exception|PlatformException|Exception caught/gi;
for(const journey of contract.journeys) {
 const native=`${rel}/native/${journey.toLowerCase()}-360`,rp=`${native}/runtime-result.json`;
 if(!fs.existsSync(path.join(ROOT,rp))){assert(!fs.existsSync(path.join(ROOT,native,'dispatch.json')),'Dispatched journey lacks terminal receipt');results.push({journey,status:'NOT_RUN',expected:journeyPlan(journey,'11111111-1111-4111-8111-111111111111').length,checkpoints:0});continue;}
 const runtime=read(rp);assert.equal(runtime.finalization.cleanup_status,'PASS');assert(runtime.finalization.cleanup_steps.every(x=>x.status==='PASS'));
 const identity=read(`${native}/identity.json`),plan=journeyPlan(journey,'11111111-1111-4111-8111-111111111111');assert.equal(identity.journey,journey);assert.equal(read(`${native}/installed.json`).sha256,apk.apk.sha256);
 const packets=[],pngs=[],metrics=[],frames=[];let previous=-1;
 for(let i=0;i<runtime.checkpoints;i++) {
  const prefix=`${native}/${i+1}-${plan[i].stage}`,packet=read(`${prefix}-request.json`),png=fs.readFileSync(path.join(ROOT,`${prefix}.png`));
  const before=androidMetrics({window:fs.readFileSync(path.join(ROOT,`${prefix}-windows-before.txt`),'utf8'),...read(`${prefix}-device-before.json`),packageName:'com.pawmate.pawmate_mobile'});
  const after=androidMetrics({window:fs.readFileSync(path.join(ROOT,`${prefix}-windows.txt`),'utf8'),...read(`${prefix}-device.json`),packageName:'com.pawmate.pawmate_mobile'});
  validateCaptureBracket(packet,before,after);validateJourneyCheckpoint(packet,{...identity,stage_index:i,not_before:runtime.started_at,rescue_case_id:'11111111-1111-4111-8111-111111111111',metrics:after},png);
  previous=validateFrameContext(packet,previous).frame_number;frames.push(previous);assert.deepEqual(read(`${native}/ack-${i+1}.json`),{run:packet.run,sequence:packet.sequence,id:packet.id,stage:packet.stage});
  packets.push(packet);pngs.push(png);metrics.push(after);images.push(ref(`${prefix}.png`));
 }
 const complete=runtime.failure===null&&runtime.exit_code===0&&runtime.checkpoints===plan.length;
 if(complete)validateCompleteJourney(packets,{...identity,not_before:runtime.started_at,rescue_case_id:'11111111-1111-4111-8111-111111111111',metrics_by_stage:metrics},pngs);
 results.push({journey,status:complete?'PASS_NATIVE_RENDER_TRANSPORT_ONLY':'FAILED_OR_INCOMPLETE',expected:plan.length,checkpoints:runtime.checkpoints,failure:runtime.failure,exit_code:runtime.exit_code,frames,runtime:ref(rp)});
 owners.push(...Object.values(read(`${native}/writers.json`)));
 for(const n of ['logcat.txt','drive.stdout.log','drive.stderr.log']){const text=fs.readFileSync(path.join(ROOT,native,n),'utf8');scans.push({file:ref(`${native}/${n}`),matches:[...text.matchAll(fatal)].map(m=>({offset:m.index,match:m[0]})),warnings:text.split(/\r?\n/).filter(l=>/error connecting|Connection refused|taking a long time/i.test(l)).slice(0,20),logcat_exit:runtime.logcat_exit,interval:[runtime.started_at,runtime.finished_at]});}
}
const review=read(`${rel}/visual-self-check.json`);assert.deepEqual(review.images,images);assert.equal(review.independent_review,false);
const noFatal=scans.every(s=>s.matches.length===0);write('diagnostics-validation',{at:new Date().toISOString(),decision:noFatal?'PASS_BOUNDED_FATAL_PATTERN_SCAN_ONLY':'UNRESOLVED_MATCHES',scans,full_day_diagnostics:false,limits:'Warnings retained. Owned logcat termination exit1 is separate from an uncaught collector crash. No historic or full-Day coverage claim.'});
const restore=read(`${rel}/restore.json`),snapshot=read(`${rel}/device-before.json`),cleanup=read(`${rel}/cleanup.json`);assert.equal(restore.decision,'PASS');assert.deepEqual(restore.settings,snapshot.settings);assert.equal(restore.display_matches,true);assert.equal(cleanup.decision,'PASS');
for(const k of ['settings_restored_readback','avd_config_unchanged','serial_absent','owner_pid_absent','ports_absent'])assert.equal(cleanup[k],true);
const script=`$p=@(Get-CimInstance Win32_Process|Where-Object{$_.ProcessId -in @(${owners.map(o=>o.pid).join(',')})}|ForEach-Object{@{pid=$_.ProcessId;created=$_.CreationDate.ToUniversalTime().ToString('o')}});$ports=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue);@{processes=$p;ports=$ports.Count}|ConvertTo-Json -Depth 4 -Compress`;
const probe=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(probe.status,0);const live=JSON.parse(probe.stdout);assert.equal(live.ports,0);
for(const p of live.processes){const matching=owners.filter(o=>o.pid===p.pid);for(const o of matching)assert.notEqual(Date.parse(p.created),Date.parse(o.created??o.started??o.start_time),'Owned writer still active');}
const devices=spawnSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',timeout:10000,windowsHide:true});assert.equal(devices.status,0);assert(!/^emulator-5556\s/m.test(devices.stdout));
write('cleanup-provenance-validation',{at:new Date().toISOString(),decision:'PASS_R21_PROVENANCE_AND_CLEANUP_ONLY',source852_unchanged:true,gate_unchanged:true,avd_unchanged:true,historical_unchanged:true,settings_readback:true,live,devices:devices.stdout,shared_adb_retained:true,historical_r8_cleanup:'INCONCLUSIVE_UNCHANGED'});
const transport=results.every(r=>r.status==='PASS_NATIVE_RENDER_TRANSPORT_ONLY')&&noFatal&&coordinator.exit_code===0&&envelope.failure===null;
write('acceptance-validation',{at:new Date().toISOString(),decision:transport?'PASS_SINGLE_JOURNEY_RENDER_TRANSPORT_ONLY':'PARTIAL_OR_FAILED_RENDER_TRANSPORT',results,images,builds:1,boots:1,native_entries:results.filter(r=>r.status!=='NOT_RUN').length,native_corrections:0,fullDay122Acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED',responsive_acceptance_delta:0,talkback_delta:0,system_delta:0,scope:'NATIVE_RENDER_WIDGET_ACTION_REHEARSAL_QA_FIXTURES_NOT_TALKBACK_OR_LIVE_BACKEND'});
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const artifacts=walk(out).sort().map(ref),secret=/(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
for(const p of artifacts.filter(p=>/\.(json|log|txt|md|dart|mjs|ps1)$/.test(p.path)))assert(!secret.test(fs.readFileSync(path.join(ROOT,p.path),'utf8')),'Credential scan matched; no publication');
await new Promise(r=>setTimeout(r,250));artifacts.forEach(check);
write('manifest',{at:new Date().toISOString(),artifacts,source_refs:['scripts/qa/day122-closure/launch-r21.mjs','scripts/qa/day122-closure/Invoke-R21Batch.ps1','scripts/qa/day122-closure/native-journey-r21.mjs','scripts/qa/day122-closure/DeviceCanaryR21.ps1','scripts/qa/day122-closure/pending-reader.mjs','scripts/qa/day122-closure/capture-bracket.mjs','scripts/qa/day122-closure/close-r21.mjs'].map(ref),fullDay122Acceptance:false,writer_stability_checked:true,scan:'Bounded credential patterns; no full PII claim or upload'});
const manifest=ref(`${rel}/manifest.json`);artifacts.forEach(check);write('publication-validation',{at:new Date().toISOString(),decision:'PASS_SCOPED_R21_PUBLICATION_ONLY',manifest,artifacts:artifacts.length,transport_pass:transport,fullDay122Acceptance:false});console.log(JSON.stringify({manifest,artifacts:artifacts.length,transport_pass:transport,results:results.map(({journey,status,checkpoints,expected})=>({journey,status,checkpoints,expected}))}));

