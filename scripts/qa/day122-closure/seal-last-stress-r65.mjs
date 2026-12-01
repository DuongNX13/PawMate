import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, ref, read } from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/closure-20261118-r65`;
const prev = ref(`${day}/request-recovery-r64-20261118.json`);
assert.equal(prev.sha256, '992bb17c789fa558739610fcdeaa001b4b63713cd7ca751434dcc9ca438bde16');
const visual = {...read(prev.path).visual};
assert.deepEqual(visual, {PASS:100,FAIL:11,CAPTURE_REQUIRED:2});
const buildRef = ref(`${day}/closure-20261118-r63-build/apk.json`);
const build = read(buildRef.path);
const { source } = read(`${day}/closure-20261020-r4/baseline.json`);
assert.equal(source.length, 852);
for (const f of [...source,build.target,build.gate,build.apk,build.stressContract,build.template,build.build_driver,build.source_copy,...build.fixture]) {
  assert.deepEqual(ref(f.path), f);
}
const gate = read(build.gate.path);
assert.deepEqual([gate.decision,gate.day123], ['BLOCKED','NOT_STARTED']);
const pin = name => ref(`${run}/${name}`);
const get = name => read(`${run}/${name}.json`);
const raw = name => fs.readFileSync(path.join(ROOT,run,name),'utf8');
const terminal = get('terminal'), clean = terminal.cleanup;
assert.equal(terminal.run_error,null);
assert.ok(clean.original_gate_unchanged && clean.original_avd_unchanged && clean.settings_restored &&
  !clean.restore_error && !clean.stop_error && !clean.log_error);
assert.deepEqual([clean.owned_stop.decision,clean.owned_stop.serial_absent,clean.owned_stop.ports_absent],['PASS',true,true]);
const restored = get('restore-readback'), baseline = get('device-baseline');
assert.equal(restored.consecutive_matches,2);
for (const s of restored.samples.slice(-2)) {
  assert.deepEqual(s.differences, []);
  assert.deepEqual(s.state,baseline);
}
const installed=get('installed'), display=get('stress-display'), dispatch=get('dispatch');
assert.deepEqual(dispatch.apk,build.apk);
assert.equal(dispatch.runner_sha,ref('scripts/qa/day122-closure/Invoke-LastStressR65.ps1').sha256);
assert.deepEqual([installed.api,installed.serial,installed.hash,display.font],[35,'emulator-5556',build.apk.sha256,'2.0']);
assert.match(display.size,/Override size: 960x1704/u);
assert.match(display.density,/Override density: 480/u);
assert.equal(get('offline').accepted,true);

const review = new Map(), dispositions = new Map();
for (const arg of process.argv.slice(2)) {
  const decision = arg.match(/^--(Onboarding|VetMap)=(PASS|FAIL|CAPTURE_REQUIRED)$/u);
  if(decision) {
    assert.ok(!dispositions.has(decision[1]));
    dispositions.set(decision[1], decision[2]);
    continue;
  }
  const shot = arg.match(/^(ANDROID-STRESS-(?:Onboarding|VetMap)-[a-z0-9-]+)=([a-f0-9]{64})$/u);
  assert.ok(shot && !review.has(shot[1]),'Provide stage=reviewed PNG SHA-256');
  review.set(shot[1],shot[2]);
}
assert.equal(dispositions.size,2);
assert.ok(review.size>0);
const accounted = new Set();
const log = raw('logcat-final.txt').split(/\r?\n/u), journal = get('commands');
const results = ['Onboarding','VetMap'].map(family => {
  const id = `ANDROID-STRESS-${family}`, row = get(id);
  assert.deepEqual([row.id,row.family,row.dp,row.physical,row.font,row.apk_sha256],
    [id,family,[320,568],[960,1704],'2.0',build.apk.sha256]);
  assert.ok(Number.isInteger(row.app_pid) && row.app_pid>0);
  const find = kind => log.findIndex(s => s.includes('D122_R65: ') && s.endsWith(`${kind}:${id}`));
  const lo = find('BEGIN'), hi = find('END'), epoch = s => Number(s.trim().split(/\s+/u)[0]);
  assert.ok(lo>=0 && hi>lo && epoch(log[lo])>=Number(raw(`${id}-clock-start.txt`))-0.001 &&
    epoch(log[hi])<=Number(raw(`${id}-clock-end.txt`))+0.001);
  const signal = /FATAL EXCEPTION|am_anr|ANR in |am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u;
  const signals = log.slice(lo,hi+1).filter(s=>signal.test(s));
  const a=journal.findIndex(c=>c.argv?.includes(`BEGIN:${id}`)), b=journal.findIndex(c=>c.argv?.includes(`END:${id}`));
  assert.ok(a>=0 && b>a);
  const actions = journal.slice(a,b).filter(c=>c.argv?.[3]==='input');
  const taps=actions.filter(c=>c.argv[4]==='touchscreen'&&c.argv[5]==='tap');
  assert.equal(taps.length,row.actions.length);
  for(const [i,action] of row.actions.entries()){
    assert.equal(taps[i].exit_code,0);
    assert.deepEqual(taps[i].argv.slice(6).map(Number),action.point);
  }
  assert.equal(new Set(row.stages).size,row.stages.length);
  const stage = name => `${id}-${name}`;
  const captures=row.stages.map(name=>{
    const stem=stage(name), png=pin(`${stem}.png`), xml=pin(`${stem}.xml`), metrics=pin(`${stem}-metrics.json`);
    const header=fs.readFileSync(path.join(ROOT,png.path)).subarray(0,24);
    assert.equal(header.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.deepEqual([header.readUInt32BE(16),header.readUInt32BE(20)],[960,1704]);
    if(review.has(stem)){
      assert.equal(review.get(stem),png.sha256);
      accounted.add(stem);
    }
    return {name,png,xml,metrics,reviewed:review.has(stem)};
  });
  const verdict=dispositions.get(family);
  if(verdict==='PASS'){
    assert.equal(row.status,'NATIVE_STRESS_CAPTURED_REVIEW_REQUIRED');
    assert.ok(!row.first_failure && row.proof);
    assert.deepEqual(signals,[]);
    const p=row.proof;
    const mustReview=family==='Onboarding'?[p.name,p.ime,p.breed,p.age,p.continue]:
      [p.denied,p.enable,p.fallback,p.unavailable,p.retry,p.list];
    for(const s of mustReview) assert.ok(accounted.has(stage(s)),`Unreviewed required stage: ${s}`);
    if(family==='Onboarding'){
      assert.ok(get(`${stage(p.ime)}-metrics`).ime.visible);
      assert.ok(!get(`${stage(p.closed)}-metrics`).ime.visible);
      assert.match(raw(`${stage(p.ime)}.xml`),/text="QA_Mochi"/u);
      assert.ok(actions.some(c=>c.argv.includes('KEYCODE_BACK')&&c.exit_code===0));
    }else{
      assert.match(raw(`${stage(p.destination)}.xml`),/QA: \/vets\/list/u);
    }
  }else if(verdict==='FAIL'){
    assert.ok(captures.some(s=>s.reviewed && s.name!=='menu'),'FAIL requires illustrated defect');
  }
  if(verdict!=='CAPTURE_REQUIRED'){visual.CAPTURE_REQUIRED--;visual[verdict]++;}
  return {id,verdict,runner_verdict:row.status,first_failure:row.first_failure??null,proof:row.proof??null,
    app_pid:row.app_pid,row:pin(`${id}.json`),signals,captures};
});
assert.equal(accounted.size,review.size);
assert.equal(Object.values(visual).reduce((x,y)=>x+y,0),113);
const receipt = {
  decision:gate.decision,day123:gate.day123,visual,total_visual:113,source_count:source.length,
  previous:prev,build:buildRef,gate:build.gate,terminal:pin('terminal.json'),dispatch:pin('dispatch.json'),
  installed:pin('installed.json'),readback:pin('restore-readback.json'),journal:pin('commands.json'),
  log:pin('logcat-final.txt'),results,scope:'Scoped native visual and interaction; fixtures only; not TalkBack or Day122 acceptance',
};
const out=`${day}/last-stress-r65-20261118.json`;
fs.writeFileSync(path.join(ROOT,out),`${JSON.stringify(receipt,null,2)}\n`,{flag:'wx'});
console.log(JSON.stringify({receipt:ref(out),visual,results:results.map(r=>[r.id,r.verdict,r.runner_verdict,r.first_failure])}));
