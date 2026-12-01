import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const original = `${day}/closure-20261118-r58`;
const run = `${original}-c1`;
const build = `${original}-build-c1`;
const raw = file => fs.readFileSync(path.join(ROOT, run, file), 'utf8');
const pin = file => ref(`${run}/${file}`);
const rd = file => read(`${run}/${file}.json`);
const terminal = rd('terminal');
const cleanup = terminal.cleanup;
assert.equal(terminal.run_error, null);
assert.ok(Number.isInteger(terminal.cases_complete) && terminal.cases_complete <= 4);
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
const apk = read(`${build}/apk.json`);
for (const item of [apk.target, apk.apk, ...apk.fixture, apk.gate, apk.source_copy]) {
  assert.deepEqual(ref(item.path), item);
}
const dispatch = rd('dispatch');
assert.deepEqual(dispatch.apk, apk.apk);
assert.deepEqual(dispatch.fixture, apk.fixture);
assert.equal(dispatch.runner_sha, ref('scripts/qa/day122-closure/Invoke-RescueDetailR58Correction.ps1').sha256);
assert.equal(rd('offline').accepted, true);
assert.equal(rd('installed').hash, apk.apk.sha256);
assert.match(rd('installed').device_digest, new RegExp(`^${apk.apk.sha256}\\s+.*base\\.apk$`));
const source = read(`${day}/closure-20261020-r4/baseline.json`).source;
assert.equal(source.length, 852);
for (const item of source) assert.deepEqual(ref(item.path), item);
const gate = read(apk.gate.path);
assert.equal(gate.decision, 'BLOCKED');
assert.equal(gate.day123, 'NOT_STARTED');

const queue = read(`${day}/reconciliation-20261110-visual/next-queue.json`);
assert.equal(queue.failed.length, 7);
assert.equal(queue.capture_required.length, 28);
const log = raw('logcat-final.txt').split(/\r?\n/u);
const commands = rd('commands');
const predecessor = day+'/rescue-chat-r57-20261118.json';
const prior = read(predecessor);
assert.deepEqual(prior.visual,{PASS:88,FAIL:7,CAPTURE_REQUIRED:18});
assert.equal(ref(predecessor).sha256,'596c546d256be90c5c390de54982617ccecdbdadfb7bee3985c9c450a84ae7ed');
const priorIds = new Set(['vet-detail-r55','horizontal-r56','rescue-chat-r57']
  .flatMap(name => read(`${day}/${name}-20261118.json`).results.map(x => x.id)));
assert.equal(priorIds.size, 10);
const firstTerminal = read(original+'/terminal.json');
const firstDispatch = read(original+'/dispatch.json');
assert.equal(firstTerminal.cases_complete,3);
assert.equal(firstTerminal.run_error,null);
assert.equal(firstTerminal.cleanup.settings_restored,true);
assert.equal(firstTerminal.cleanup.owned_stop.decision,'PASS');
assert.equal(firstTerminal.cleanup.owned_stop.serial_absent,true);
assert.equal(firstTerminal.cleanup.owned_stop.ports_absent,true);
assert.equal(firstTerminal.cleanup.original_avd_unchanged,true);
assert.equal(firstTerminal.cleanup.original_gate_unchanged,true);
assert.equal(firstDispatch.runner_sha,ref('scripts/qa/day122-closure/Invoke-RescueDetailR58.ps1').sha256);
assert.deepEqual(firstDispatch.apk,apk.apk);
assert.equal(read(original+'/installed.json').hash,apk.apk.sha256);
assert.equal(read(original+'/SUPPLEMENTAL-P2-04-HINT-360x800.json').first_failure,
  'Behavior tile overlaps its neighboring cards');
const reviewed = process.argv.slice(2);
assert.ok(reviewed.length > 0 && reviewed.length <= terminal.cases_complete,
  'Provide only reviewed live PNG hashes, case_id=sha256');
