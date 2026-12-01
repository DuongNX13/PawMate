import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, read, ref } from '../day113/reconcile.mjs';
import { parseDeviceLog } from './diagnostic-interval.mjs';

const pkg='com.pawmate.pawmate_mobile';
const root='output-evidence/ui-v033-v034-runtime/day-122';
const original=pin(`${root}/diagnostics-inspection-20261102/inspection.json`,
  'd54ebfcddd1c5e4917bbd5b5a32abad8405035b8feca600e7e0826203dea7360');
const gate=pin('docs/management/gates/D122-EXIT-20261020.json',
  '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
const visual=pin(`${root}/last-stress-r66-20261118.json`,
  'aeb792c0530c0b61617e160c3aa61faaaaf3784048e415e077dfac618ae56159');
const historical=read(original.path);
assert.deepEqual([read(gate.path).decision,read(gate.path).day123],['BLOCKED','NOT_STARTED']);
assert.deepEqual(ref(historical.source_log.path),historical.source_log);
assert.equal(new Set(historical.results.map(x=>x.id)).size,113);
const host=parseDeviceLog(raw(historical.source_log.path),{year:2026,utcOffsetMinutes:420});
const byLine=new Map(host.map(r=>[r.line,r]));
const unresolved=historical.results.filter(r=>r.decision==='UNRESOLVED_DIAGNOSTICS');
assert.equal(unresolved.length,8);
const storageIds=[
  'ANDROID-P2-08-360x800','ANDROID-P2-08-390x844','ANDROID-P2-08-430x932',
  'ANDROID-STRESS-PetEdit','ANDROID-STRESS-ShelterChat',
];
const keyboard={
  'ANDROID-P1-11-360x800':{origin:'ANDROID-P1-04-360x800',pairs:[['Show',56680,56822,57049],['Hide',56790,56900,57050]]},
  'ANDROID-P1-11-430x932':{origin:'ANDROID-P1-04-430x932',pairs:[['Show',60115,60222,null],['Hide',60236,60246,60316]]},
  'ANDROID-P2-02-430x932':{origin:'ANDROID-P1-13-430x932',pairs:[['Show',60381,60633,61022],['Hide',60606,60779,61024]]},
};
const recognizedStorageErrors=[
  'Key mismatch detected during cipher initialization: Algorithm changed detected',
  'This typically occurs after an algorithm change.',
  'Stored key cannot be decrypted with current algorithm.',
];
const crash=/FATAL EXCEPTION|ANR in|\bam_anr\b|\bam_crash\b|Fatal signal|Unhandled Exception|PlatformException|MissingPluginException|EXCEPTION CAUGHT BY FLUTTER|Some tests failed|Lost \d+ log messages|chatty.*expire/iu;
function pin(p,sha){const q=ref(p);assert.equal(q.sha256,sha,p);return q;}
function raw(p){return fs.readFileSync(path.join(ROOT,p),'utf8');}
function only(rows, check, label){const a=rows.filter(check);assert.equal(a.length,1,label);return a[0];}
function assertNoCrash(rows){assert.equal(rows.filter(r=>r.priority==='F'||crash.test(r.text)).length,0,'Crash/ANR/coverage signal retained; cannot classify as recovered');}
function storage(row,interval){
  assert.deepEqual(row.failures.map(f=>f.message),recognizedStorageErrors);
  const errors=interval.filter(x=>x.pid===row.pid&&x.priority==='E');
  assert.deepEqual(errors,row.failures,'Unexpected app error in target interval');
  const tid=errors[0].tid;
  assert.ok(errors.every(e=>e.tag==='FlutterSecureStorage'&&e.tid===tid));
  const trace=interval.filter(x=>x.pid===row.pid&&x.tid===tid&&x.tag==='FlutterSecureStorage'&&x.line>errors.at(-1).line);
  const steps=[
    'Starting data migration from saved to current cipher algorithms...',
    'Successfully decrypted 0 items with saved cipher',
    'Step 6/6: No data to migrate, continuing...',
    'Non-biometric migration completed successfully! Migrated 0 items.',
    'Data migration completed successfully!',
  ].map(message=>only(trace,r=>r.message===message,`Missing or duplicate recovery marker: ${message}`));
  const lines=steps.map(s=>s.line);
  assert.deepEqual([...lines].sort((a,b)=>a-b),lines,'Recovery must be in order');
  assert.equal(steps.at(-1).priority,'I');
  return {id:row.id,disposition:'RECOVERED_EMPTY_QA_STORE_ONLY',pid:row.pid,tid,
    warning_lines:errors.map(x=>x.line),recovery_lines:lines,recovery_ms:steps.at(-1).epoch-errors[0].epoch,
    limit:'No proof for populated-store migration, data retention or production readiness'};
}
function ime(row,interval,{origin,pairs},lineIndex=byLine){
  const errors=interval.filter(x=>x.pid===row.pid&&x.priority==='E');
  assert.deepEqual(errors,row.failures,'Unexpected app error in target interval');
  assert.deepEqual(errors.map(x=>x.line),pairs.map(p=>p[3]).filter(Boolean));
  const actions=pairs.map(([kind,requestLine,completeLine,timeoutLine])=>{
    const request=lineIndex.get(requestLine),done=lineIndex.get(completeLine);
    const state=kind==='Show'?'Shown':'Hidden';
    const prefix=`${pkg}:`;
    assert.ok([request,done].every(x=>x.tag==='ImeTracker'&&x.pid===row.pid&&x.tid===row.pid));
    assert.ok(request.message.startsWith(prefix));
    const token=request.message.slice(prefix.length).split(':')[0];
    assert.match(token,/^[0-9a-f]+$/u);
    assert.ok(request.message.startsWith(`${prefix}${token}: onRequest${kind} `));
    assert.equal(done.message,`${prefix}${token}: on${state}`);
    const requestToCompletionMs=done.epoch-request.epoch;
    assert.ok(requestToCompletionMs>0&&requestToCompletionMs<1000,
      'Do not attribute a functional stall to a mere late report');
    assert.ok(done.line<row.start_line,'IME transition completed before flagged case started');
    const originInterval=only(historical.results,r=>r.id===origin,'IME origin case missing');
    assert.ok(originInterval.pid===row.pid&&originInterval.start_line<request.line&&
      originInterval.end_line>done.line,'Request and completion must be inside the earlier case');
    const timeout=timeoutLine===null?null:lineIndex.get(timeoutLine);
    if(timeout){
      assert.ok(errors.includes(timeout)&&timeout.tag==='FrameTracker'&&timeout.tid===row.pid);
      assert.equal(timeout.message,`force finish cuj, time out: J<IME_INSETS_${kind.toUpperCase()}_ANIMATION::${kind==='Show'?0:1}@1@${pkg}>`);
      assert.ok(timeout.epoch-done.epoch>9000);
      // Rule out a new request of the same kind between completion and warning.
      assert.ok(!host.some(x=>x.line>done.line&&x.line<timeout.line&&x.pid===row.pid&&x.tag==='ImeTracker'&&
        x.message.startsWith(prefix)&&x.message.includes(`: onRequest${kind} `)&&
        !x.message.includes('HIDE_SOFT_INPUT_ON_ANIMATION_STATE_CHANGED')));
    }
    return {kind,request_line:request.line,completion_line:done.line,timeout_line:timeout?.line??null,
      ime_request_to_completion_ms:requestToCompletionMs,late_report_after_completion_ms:timeout?timeout.epoch-done.epoch:null};
  });
  return {id:row.id,disposition:'LATE_FRAME_METRICS_TIMEOUT_NO_FUNCTIONAL_STALL_IN_LINKED_TRANSITIONS',pid:row.pid,earlier_case:origin,
    actions,correlation:'Completed earlier same-PID ImeTracker transitions; FrameTracker has no ImeTracker request token',
    limit:'Retains rendering/performance warning; does not establish smooth frames, cause in Android renderer, or whole-flow IME acceptance'};
}

const results=unresolved.map(row=>{
  const interval=host.filter(r=>r.line>=row.start_line&&r.line<=row.end_line);
  assert.equal(interval[0].line,row.start_line);
  assert.equal(interval.at(-1).line,row.end_line);
  assertNoCrash(interval);
  if(storageIds.includes(row.id)) return storage(row,interval);
  assert.ok(keyboard[row.id],`Unknown unresolved row ${row.id}`);
  return ime(row,interval,keyboard[row.id]);
});

const r3=`${root}/onboarding-20261020-r3`;
const seal=pin(`${r3}/publication-seal.json`,'58f4c90540dd81a6b660f632f8420d449f0d6c3740dff9c8df157bc34c740a35');
const r3Pins=['logcat.txt','drive.stdout.log','runtime-result.json','response.json','instrumented.apk','1-top.json','2-end.json','1-top.png','2-end.png'].map(n=>{
  const r=ref(`${r3}/${n}`);
  assert.deepEqual(r,only(read(seal.path).files,p=>p.path===r.path,'r3 sealed source missing'));
  return r;
});
const r3Log=parseDeviceLog(raw(`${r3}/logcat.txt`),{year:2026,utcOffsetMinutes:0});
const start=only(r3Log,x=>x.tag==='flutter'&&x.message==='00:00 +0: D122 isolated Onboarding host compositor and real IME','r3 start');
const owner=only(r3Log,x=>x.line<start.line&&x.tag==='ActivityManager'&&x.message.startsWith(`Start proc ${start.pid}:${pkg}/`),'r3 pid owner');
const end=only(r3Log,x=>x.line>start.line&&x.pid===start.pid&&x.tag==='flutter'&&x.message==='00:13 +2: All tests passed!','r3 end');
assert.match(raw(`${r3}/drive.stdout.log`),new RegExp('I/flutter \\( '+start.pid+'\\): 00:13 \\+2: All tests passed!','u'));
const r3interval=r3Log.filter(r=>r.line>=owner.line&&r.line<=end.line);
assertNoCrash(r3interval);
const r3errors=r3interval.filter(r=>r.pid===start.pid&&r.priority==='E');
const runtime=read(`${r3}/runtime-result.json`), response=read(`${r3}/response.json`);
assert.deepEqual(runtime.apk,r3Pins.find(x=>x.path.endsWith('/instrumented.apk')));
assert.deepEqual([runtime.exit_code,runtime.capture_error,runtime.checkpoints,response.run,response.rows[0].id,response.rows[0].runtime],
  [0,null,2,'onboarding-r3','ANDROID-STRESS-Onboarding','PASS']);
const packets=['1-top','2-end'].map(n=>{
  const p=read(`${r3}/${n}.json`), png=r3Pins.find(x=>x.path.endsWith(`/${n}.png`));
  assert.equal(p.png_sha256,png.sha256);
  assert.deepEqual([p.run,p.id,p.screen],['onboarding-r3','ANDROID-STRESS-Onboarding','OnboardingScreen']);
  return p;
});
assert.deepEqual(packets.map(p=>p.stage),['top','end']);
const offsetCandidates=Array.from({length:1681},(_,i)=>i-840).filter(m=>
  packets.every(p=>Date.parse(p.at)>=start.epoch-m*60000&&Date.parse(p.at)<=end.epoch-m*60000));
assert.deepEqual(offsetCandidates,[420]);
const r3Summary={id:'ANDROID-STRESS-Onboarding',pid:start.pid,owner_line:owner.line,test_start_line:start.line,test_end_line:end.line,
  lines_scanned:r3interval.length,duration_on_device_ms:end.epoch-start.epoch,app_error_lines:r3errors.map(x=>x.line),
  disposition:r3errors.length?'RETAIN_APP_ERRORS':'SCANNED_OWNED_DEVICE_LOCAL_INTERVAL_NO_FATAL_OR_APP_ERROR_MATCH',
  clock:{independent_timezone_proof:false,inferred_offset_minutes:offsetCandidates[0],
    limit:'Uses unique offset fitting both device-generated packets; original independent timezone gate not claimed'}};
const output=`${root}/historical-diagnostics-r67-20261118.json`;
const record={at:new Date().toISOString(),original,gate,visual,inputs:[historical.source_log,seal,...r3Pins],
  results,r3:r3Summary,unchanged:{historical_clean_scoped_intervals:104,visual:read(visual.path).visual,
    day122:'BLOCKED',day123:'NOT_STARTED'},scope:'Read-only local log triage; no new Android or TalkBack execution and no acceptance change'};

if(process.argv.includes('--negative-replay')){
  const s=unresolved.find(x=>storageIds.includes(x.id));
  const interval=host.filter(x=>x.line>=s.start_line&&x.line<=s.end_line);
  assert.throws(()=>storage(s,interval.filter(x=>x.message!=='Data migration completed successfully!')),/Missing/u);
  assert.throws(()=>storage(s,interval.map(x=>x.message==='Data migration completed successfully!'?{...x,tid:x.tid+1}:x)),/Missing/u);
  assert.throws(()=>assertNoCrash([...interval,{priority:'E',text:'FATAL EXCEPTION: foreign process'}]),/Crash/u);
  const k=unresolved.find(x=>keyboard[x.id]), recipe=keyboard[k.id];
  const imeWindow=host.filter(x=>x.line>=k.start_line&&x.line<=k.end_line);
  const [, , completion]=recipe.pairs[0], changed=new Map(byLine), originalEvent=changed.get(completion);
  changed.set(completion,{...originalEvent,message:originalEvent.message.replace(/:[0-9a-f]+: /u,':00000000: ')});
  assert.throws(()=>ime(k,imeWindow,recipe,changed),/Expected values/u);
  assert.throws(()=>ime(k,imeWindow,{...recipe,origin:k.id}),/earlier case/u);
  console.log('PASS negative fixtures: missing migration milestone, wrong TID, foreign fatal, wrong IME token, wrong interval');
}else if(process.argv.includes('--publish')){
  fs.writeFileSync(path.join(ROOT,output),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
  const published=read(output);
  assert.deepEqual(published,record);
  [original,gate,visual,...record.inputs].forEach(r=>assert.deepEqual(ref(r.path),r));
  console.log(JSON.stringify({receipt:ref(output),storage:storageIds.length,ime:Object.keys(keyboard).length,r3:r3Summary}));
}else{
  console.log(JSON.stringify({storage:storageIds.length,ime:Object.keys(keyboard).length,r3:r3Summary}));
}
