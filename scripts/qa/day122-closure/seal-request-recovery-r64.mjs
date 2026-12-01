import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, ref, read } from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/closure-20261118-r64`;
const buildRef = ref(`${run}-build/apk.json`);
const build = read(buildRef.path);
const prior = ref(`${day}/remaining-stress-r63-20261118.json`);
assert.equal(prior.sha256, '8b62e587087b67017ba6017eb4c2aa534398534c258ffd53bd904a05271e0612');
const previous = read(prior.path);
assert.deepEqual(previous.visual, { PASS: 99, FAIL: 11, CAPTURE_REQUIRED: 3 });
const long = previous.attempts.find(a => a.suffix === 'r63-c1').rows.find(r => r.id === 'ANDROID-STRESS-MyRequests');
assert.equal(long.status, 'NATIVE_STRESS_CAPTURED_REVIEW_REQUIRED');
assert.deepEqual(Object.keys(long.proof.requests), Array.from({length:12}, (_, i) => String(i+1)));
assert.equal(long.signals.length, 0);
const requiredPrior = ['request-scroll-1','request-scroll-2','request-scroll-12','request-scroll-31'];
for (const stage of requiredPrior) {
  const p = long.stages.find(item => item.stage === stage);
  assert.equal(p.visually_inspected, true);
  for (const f of [p.png,p.xml,p.metrics,long.row]) assert.deepEqual(ref(f.path), f);
}
const { source } = read(`${day}/closure-20261020-r4/baseline.json`);
assert.equal(source.length, 852);
for (const pin of [...source, build.target, build.gate, build.apk, build.stressContract,
  build.fixture_part, build.source_copy, ...build.fixture]) assert.deepEqual(ref(pin.path), pin);
const gate = read(build.gate.path);
assert.deepEqual([gate.decision, gate.day123], ['BLOCKED','NOT_STARTED']);
const pin = name => ref(`${run}/${name}`);
const get = name => read(`${run}/${name}.json`);
const raw = name => fs.readFileSync(path.join(ROOT, run, name), 'utf8');
const terminal = get('terminal');
const c = terminal.cleanup;
assert.deepEqual([terminal.run_error, terminal.cases_complete], [null,3]);
assert.ok(c.original_gate_unchanged && c.original_avd_unchanged && c.settings_restored &&
  !c.restore_error && !c.stop_error && !c.log_error);
assert.deepEqual([c.owned_stop.decision,c.owned_stop.serial_absent,c.owned_stop.ports_absent], ['PASS',true,true]);
const baseline = get('device-baseline'), restore = get('restore-readback');
assert.equal(restore.consecutive_matches, 2);
for (const s of restore.samples.slice(-2)) {
  assert.deepEqual(s.differences, []);
  assert.deepEqual(s.state, baseline);
}
const dispatch = get('dispatch'), installed = get('installed'), display = get('stress-display');
assert.deepEqual(dispatch.apk, build.apk);
assert.equal(dispatch.runner_sha, ref('scripts/qa/day122-closure/Invoke-RequestRecoveryR64.ps1').sha256);
assert.equal(dispatch.oracle_sha, ref('scripts/qa/day122-closure/RequestRecoveryR64Scenario.ps1').sha256);
assert.deepEqual([installed.api, installed.serial, installed.hash, display.font],[35,'emulator-5556',build.apk.sha256,'2.0']);
assert.match(display.size, /Override size: 960x1704/u);
assert.match(display.density, /Override density: 480/u);
assert.equal(get('offline').accepted, true);
const reviewed = new Map();
for (const arg of process.argv.slice(2)) {
  const m = arg.match(/^(ANDROID-REQUEST-RECOVERY-(?:Empty|Retry|Discovery)-(?:initial|seek-1|destination))=([a-f0-9]{64})$/u);
  assert.ok(m && !reviewed.has(m[1]), 'Provide original reviewed PNG hashes without duplicates');
  reviewed.set(m[1], m[2]);
}
const visualSet = ['Empty-initial','Empty-seek-1','Retry-initial','Retry-seek-1','Discovery-seek-1','Retry-destination'];
assert.deepEqual([...reviewed.keys()].sort(), visualSet.map(v => `ANDROID-REQUEST-RECOVERY-${v}`).sort());
const logs = raw('logcat-final.txt').split(/\r?\n/u);
const journal = get('commands');
const cases = Object.entries({
  Empty:'Khám phá bé cần nhận nuôi', Retry:'Thử lại', Discovery:'Khám phá các bé',
}).map(([family,action]) => {
  const id = `ANDROID-REQUEST-RECOVERY-${family}`;
  const row = get(id);
  assert.deepEqual([row.id,row.dp,row.physical,row.font,row.apk_sha256,row.status],
    [id,[320,568],[960,1704],'2.0',build.apk.sha256,'NATIVE_STRESS_CAPTURED_REVIEW_REQUIRED']);
  assert.ok(!row.first_failure && Number.isInteger(row.app_pid) && row.app_pid>0);
  assert.deepEqual(row.stages,['menu','initial','seek-1','destination']);
  const mark = kind => logs.findIndex(s => s.includes('D122_R64: ') && s.endsWith(`${kind}:${id}`));
  const lo = mark('BEGIN'), hi = mark('END');
  const epoch = s => Number(s.trim().split(/\s+/u)[0]);
  assert.ok(lo>=0 && hi>lo && epoch(logs[lo])>=Number(raw(`${id}-clock-start.txt`))-0.001 &&
    epoch(logs[hi])<=Number(raw(`${id}-clock-end.txt`))+0.001);
  const signals = logs.slice(lo,hi+1).filter(s => /FATAL EXCEPTION|am_anr|ANR in |am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(s));
  assert.deepEqual(signals, []);
  const a = journal.findIndex(c => c.argv?.includes(`BEGIN:${id}`));
  const b = journal.findIndex(c => c.argv?.includes(`END:${id}`));
  assert.ok(a>=0 && b>a);
  const taps = journal.slice(a,b).filter(c => c.argv?.[4]==='touchscreen' && c.argv?.[5]==='tap');
  assert.equal(taps.length,2);
  assert.deepEqual(row.actions.map(a => [a.stage,a.label]),[['menu',family==='Empty'?'QA Empty':'QA Error'],['seek-1',action]]);
  for (const [i,act] of row.actions.entries()) {
    assert.equal(taps[i].exit_code,0);
    assert.deepEqual(taps[i].argv.slice(6).map(Number), act.point);
    const nodes = [...raw(`${id}-${act.stage}.xml`).matchAll(/<node\b[^>]+>/gu)].map(m=>m[0]);
    const hits = nodes.filter(s => (s.includes(`content-desc="${act.label}"`) || s.includes(`text="${act.label}"`)) &&
      s.includes('package="com.pawmate.pawmate_mobile"'));
    assert.equal(hits.length,1);
    for (const s of ['class="android.widget.Button"','enabled="true"','clickable="true"']) assert.ok(hits[0].includes(s));
    const [l,t,r,h] = act.bounds;
    assert.ok(hits[0].includes(`bounds="[${l},${t}][${r},${h}]"`));
    const [L,T,R,H] = get(`${id}-${act.stage}-metrics`).viewport;
    assert.ok(L<=l && T<=t && R>=r && H>=h && r-l>=144 && h-t>=144);
  }
  assert.ok(raw(`${id}-initial.xml`).includes(row.proof.state));
  const dest = raw(`${id}-destination.xml`);
  assert.ok(!dest.includes(row.proof.state));
  for (const label of family==='Retry' ? ['1 đơn đang được theo dõi','Đơn nhận nuôi Mochi, Đang xem xét'] : ['QA destination /adoption']) {
    assert.ok(dest.includes(label));
  }
  const stages = row.stages.map(stage => {
    const stem = `${id}-${stage}`, png = pin(`${stem}.png`), xml = pin(`${stem}.xml`), metrics = pin(`${stem}-metrics.json`);
    const header = fs.readFileSync(path.join(ROOT,png.path)).subarray(0,24);
    assert.equal(header.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.deepEqual([header.readUInt32BE(16),header.readUInt32BE(20)],[960,1704]);
    if (reviewed.has(stem)) assert.equal(png.sha256, reviewed.get(stem));
    return {stage,png,xml,metrics,reviewed:reviewed.has(stem)};
  });
  return {id, row:pin(`${id}.json`), watched_pid:row.app_pid, action, stages, signals, outcome:row.proof.outcome};
});
const out = `${day}/request-recovery-r64-20261118.json`;
const receipt = {
  decision:gate.decision,day123:gate.day123, visual:{PASS:100,FAIL:11,CAPTURE_REQUIRED:2},total_visual:113,
  classification:{id:'ANDROID-STRESS-MyRequests',from:'CAPTURE_REQUIRED',to:'PASS',
    scope:'Visual: long content R63 plus native empty/error R64. UI recovery only; no production destination data, backend or TalkBack.'},
  previous:prior, build:buildRef, gate:build.gate, source_count:source.length,
  cleanup:{device_baseline:pin('device-baseline.json'),restore:pin('restore-readback.json'),terminal:pin('terminal.json')},
  dispatch:pin('dispatch.json'), installed:pin('installed.json'), log:pin('logcat-final.txt'), commands:pin('commands.json'), cases,
};
fs.writeFileSync(path.join(ROOT,out),`${JSON.stringify(receipt,null,2)}\n`,{flag:'wx'});
console.log(JSON.stringify({receipt:ref(out),visual:receipt.visual,cases:cases.length,reviewed:reviewed.size}));
