import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/closure-20261118-r55`;
const build = `${run}-build-c1`;
const raw = file => fs.readFileSync(path.join(ROOT, run, file), 'utf8');
const pin = file => ref(`${run}/${file}`);
const rd = file => read(`${run}/${file}.json`);
const terminal = rd('terminal');
const cleanup = terminal.cleanup;
assert.equal(terminal.run_error, null);
assert.equal(terminal.cases_complete, 2);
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
for (const item of [apk.target, apk.apk, apk.fixture, apk.gate, apk.source_copy]) {
  assert.deepEqual(ref(item.path), item);
}
const dispatch = rd('dispatch');
assert.deepEqual(dispatch.apk, apk.apk);
assert.deepEqual(dispatch.fixture, apk.fixture);
assert.equal(dispatch.runner_sha, ref('scripts/qa/day122-closure/Invoke-VetDetailR55.ps1').sha256);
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
assert.equal(commands.filter(x => x.argv?.[3] === 'input' &&
  !(x.argv[4] === 'touchscreen' && x.argv[5] === 'swipe')).length, 0);
const reviewed = process.argv.slice(2);
assert.equal(reviewed.length, 2, 'Provide both live PNG SHA-256 values after visual review');
const results = [
  ['360x800',1080,2400], ['390x844',1170,2532],
].map(([viewport,w,h], idx) => {
  const id = `ANDROID-P1-10-${viewport}`;
  const row = rd(id);
  assert.equal(row.id, id);
  assert.equal(row.dp.join('x'), viewport);
  assert.deepEqual(row.physical, [w,h]);
  assert.equal(row.apk_sha256, apk.apk.sha256);
  assert.equal(row.status, 'MIDDLE_CAPTURED_REVIEW_REQUIRED');
  assert.equal(row.first_failure, undefined);
  assert.match(row.middle, new RegExp(`^${id}-stage-[0-4]$`));
  const oracle = rd(`${row.middle}-oracle`);
  assert.equal(oracle.accepted, true);
  const activeLabels = ['Tiêm phòng','Cấp cứu 24/7','Khám tổng quát','Viết đánh giá'];
  assert.deepEqual(Object.keys(oracle.controls).sort(), [...activeLabels].sort());
  for (const label of activeLabels) {
    const [x1,y1,x2,y2] = oracle.controls[label];
    assert.ok(x1 > 0 && x1 < x2 && x2 < w &&
      y1 > oracle.status_bottom && y1 < y2 && y2 < oracle.footer_top && oracle.footer_top < h);
  }
  const png = fs.readFileSync(path.join(ROOT, run, `${row.middle}.png`));
  assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], [w,h]);
  assert.equal(reviewed[idx], pin(`${row.middle}.png`).sha256, 'Reviewed image is not the captured image');
  const previous = queue.capture_required.find(x => x.id === id);
  assert.equal(previous?.static_visual, 'CAPTURE_REQUIRED');
  for (const item of previous.evidence) assert.deepEqual(ref(item.path), item);
  const begin = log.findIndex(l => l.endsWith(`BEGIN:${id}`) && l.includes('D122_R55'));
  const end = log.findIndex(l => l.endsWith(`END:${id}`) && l.includes('D122_R55'));
  assert.ok(begin >= 0 && end > begin, `Lost interval markers for ${id}`);
  const interval = log.slice(begin,end+1);
  const clock = name => Number(raw(`${id}-clock-${name}.txt`).trim());
  const timestamp = l => Number(l.trim().split(/\s+/u)[0]);
  assert.ok(timestamp(interval[0]) >= clock('start') - 0.001);
  assert.ok(timestamp(interval.at(-1)) <= clock('end') + 0.001);
  const signals = interval.filter(line =>
    /FATAL EXCEPTION|am_anr|ANR in com\.pawmate|am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(line));
  assert.equal(signals.length, 0, `Crash/fatal/anr markers in ${id}`);
  return {
    id, static_visual:'PASS', changed_from:previous.static_visual,
    review:'Visible Dịch vụ cung cấp title, three complete service chips and full Viết đánh giá CTA above the footer at one native scroll checkpoint.',
    acceptance:'NOT_ESTABLISHED', talkback_proof:false,
    diagnostics:{scope:'R55_MIDDLE_CAPTURE_ONLY', app_pid:row.app_pid, begin,end, signals:signals.length},
    evidence:['.png','.xml','-oracle.json'].map(s => pin(row.middle+s))
      .concat([pin(`${id}.json`),pin(`${id}-display.txt`)]),
    historical_endpoint_evidence:previous.evidence,
  };
});
const result = {
  status:'PARTIAL_NOT_DAY122_ACCEPTANCE', recorded_at:new Date().toISOString(),
  decision:gate.decision, day123:gate.day123, total_visual:113,
  visual:{PASS:80,FAIL:7,CAPTURE_REQUIRED:26}, results,
  reviewed_artifact_hashes:reviewed, build:ref(`${build}/apk.json`), source_count:source.length, gate:apk.gate,
  prior_queue:ref(`${day}/reconciliation-20261110-visual/next-queue.json`),
  cleanup:'PASS_R55_ONLY',
  evidence:['dispatch.json','installed.json','commands.json','terminal.json','restore-readback.json','logcat-final.txt'].map(pin),
};
fs.writeFileSync(path.join(ROOT, day, 'vet-detail-r55-20261118.json'),
  `${JSON.stringify(result,null,2)}\n`, {flag:'wx'});
console.log('R55: 2 visual gaps closed, 26 capture required remain; cleanup and scoped diagnostics verified.');
