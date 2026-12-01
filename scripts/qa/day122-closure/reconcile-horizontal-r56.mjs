import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/closure-20261118-r56`;
const build = `${run}-build`;
const apk = read(`${build}/apk.json`);
for (const item of [apk.target, apk.apk, apk.fixture, apk.gate, apk.source_copy]) {
  assert.deepEqual(ref(item.path), item);
}
function verifyRun(dir, runnerPath, count) {
  const raw = file => fs.readFileSync(path.join(ROOT, dir, file), 'utf8');
  const pin = file => ref(`${dir}/${file}`);
  const rd = file => read(`${dir}/${file}.json`);
  const terminal = rd('terminal');
  const cleanup = terminal.cleanup;
  assert.equal(terminal.run_error, null);
  assert.equal(terminal.cases_complete, count);
  for (const key of ['log_error','stop_error','restore_error']) assert.equal(cleanup[key], undefined);
  assert.equal(cleanup.settings_restored, true);
  assert.equal(cleanup.owned_stop.decision, 'PASS');
  assert.equal(cleanup.owned_stop.serial_absent, true);
  assert.equal(cleanup.owned_stop.ports_absent, true);
  assert.equal(cleanup.original_avd_unchanged, true);
  assert.equal(cleanup.original_gate_unchanged, true);
  const baseline = rd('device-baseline');
  const restore = rd('restore-readback');
  assert.equal(restore.restored, true);
  assert.equal(restore.consecutive_matches, 2);
  const tail = restore.samples.slice(-2);
  assert.equal(tail.length, 2);
  assert.ok(tail[0].elapsed_ms < tail[1].elapsed_ms && tail[1].elapsed_ms < 12000);
  for (const sample of tail) {
    assert.deepEqual(sample.differences, []);
    assert.deepEqual(sample.state, baseline);
  }
  const dispatch = rd('dispatch');
  assert.deepEqual(dispatch.apk, apk.apk);
  assert.deepEqual(dispatch.fixture, apk.fixture);
  assert.equal(dispatch.runner_sha, ref(runnerPath).sha256);
  assert.equal(rd('offline').accepted, true);
  assert.equal(rd('installed').hash, apk.apk.sha256);
  assert.match(rd('installed').device_digest, new RegExp(`^${apk.apk.sha256}\\s+.*base\\.apk$`));
  return {raw,pin,rd,log:raw('logcat-final.txt').split(/\r?\n/u),commands:rd('commands'),
    evidence:['dispatch.json','installed.json','commands.json','terminal.json','restore-readback.json','logcat-final.txt'].map(pin)};
}
const original = verifyRun(run,day+'/horizontal-r56-runner-original-20261118.ps1',2);
const correctionDir = run+'-c1';
const correctedTerminal = read(correctionDir+'/terminal.json');
const correction = correctedTerminal.cases_complete === 1
  ? verifyRun(correctionDir,'scripts/qa/day122-closure/Invoke-HorizontalR56.ps1',1) : null;
const source = read(`${day}/closure-20261020-r4/baseline.json`).source;
assert.equal(source.length, 852);
for (const item of source) assert.deepEqual(ref(item.path), item);
const gate = read(apk.gate.path);
assert.equal(gate.decision, 'BLOCKED');
assert.equal(gate.day123, 'NOT_STARTED');

const queue = read(`${day}/reconciliation-20261110-visual/next-queue.json`);
assert.equal(queue.failed.length, 7);
assert.equal(queue.capture_required.length, 28);
const prior = read(day + '/vet-detail-r55-20261118.json');
assert.deepEqual(prior.visual, {PASS:80,FAIL:7,CAPTURE_REQUIRED:26});
assert.equal(ref(day + '/vet-detail-r55-20261118.json').sha256,
  'c72ed86cedcd4e0fb7d7b555500a93bdf7aa55c875c50a87542d0a3113b53489');
const ids = ['ANDROID-P1-14-360x800','ANDROID-P1-15-360x800','ANDROID-P1-15-390x844'];
const reviewed = process.argv.slice(2);
assert.equal(reviewed.length, correction ? 3 : 2,
  'Supply id=SHA256 for each visually reviewed after PNG');
const inputs = new Map(reviewed.map(x => x.split('=')));
assert.equal(inputs.size, reviewed.length);
const results = [];
const calendar = ids[0];
const originalCalendar = original.rd(calendar);
assert.equal(originalCalendar.first_failure, "Expected one PawMate node for 'Tất cả lịch nhắc'; found 0");
const failures = [{id:calendar,verdict:'TEST_DEFECT',receipt:original.pin(calendar+'.json'),
  xml:original.pin(calendar+'-before.xml'),actual:'Native title Lịch hôm nay; no gesture dispatched'}];
if (!correction) failures.push({id:calendar, verdict:'NOT_ACCEPTED',
  receipt:pinFailedCorrection()});
function pinFailedCorrection() {
  return ref(correctionDir+'/'+(correctedTerminal.run_error ? 'terminal' : calendar)+'.json');
}
for (const id of ids) {
  const dir = correction && id===calendar ? correctionDir : run;
  const {rd,raw,pin,log,commands} = dir===run ? original : correction;
  const row = rd(id);
  assert.equal(row.id, id);
  assert.equal(row.apk_sha256, apk.apk.sha256);
  if (row.status !== 'STRIP_CAPTURED_REVIEW_REQUIRED' || row.first_failure) {
    assert.ok(!inputs.has(id));
    continue;
  }
  const [,w,h] = id.match(/-(\d+)x(\d+)$/u);
  assert.deepEqual(row.dp,[Number(w),Number(h)]);
  assert.deepEqual(row.physical,[Number(w)*3,Number(h)*3]);
  assert.equal(inputs.get(id), pin(id+'-after.png').sha256);
  for (const state of ['before','after']) {
    const name = id+'-'+state;
    const png = fs.readFileSync(path.join(ROOT, dir, name+'.png'));
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],row.physical);
    assert.match(raw(name+'.xml'), /<hierarchy.+package="com\.pawmate\.pawmate_mobile"/u);
  }
  const before = rd(id+'-before-oracle');
  const after = rd(id+'-after-oracle');
  assert.equal(after.full_native_bounds, true);
  assert.deepEqual(before.fixed, after.fixed);
  assert.equal(before.motion[1], after.motion[1]);
  assert.ok(before.motion[0] > after.motion[0]);
  for (const [x1,y1,x2,y2] of after.target) {
    assert.ok(x1>0 && x1<x2 && x2<row.physical[0] && y1>0 && y1<y2 && y2<row.physical[1]);
  }
  const swipe = rd(id+'-swipe');
  assert.ok(swipe.start[0] > swipe.end[0] && swipe.start[1] === swipe.end[1]);
  const begin = log.findIndex(l => l.endsWith('BEGIN:'+id) && l.includes('D122_R56'));
  const end = log.findIndex(l => l.endsWith('END:'+id) && l.includes('D122_R56'));
  assert.ok(begin>=0 && end>begin, 'Missing diagnostic interval '+id);
  const ts = l => Number(l.trim().split(/\s+/u)[0]);
  assert.ok(ts(log[begin]) >= Number(raw(id+'-clock-start.txt')) - 0.001);
  assert.ok(ts(log[end]) <= Number(raw(id+'-clock-end.txt')) + 0.001);
  const signals = log.slice(begin,end+1).filter(line =>
    /FATAL EXCEPTION|am_anr|ANR in com\.pawmate|am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(line));
  assert.equal(signals.length,0, 'Crash/fatal/ANR signals in '+id);
  const startHost = commands.findIndex(x => x.argv?.includes('BEGIN:'+id));
  const endHost = commands.findIndex(x => x.argv?.includes('END:'+id));
  assert.ok(startHost>=0 && endHost>startHost);
  const gestures = commands.slice(startHost,endHost).filter(x => x.argv?.[3]==='input');
  assert.deepEqual(gestures.map(x => x.argv.slice(4,6)), [['touchscreen','tap'],['touchscreen','swipe']]);
  assert.ok(gestures.every(x => x.exit_code===0));
  assert.deepEqual(gestures[1].argv.slice(6).map(Number), [...swipe.start,...swipe.end,swipe.duration_ms]);
  const previous = queue.capture_required.find(x => x.id===id);
  assert.equal(previous?.static_visual,'CAPTURE_REQUIRED');
  for (const refPin of previous.evidence) assert.deepEqual(ref(refPin.path),refPin);
  results.push({id, static_visual:'PASS', changed_from:'CAPTURE_REQUIRED',
    review:id.includes('-P1-14-') ? 'Full CN 29 visible at end of week strip, above reminder list' :
      'Full Cứu hộ label and control bounds on notification filter strip; no selection change',
    acceptance:'NOT_ESTABLISHED', talkback_proof:false,
    diagnostics:{scope:'R56_HORIZONTAL_CAPTURE_ONLY',app_pid:row.app_pid,begin,end,signals:signals.length},
    evidence:['.json','-display.txt','-swipe.json','-before.xml','-after.xml','-before.png','-after.png',
      '-before-oracle.json','-after-oracle.json'].map(ext => pin(id+ext)),
    historical_endpoint_evidence:previous.evidence});
}
assert.equal(results.length, reviewed.length);
const result = {status:'PARTIAL_NOT_DAY122_ACCEPTANCE',recorded_at:new Date().toISOString(),
  decision:gate.decision,day123:gate.day123,total_visual:113,
  visual:{PASS:80+results.length,FAIL:7,CAPTURE_REQUIRED:26-results.length},
  results,failures,build:ref(build+'/apk.json'),source_count:source.length,gate:apk.gate,
  prior_receipt:ref(day+'/vet-detail-r55-20261118.json'),
  prior_queue:ref(day+'/reconciliation-20261110-visual/next-queue.json'),cleanup:correction ? 'PASS_R56_AND_C1' : 'PASS_R56_ONLY',
  evidence:[...original.evidence,...(correction?.evidence ?? [])]};
fs.writeFileSync(path.join(ROOT,day,'horizontal-r56-20261118.json'),
  JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result.visual));
