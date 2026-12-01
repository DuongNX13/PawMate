import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/closure-20261118-r57`;
const build = `${run}-build-c1`;
const apk = read(`${build}/apk.json`);
for (const item of [apk.target, apk.apk, ...apk.fixture, apk.gate, apk.source_copy]) {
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
const original = verifyRun(run,day+'/rescue-chat-r57-runner-original-20261118.ps1',2);
const correctedRun = run+'-c1';
const correctedTerminal = read(correctedRun+'/terminal.json');
const corrected = verifyRun(correctedRun,'scripts/qa/day122-closure/Invoke-RescueChatR57.ps1',
  correctedTerminal.cases_complete);
const source = read(`${day}/closure-20261020-r4/baseline.json`).source;
assert.equal(source.length, 852);
for (const item of source) assert.deepEqual(ref(item.path), item);
const gate = read(apk.gate.path);
assert.equal(gate.decision, 'BLOCKED');
assert.equal(gate.day123, 'NOT_STARTED');

const queue = read(`${day}/reconciliation-20261110-visual/next-queue.json`);
assert.equal(queue.failed.length, 7);
assert.equal(queue.capture_required.length, 28);
const predecessor = day+'/horizontal-r56-20261118.json';
const prior = read(predecessor);
assert.deepEqual(prior.visual, {PASS:83,FAIL:7,CAPTURE_REQUIRED:23});
assert.equal(ref(predecessor).sha256,'4c87e414b13fc733246a162183a1935b59684c0e66aeff69a2a18ea84cc18395');
const ids = ['ANDROID-P2-05-360x800','ANDROID-P2-12-360x800',
  'ANDROID-P2-05-390x844','ANDROID-P2-12-390x844','ANDROID-P2-05-430x932'];
const reviewed = process.argv.slice(2);
assert.ok(reviewed.length > 0 && reviewed.length <= 2 + correctedTerminal.cases_complete,
  'Supply screenshot hashes only for successfully captured and actually reviewed rows');
const inputs = new Map(reviewed.map(x => x.split('=')));
assert.equal(inputs.size, reviewed.length);
const results = [];
const unresolved = [];
const firstDeviceFailures = [];
for (const id of ids) {
  const map = id.includes('-P2-05-');
  const dir = map ? correctedRun : run;
  const {rd,raw,pin,log,commands} = map ? corrected : original;
  if (map) {
    const first = original.rd(id);
    assert.equal(first.first_failure, "Expected one PawMate node for 'Chưa thấy'; found 3");
    firstDeviceFailures.push({id, verdict:'TEST_DEFECT', receipt:original.pin(id+'.json'),
      xml:original.pin(id+'-before.xml')});
  }
  const row = rd(id);
  assert.equal(row.id, id);
  assert.equal(row.apk_sha256, apk.apk.sha256);
  if (!inputs.has(id)) {
    unresolved.push({id, status: row.status, first_failure: row.first_failure ?? null, receipt: pin(id+'.json')});
    continue;
  }
  assert.equal(row.status,'STRIP_CAPTURED_REVIEW_REQUIRED');
  assert.equal(row.first_failure,undefined);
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
  const a = before.controls[row.motion_anchor];
  const b = after.controls[row.motion_anchor];
  assert.equal(a[1], b[1]);
  assert.ok(a[0] > b[0]);
  const labels = id.includes('-P2-05-') ? ['24 giờ','7 ngày'] : ['Thủ tục nhận nuôi'];
  for (const label of labels) {
    const [x1,y1,x2,y2] = after.controls[label];
    assert.ok(y2-y1>=144);
    assert.ok(x1>0 && x1<x2 && x2<row.physical[0] && y1>0 && y1<y2 && y2<row.physical[1]);
  }
  const swipe = rd(id+'-swipe');
  assert.ok(swipe.start[0] > swipe.end[0] && swipe.start[1] === swipe.end[1]);
  const begin = log.findIndex(l => l.endsWith('BEGIN:'+id) && l.includes('D122_R57'));
  const end = log.findIndex(l => l.endsWith('END:'+id) && l.includes('D122_R57'));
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
    review:id.includes('-P2-05-') ? 'Full 24 giờ and 7 ngày with unchanged filter state' :
      'Full Thủ tục nhận nuôi quick-reply control; not invoked, composer unchanged',
    acceptance:'NOT_ESTABLISHED', talkback_proof:false,
    diagnostics:{scope:'R57_HORIZONTAL_CAPTURE_ONLY',app_pid:row.app_pid,begin,end,signals:signals.length},
    evidence:['.json','-display.txt','-swipe.json','-before.xml','-after.xml','-before.png','-after.png',
      '-before-oracle.json','-after-oracle.json'].map(ext => pin(id+ext)),
    historical_endpoint_evidence:previous.evidence});
}
assert.equal(results.length, reviewed.length);
const result = {status:'PARTIAL_NOT_DAY122_ACCEPTANCE',recorded_at:new Date().toISOString(),
  decision:gate.decision,day123:gate.day123,total_visual:113,
  visual:{PASS:83+results.length,FAIL:7,CAPTURE_REQUIRED:23-results.length},
  results,unresolved,firstDeviceFailures,build:ref(build+'/apk.json'),source_count:source.length,gate:apk.gate,
  prior_receipt:ref(predecessor),
  prior_queue:ref(day+'/reconciliation-20261110-visual/next-queue.json'),
  first_build_failure:ref(run+'-build/analyze.stdout.log'),
  cleanup:'PASS_R57_AND_MAP_CORRECTION_ONLY',evidence:[...original.evidence,...corrected.evidence]};
fs.writeFileSync(path.join(ROOT,day,'rescue-chat-r57-20261118.json'),
  JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result.visual));
