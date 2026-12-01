import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { ROOT, read, ref } from '../day113/reconcile.mjs';
import { verifyPins } from './pet-edit-build.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/closure-20261119-rescue-selected-actions`;
const buildPath = `${day}/closure-20261118-rescue-selected-actions-build/apk.json`;
const id = 'ANDROID-STRESS-RescueSelected';
const raw = (file) => fs.readFileSync(path.join(ROOT, run, file), 'utf8');
const get = (name) => read(`${run}/${name}.json`);
const oracle = (stage) => get(`${id}-${stage}-oracle`);
const build = read(buildPath);
const fingerprint = verifyPins();
for (const entry of [build.apk, build.target, build.gate, build.stressContract,
  build.fixture_part, build.source_copy, ...build.fixture]) {
  assert.deepEqual(ref(entry.path), entry);
}
const gate = read(build.gate.path);
assert.deepEqual([gate.decision, gate.day123], ['BLOCKED', 'NOT_STARTED']);

const row = get(id);
const terminal = get('terminal');
const { cleanup } = terminal;
assert.equal(terminal.run_error, null);
assert.equal(terminal.cases_complete, 1);
assert.ok(cleanup.settings_restored && cleanup.original_avd_unchanged && cleanup.original_gate_unchanged);
assert.ok(!cleanup.log_error && !cleanup.restore_error && !cleanup.stop_error);
assert.deepEqual([cleanup.owned_stop.decision, cleanup.owned_stop.serial_absent,
  cleanup.owned_stop.ports_absent], ['PASS', true, true]);
const restore = get('restore-readback');
assert.ok(restore.restored && restore.consecutive_matches === 2);
for (const sample of restore.samples.slice(-2)) {
  assert.deepEqual(sample.state, get('device-baseline'));
  assert.deepEqual(sample.differences, []);
}
assert.equal(get('offline').accepted, true);
const dispatch = get('dispatch');
assert.deepEqual(dispatch.apk, build.apk);
assert.equal(dispatch.runner_sha, ref('scripts/qa/day122-closure/Invoke-RescueSelectedActions.ps1').sha256);
const installed = get('installed');
assert.deepEqual([installed.api, installed.serial, installed.hash], [35, 'emulator-5556', build.apk.sha256]);
assert.equal(installed.device_digest.split(/\s+/u)[0], build.apk.sha256);
const display = get('stress-display');
assert.match(display.size, /Override size: 960x1704/u);
assert.match(display.density, /Override density: 480/u);
assert.equal(display.font, '2.0');
assert.deepEqual([row.id, row.physical, row.dp, row.font, row.apk_sha256, row.status],
  [id, [960, 1704], [320, 568], '2.0', build.apk.sha256, 'NATIVE_STRESS_CAPTURED_REVIEW_REQUIRED']);
assert.ok(!row.first_failure && Number.isInteger(row.app_pid) && row.app_pid > 0);
assert.equal(new Set(row.stages).size, row.stages.length);

const journal = get('commands');
const begin = journal.findIndex((event) => event.argv?.includes(`BEGIN:${id}`));
const end = journal.findIndex((event) => event.argv?.includes(`END:${id}`));
assert.ok(begin >= 0 && end > begin);
const taps = journal.slice(begin, end).filter((event) => event.argv?.slice(2, 6).join(' ') === 'shell input touchscreen tap');
assert.deepEqual(row.actions.map(({ key }) => key), ['marker', 'close', 'marker', 'detail']);
assert.equal(taps.length, row.actions.length);
for (const [{ key, before, after, point, target, label }, entry] of row.actions.map((a, i) => [a, taps[i]])) {
  const state = oracle(before);
  const node = state.landmarks[key];
  assert.ok(node.full && node.enabled && entry.exit_code === 0);
  if (key !== 'marker') assert.ok(node.clickable && state.landmarks.selected_card);
  assert.deepEqual([target, label], [node.bounds, node.label]);
  assert.deepEqual(point, entry.argv.slice(6).map(Number));
  assert.ok(row.stages.indexOf(before) >= 0 && row.stages.indexOf(after) > row.stages.indexOf(before));
}
const [first, close, reselect, detail] = row.actions;
for (const a of [first, reselect]) {
  assert.equal(oracle(a.before).landmarks.marker.selected, false);
  assert.equal(oracle(a.after).landmarks.marker.selected, true);
}
const dismissed = oracle(close.after).landmarks;
assert.ok(!dismissed.close && !dismissed.detail && !dismissed.selected_card);
assert.equal(row.close.marker_deselected_at, reselect.before);
assert.equal(oracle(reselect.before).landmarks.marker.label, first.label);
const dest = oracle(detail.after);
assert.deepEqual(row.detail, dest);
assert.equal(dest.title, 'Chi tiết tin báo');
assert.equal(dest.name, 'Mochi — bạn nhỏ đáng yêu của gia đình Nguyễn, Chưa thấy, Q. Tân Bình');
assert.ok(raw(`${id}-${detail.after}.xml`).includes('D122: hồ sơ Mochi từ đúng mã ca'),
  'Missing content served only for the selected case ID');

const log = raw('logcat-final.txt').split(/\r?\n/u);
const match = (label) => log.findIndex((line) => line.includes('D122_RES_ACT') && line.endsWith(`${label}:${id}`));
const lo = match('BEGIN'), hi = match('END');
const epoch = (line) => Number(line.trim().split(/\s+/u)[0]);
const from = Number(raw(`${id}-clock-start.txt`)), to = Number(raw(`${id}-clock-end.txt`));
assert.ok(lo >= 0 && hi > lo && epoch(log[lo]) >= from - 0.001 && epoch(log[hi]) <= to + 0.001);
const signals = log.slice(lo, hi + 1).filter((line) =>
  /FATAL EXCEPTION|am_anr|ANR in |am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(line));
assert.equal(signals.length, 0);
const sampleStages = [close.before, close.after, reselect.before, detail.before, detail.after];
const reviewed = Object.fromEntries(process.argv.slice(2).map((token) => token.split('=')));
assert.equal(Object.keys(reviewed).length, new Set(sampleStages).size, 'Five reviewed PNG hashes are required');
const files = [];
for (const stage of new Set(sampleStages)) {
  const file = `${run}/${id}-${stage}`;
  const image = ref(`${file}.png`);
  const png = fs.readFileSync(path.join(ROOT, image.path));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [960, 1704]);
  assert.equal(reviewed[stage], image.sha256, `Review original PNG before sealing ${stage}`);
  files.push({ stage, image, xml: ref(`${file}.xml`), oracle: ref(`${file}-oracle.json`) });
}
const receipt = {
  id, decision: 'INTERACTION_VERIFIED', close: 'PASS', detail: 'PASS',
  inherited_visual: { disposition: 'FAIL', defect: 'D122-R61-COPY-01' },
  day122: gate.decision, day123: gate.day123, talkback: 'NOT_TESTED',
  source_fingerprint: fingerprint, build: ref(buildPath), scoped_diagnostics_signals: signals.length,
  app_pid: row.app_pid, interval: { from, to },
  raw: ['terminal.json', 'dispatch.json', 'installed.json', 'offline.json', 'restore-readback.json',
    'logcat-final.txt', 'commands.json', `${id}.json`].map((file) => ref(`${run}/${file}`)), files,
};
fs.writeFileSync(path.join(ROOT, day, 'rescue-selected-actions-20261119.json'),
  `${JSON.stringify(receipt, null, 2)}\n`, { flag: 'wx' });
console.log(JSON.stringify({ decision: receipt.decision, day122: receipt.day122, reviewed: files.length }));