const pins = new Map(reviewed.map(x => x.split('=')));
assert.equal(pins.size,reviewed.length);
const rows = [
  ['ANDROID-P2-04-360x800',1080,2400,false], ['ANDROID-P2-04-390x844',1170,2532,false],
  ['ANDROID-P2-04-430x932',1290,2796,false], ['SUPPLEMENTAL-P2-04-HINT-360x800',1080,2400,true],
];
const unresolved = [];
const reviewedRows = [];
for (const [id,w,h,withHint] of rows) {
  const [,viewport] = id.match(/-(\d+x\d+)$/u);
  const row = rd(id);
  assert.equal(row.id, id);
  assert.equal(row.dp.join('x'), viewport);
  assert.deepEqual(row.physical, [w,h]);
  assert.equal(row.apk_sha256, apk.apk.sha256);
  assert.equal(row.with_hint,withHint);
  if(!pins.has(id)){
    unresolved.push({id,status:row.status,first_failure:row.first_failure??null,evidence:pin(id+'.json')});
    continue;
  }
  assert.equal(row.status, 'MIDDLE_CAPTURED_REVIEW_REQUIRED');
  assert.equal(row.first_failure, undefined);
  assert.match(row.middle, new RegExp(`^${id}-stage-[0-4]$`));
  const oracle = rd(`${row.middle}-oracle`);
  assert.equal(oracle.accepted, true);
  assert.equal(oracle.with_hint,withHint);
  const activeLabels = ['feature','featureValue','location','area','privacy','action'];
  if(withHint) activeLabels.push('hintTitle','hint');
  assert.deepEqual(Object.keys(oracle.controls).sort(), activeLabels.sort());
  assert.ok(oracle.body_top >= oracle.status_bottom && oracle.body_bottom > oracle.body_top &&
    oracle.footer[1] > oracle.body_bottom &&
    oracle.footer[3] < h && oracle.footer[3] - oracle.footer[1] >=144);
  for (const label of activeLabels) {
    const [x1,y1,x2,y2] = oracle.controls[label];
    assert.ok(x1 > 0 && x1 < x2 && x2 < w &&
      y1 > oracle.body_top && y1 < y2 && y2 < oracle.body_bottom);
  }
  const xml = raw(`${row.middle}.xml`);
  assert.match(xml, /<hierarchy.+package="com\.pawmate\.pawmate_mobile"/u);
  assert.equal(xml.includes('Tính cách và lưu ý'),withHint);
  const png = fs.readFileSync(path.join(ROOT, run, `${row.middle}.png`));
  assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], [w,h]);
  assert.equal(pins.get(id), pin(`${row.middle}.png`).sha256, 'Reviewed image is not the captured image');
  const previous = queue.capture_required.find(x => x.id === id);
  if(withHint) assert.equal(previous,undefined);
  else {
    assert.equal(previous?.static_visual,'CAPTURE_REQUIRED');
    assert.ok(!priorIds.has(id),'Do not recount prior capture');
    for (const item of previous.evidence) assert.deepEqual(ref(item.path), item);
  }
  const begin = log.findIndex(l => l.endsWith(`BEGIN:${id}`) && l.includes('D122_R58'));
  const end = log.findIndex(l => l.endsWith(`END:${id}`) && l.includes('D122_R58'));
  assert.ok(begin >= 0 && end > begin, `Lost interval markers for ${id}`);
  const interval = log.slice(begin,end+1);
  const clock = name => Number(raw(`${id}-clock-${name}.txt`).trim());
  const timestamp = l => Number(l.trim().split(/\s+/u)[0]);
  assert.ok(timestamp(interval[0]) >= clock('start') - 0.001);
  assert.ok(timestamp(interval.at(-1)) <= clock('end') + 0.001);
  const signals = interval.filter(line =>
    /FATAL EXCEPTION|am_anr|ANR in com\.pawmate|am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(line));
  assert.equal(signals.length, 0, `Crash/fatal/anr markers in ${id}`);
  const hostBegin = commands.findIndex(x=>x.argv?.includes('BEGIN:'+id));
  const hostEnd = commands.findIndex(x=>x.argv?.includes('END:'+id));
  assert.ok(hostBegin>=0 && hostEnd>hostBegin);
  const gestures = commands.slice(hostBegin,hostEnd).filter(x=>x.argv?.[3]==='input');
  const swipes = Number(row.middle.at(-1));
  assert.deepEqual(gestures.map(x=>x.argv.slice(4,6)),
    [['touchscreen','tap'],...Array.from({length:swipes},()=>['touchscreen','swipe'])]);
  assert.ok(gestures.every(x=>x.exit_code===0));
  for(const swipe of gestures.slice(1)){
    const [x1,y1,x2,y2]=swipe.argv.slice(6,10).map(Number);
    assert.ok(x1===x2 && y1>y2 && y1<h && y2>0);
  }
  reviewedRows.push({
    id, static_visual:withHint?'SUPPLEMENTAL_VISUAL_PASS':'PASS', changed_from:previous?.static_visual??null,
    review:withHint?'Full synthetic behavior hint alongside identifying features and location card.':
      'Full identifying feature and location card above fixed Comment; behavior hint null in canonical fixture.',
    nonblocking_observation:viewport==='430x932'?'The unit m. wraps by itself after 500; all text remains readable and uncut.':null,
    acceptance:'NOT_ESTABLISHED', talkback_proof:false,
    diagnostics:{scope:'R58_RESCUE_DETAIL_MIDDLE_ONLY', app_pid:row.app_pid, begin,end, signals:signals.length},
    evidence:['.png','.xml','-oracle.json'].map(s => pin(row.middle+s))
      .concat([pin(`${id}.json`),pin(`${id}-display.txt`)]),
    historical_endpoint_evidence:previous?.evidence??[],
  });
}
assert.equal(reviewedRows.length,pins.size);
const results=reviewedRows.filter(row=>row.static_visual==='PASS');
const supplemental=reviewedRows.filter(row=>row.static_visual==='SUPPLEMENTAL_VISUAL_PASS');
const result = {
  status:'PARTIAL_NOT_DAY122_ACCEPTANCE', recorded_at:new Date().toISOString(),
  decision:gate.decision, day123:gate.day123, total_visual:113,
  visual:{PASS:88+results.length,FAIL:7,CAPTURE_REQUIRED:18-results.length}, results,supplemental,unresolved,
  prior_receipt:ref(predecessor),
  first_build_failure:ref(original+'-build/analyze.stdout.log'),
  first_device_run:{verdict:'TEST_DEFECT', evidence:['terminal.json','dispatch.json','commands.json','restore-readback.json',
    'ANDROID-P2-04-360x800-stage-1.png','ANDROID-P2-04-360x800-stage-1.xml',
    'ANDROID-P2-04-390x844-stage-1.xml','ANDROID-P2-04-430x932-stage-1.xml',
    'SUPPLEMENTAL-P2-04-HINT-360x800.json','SUPPLEMENTAL-P2-04-HINT-360x800-stage-1.xml']
    .map(file=>ref(`${original}/${file}`))},
  reviewed_artifact_hashes:reviewed, build:ref(`${build}/apk.json`), source_count:source.length, gate:apk.gate,
  prior_queue:ref(`${day}/reconciliation-20261110-visual/next-queue.json`),
  cleanup:'PASS_R58_AND_R58_C1_ONLY',
  evidence:['dispatch.json','installed.json','commands.json','terminal.json','restore-readback.json','logcat-final.txt'].map(pin),
};
fs.writeFileSync(path.join(ROOT, day, 'rescue-detail-r58-20261118.json'),
  `${JSON.stringify(result,null,2)}\n`, {flag:'wx'});
console.log(JSON.stringify({visual:result.visual,supplemental:supplemental.length,unresolved:unresolved.length}));
