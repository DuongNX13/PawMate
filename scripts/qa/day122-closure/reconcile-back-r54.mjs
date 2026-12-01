import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/closure-20261118-r54`;
const gate = 'docs/management/gates/D122-EXIT-20261020.json';
const runner = 'scripts/qa/day122-closure/Invoke-BackR54.ps1';
const rd = name => read(`${run}/${name}.json`);
const pin = name => ref(`${run}/${name}`);
const bytes = name => fs.readFileSync(path.join(ROOT, run, name));
const raw = name => bytes(name).toString('utf8');
const terminal = rd('terminal');
const dispatch = rd('dispatch');
assert.equal(terminal.cases_complete, 2);
assert.equal(terminal.run_error, null);
assert.equal(terminal.cleanup.original_gate_unchanged, true);
assert.equal(terminal.cleanup.original_avd_unchanged, true);
for (const key of ['stop_error','log_error','restore_error']) assert.equal(terminal.cleanup[key], undefined);
assert.equal(terminal.cleanup.settings_restored, true);
assert.equal(terminal.cleanup.owned_stop.decision, 'PASS');
assert.equal(terminal.cleanup.owned_stop.serial_absent, true);
assert.equal(terminal.cleanup.owned_stop.ports_absent, true);
const restore = rd('restore-readback');
assert.equal(restore.restored, true);
assert.equal(restore.consecutive_matches, 2);
const baseline = rd('device-baseline');
assert.equal(restore.samples.length >= 2, true);
assert.equal(restore.samples.at(-2).elapsed_ms < restore.samples.at(-1).elapsed_ms, true);
for (const sample of restore.samples.slice(-2)) {
  assert.ok(sample.elapsed_ms < 12000, 'late restore readback');
  assert.deepEqual(sample.state, baseline);
  assert.deepEqual(sample.differences, []);
}

const original = read(`${day}/closure-20261118-r49/apk.json`);
for (const originalRef of [original.apk, original.target, original.gate]) {
  assert.deepEqual(ref(originalRef.path), originalRef);
}
assert.equal(original.gate.path, gate);
assert.equal(read(gate).decision, 'BLOCKED');
assert.equal(read(gate).day123, 'NOT_STARTED');
assert.equal(rd('offline').accepted, true);
assert.deepEqual(dispatch.apk, original.apk);
assert.equal(ref(runner).sha256, dispatch.runner_sha);
assert.equal(rd('installed').hash, original.apk.sha256);
assert.match(rd('installed').device_digest, new RegExp(`^${original.apk.sha256}\\s+.*base\\.apk$`));
const prior = ref(`${day}/back-triage-r53-20261118.json`);
assert.equal(prior.sha256, 'a1eeaa3ca70c52089f03bc671774aedd91639e19530e6018085855aff2e8f527');
const sources = read(`${day}/closure-20261020-r4/baseline.json`).source;
assert.equal(sources.length, 852);
for (const r of sources) assert.deepEqual(ref(r.path), r);

const commands = rd('commands');
const matching = cmd => commands.filter(row => row.exit_code === 0 &&
  row.argv?.join(' ') === `-s emulator-5556 shell input ${cmd}`);
const nativeTaps = matching('touchscreen tap 120 108');
const systemBacks = matching('keyevent KEYCODE_BACK');
assert.equal(nativeTaps.length, 2);
assert.equal(systemBacks.length, 2);
assert.equal(matching('touchscreen tap 120 120').length, 0, 'unexpected Register Back replay');

const heading = /package="com\.pawmate\.pawmate_mobile" content-desc="Viết đánh giá"[^>]* clickable="false"/u;
const reviewCta = /package="com\.pawmate\.pawmate_mobile" content-desc="Viết đánh giá"[^>]* clickable="true" enabled="true"/u;
const atOrigin = /package="com\.pawmate\.pawmate_mobile" content-desc="Quay lại"[^>]* clickable="true" enabled="true"[^>]* bounds="\[48,36\]\[192,180\]"/u;
const results = [];
for (const [index, [viewport, w, h, barBottom]] of [
  ['360x800',1080,2400,136], ['430x932',1290,2796,158],
].entries()) {
  const id = `ANDROID-P1-11-${viewport}`;
  const r = rd(id);
  assert.equal(r.id, id);
  assert.deepEqual(r.physical, [w,h]);
  assert.equal(r.dp.join('x'), viewport);
  assert.equal(r.first_failure, undefined);
  assert.equal(r.apk_sha256, original.apk.sha256);
  assert.deepEqual(r.touch, {x:120,y:108,bounds:[48,36,192,180]});
  assert.equal(r.native_touch, 'DESTINATION_NOT_CONFIRMED');
  assert.equal(r.touch_review_retained, true);
  assert.equal(r.android_back, 'DESTINATION_CONFIRMED');
  assert.equal(r.system_review_retained, false);
  assert.ok(Date.parse(nativeTaps[index].finish) <= Date.parse(systemBacks[index].start));
  if (index > 0) assert.ok(Date.parse(systemBacks[index-1].finish) <= Date.parse(nativeTaps[index].start));
  assert.match(raw(`${id}-display.txt`), new RegExp(`type=statusBars frame=\\[0,0\\]\\[${w},${barBottom}\\] visible=true`));
  assert.ok(r.touch.y < barBottom);
  for (const stage of ['before','after-touch','before-system']) {
    const xml = raw(`${id}-${stage}.xml`);
    assert.match(xml, heading);
    assert.match(xml, atOrigin);
    assert.doesNotMatch(xml, reviewCta);
  }
  const back = raw(`${id}-after-system.xml`);
  assert.doesNotMatch(back, heading);
  assert.match(back, reviewCta);
  assert.match(back, /content-desc="Gọi ngay"[^>]* clickable="true"/u);
  for (const stage of ['before','after-touch','before-system','after-system']) {
    const png = bytes(`${id}-${stage}.png`);
    assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [w,h]);
  }
  results.push({id, verdict:'PRODUCT_DEFECT_NATIVE_CENTER_TOUCH', owner:'PawMate Mobile',
    touch:r.touch, status_bar_bottom_px:barBottom, android_back:'VET_DETAIL_CONFIRMED',
    evidence:['.json','-display.txt','-window.txt','-vet-0.xml','-before.xml','-before.png','-after-touch.xml',
      '-after-touch.png','-before-system.xml','-before-system.png','-after-system.xml','-after-system.png'].map(s => pin(id+s))});
}
const logSignals = raw('logcat-final.txt').split(/\r?\n/).filter(line =>
  /FATAL EXCEPTION|ANR in com\.pawmate|E\/flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(line)).length;
const result = {
  status:'PARTIAL_NOT_DAY122_ACCEPTANCE', defect:'D122-VIS-001', recorded_at:new Date().toISOString(),
  gate:original.gate, apk:original.apk, prior_register_receipt:prior, source_count_rechecked:sources.length,
  results, cleanup:{owned_resources:'RETIRED', settings_restore:'TWO_EXACT_READBACKS', restores:pin('restore-readback.json')},
  provenance:['dispatch.json','terminal.json','commands.json','offline.json','installed.json','device-baseline.json',
    'logcat-final.txt'].map(pin), diagnostics:{bounded_log_signals:logSignals, campaign_coverage:'NOT_PROVEN'},
};
fs.writeFileSync(path.join(ROOT, day, 'back-triage-r54-20261118.json'), `${JSON.stringify(result,null,2)}\n`, {flag:'wx'});
console.log(`R54: two native Write Review Back failures; two system Back destinations confirmed; cleanup PASS; ${logSignals} scoped log signals.`);
