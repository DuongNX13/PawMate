// Reconcile the one c5 TalkBack attempt without overwriting its test failure.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
import {requireEngineTap, verifyQ3Contacts} from './c3-q3-home.mjs';
import {verifyHomeFocusAndOutcome} from './hybrid-home-proof.mjs';

const base='output-evidence/ui-v033-v034-runtime/day-122/c3-q3-home-20261120-c5';
const n=base+'/native', run='closure-c3-q3-home-20261120-c5', caseId='TB-HOME-PET';
const get=(path)=>read(`${n}/${path}.json`);
const raw=(path)=>readFileSync(resolve(ROOT,n,path),'utf8');
const events=raw('collector/screen.xml.events.jsonl').trim().split(/\r?\n/).map(JSON.parse);
const checkpoints=Object.fromEntries(['mochi','bap','detail','returned'].map(name=>[name,raw(`${name}.xml`)]));
const observations=[1,2,3].map(i=>get(`observation-${i}`));
const pkg='com.pawmate.pawmate_mobile';
const deviceWindow=get('operator-window');
const observed=verifyHomeFocusAndOutcome({run,packageName:pkg,events:events.filter(e=>e.stage!=='EVENT'||e.event_time>deviceWindow.deviceUptime),checkpoints,observations});
assert.equal(observed.focusAndOutcome,'VERIFIED');
const traces=readdirSync(resolve(ROOT,n)).filter(f=>f.endsWith('-dispatch.json'))
  .map(f=>read(`${n}/${f}`)).sort((a,b)=>a.before-b.before);
const q3=verifyQ3Contacts(raw('getevent-all.txt'),traces,get('touch-binding').binding.node);
assert.equal(q3.actions,6);
assert.equal(q3.transitions,16);
const engine=get('engine-action-witness');
const finalObservation=Date.parse(observations[2].at);
assert(Number.isFinite(finalObservation) && finalObservation < events.at(-1).device_wall_ms);
for (const [id,route,end] of [['open-bap','/pets',get('navigate-back-dispatch').wallBefore-1],
  ['navigate-back','/pets/bap',finalObservation]]) {
  const tap=get(`${id}-dispatch`);
  requireEngineTap(engine,{run,pid:tap.appPid,label:tap.label,route,start:tap.wallBefore,end});
}
assert.equal(engine.length,2);
for (const f of ['service-before.txt','service-after.txt']) {
  assert.match(raw(f),/Bound services:\{Service\[label=TalkBack[,\]]/);
  assert.match(raw(f),/touchExplorationEnabled=true/);
}
const installed=get('installed');
const build=read(base+'/apk.json');
assert.equal(installed.sha256,build.apk.sha256);
assert.deepEqual(ref(build.apk.path),build.apk);
const video=get('video/result');
assert(video.decode_exit_code===0 && video.exit_code===0 && video.frame_count>=276);
assert.match(get('video/ready').status,/STREAM_FRAME_DECODED/);
const sheet=ref(n+'/review-contact-sheet.png');
assert.equal(sheet.sha256,'7f7c3d2aebaf777db7c85cb605156a7916f62d46bf96b43a1c07c4f72111ac0e');
const closed=get('capture-before-restore'), response=get('response'), shell=get('runtime-result');
assert(closed.record_closed && closed.recorder_exit===0 && Date.parse(closed.at) > finalObservation);
assert(response.run===run && response.observations===3 && response.input_method===undefined);
assert(shell.collector_finished && !shell.cleanup_errors.length && /Passive drive terminal failed/.test(shell.failure));
const testLog=raw('drive.stdout.log');
assert.equal([...testLog.matchAll(/EXCEPTION CAUGHT BY FLUTTER TEST FRAMEWORK/g)].length,2);
assert.match(testLog,/A SemanticsHandle was active at the end of the test[\s\S]*WidgetTester\._endOfTestVerifications/);
assert.match(testLog,/Failure in method: Observe externally driven Home\/Pet only/);
assert.doesNotMatch(raw('logcat.stdout.log'),/FATAL EXCEPTION|ANR in |Unhandled Exception|PlatformException/i);
const terminal=read(base+'/terminal.json');
assert(terminal.run_error.error==='C3 Home exited 1' && terminal.cases_complete===0);
assert(terminal.cleanup.settings_restored && terminal.cleanup.original_avd_unchanged && terminal.cleanup.original_gate_unchanged);
assert(terminal.cleanup.owned_stop.decision==='PASS' && terminal.cleanup.owned_stop.serial_absent && terminal.cleanup.owned_stop.ports_absent);
assert.equal(get('talkback-permission-restore').decision,'PASS');

const receipt={run,case_id:caseId,native_case_decision:'PASS',q5_used:false,
  device_api:35,input:'Q3_EMULATOR_CONSOLE',observations:3,focus_and_outcome:observed.focusAndOutcome,
  qa_wrapper_decision:'FAIL_HARNESS_POST_CAPTURE_TEARDOWN',qa_wrapper_exit:1,
  wrapper_failure:'WidgetTester teardown asserted extra SemanticsHandle after app observation and capture; original exit retained',
  video_review:{reviewer:'Codex (self-check)',verdict:'PASS',frames:[50,75,100,125,175,200,225,250,275],
    outcome:'Home → correct Bắp detail → Home with accessibility focus restored to Bắp',artifact:sheet},
  cleanup:'PASS',day122:'BLOCKED',day123:'NOT_STARTED',
  artifacts:[...Object.keys(checkpoints).map(k=>`${n}/${k}.xml`),...[1,2,3].map(i=>`${n}/observation-${i}.json`),
    ...traces.map(t=>`${n}/${t.id}-dispatch.json`), ...['collector/screen.xml.events.jsonl','getevent-all.txt',
      'engine-action-witness.json','service-before.txt','service-after.txt','installed.json','response.json',
      'capture-before-restore.json','runtime-result.json','drive.stdout.log','logcat.stdout.log','talkback-permission-restore.json',
      'video/result.json','video/ready.json','video/capture.h264'].map(s=>`${n}/${s}`),`${base}/terminal.json`].map(ref)};
writeFileSync(resolve(ROOT,base,'home-acceptance-reconciliation.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({caseId,native:receipt.native_case_decision,wrapper:receipt.qa_wrapper_decision,cleanup:'PASS'}));
