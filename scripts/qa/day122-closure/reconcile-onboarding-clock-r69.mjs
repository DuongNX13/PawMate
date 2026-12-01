import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, read, ref } from '../day113/reconcile.mjs';
import { parseDeviceLog } from './diagnostic-interval.mjs';

const root = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${root}/onboarding-20261020-r3`;
const gate = ref('docs/management/gates/D122-EXIT-20261020.json');
const prior = ref(`${root}/historical-diagnostics-r67-20261118.json`);
assert.equal(gate.sha256, '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
assert.equal(prior.sha256, 'bdd08098ccb8e3806d0d47b8b1ae6923110ff4c56187d623831bf2a1f9b1d5e3');
const seal = ref(`${run}/publication-seal.json`);
assert.equal(seal.sha256, '58f4c90540dd81a6b660f632f8420d449f0d6c3740dff9c8df157bc34c740a35');
const inputs = ['logcat.txt', 'runtime-result.json', 'response.json', 'instrumented.apk',
  '1-top.json', '2-end.json', '1-top.png', '2-end.png'].map(name => {
  const actual = ref(`${run}/${name}`);
  assert.deepEqual(actual, read(seal.path).files.find(x => x.path === actual.path));
  return actual;
});
const text = fs.readFileSync(path.join(ROOT, inputs[0].path), 'utf8');
const lines = text.split(/\r?\n/u);
const unoffset = parseDeviceLog(text, {year: 2026, utcOffsetMinutes: 0});
const specs = [
  [2605, 'RecoverableKeyStoreGms', /^\[SignedCertificatesCache\] Invalidating expired cached value \(current time (\d{13}), cache expired \d{13}\)$/u, 0],
  [6415, 'NetworkMonitor/100', /^PROBE_HTTP .* X-Android-Received-Millis=\[(\d{13})\],/u, 5],
  [6424, 'NetworkMonitor/100', /^PROBE_HTTPS .* X-Android-Received-Millis=\[(\d{13})\],/u, 5],
];
function calibrate(source) {
  return specs.map(([line, tag, pattern, maxResidual]) => {
    const event = source.find(x => x.line === line);
    assert.equal(event?.tag, tag, `Wrong clock source at line ${line}`);
    const digits = event.message.match(pattern)?.[1];
    assert(digits, `Missing Android epoch at line ${line}`);
    const rawDelta = event.epoch - Number(digits);
    const offsetMinutes = Math.round(rawDelta / 60000);
    const residualMs = rawDelta - offsetMinutes * 60000;
    assert(Math.abs(offsetMinutes) <= 840 && Math.abs(residualMs) <= maxResidual,
      `Clock anchor precision mismatch at line ${line}`);
    return {line, tag, local_assuming_utc_ms: event.epoch, android_epoch_ms: Number(digits), offsetMinutes, residualMs};
  });
}
function uniqueOffset(anchors) {
  const offsets = [...new Set(anchors.map(x => x.offsetMinutes))];
  assert.equal(offsets.length, 1, 'Clock anchors contradict each other');
  return offsets[0];
}
const anchors = calibrate(unoffset);
const offset = uniqueOffset(anchors);
const {r3} = read(prior.path);
const rows = parseDeviceLog(text, {year: 2026, utcOffsetMinutes: offset});
const [owner, start, end] = [r3.owner_line, r3.test_start_line, r3.test_end_line].map(line => rows.find(r => r.line === line));
assert(anchors.every(a => a.line < owner.line));
assert.equal(owner.tag, 'ActivityManager');
assert(owner.message.startsWith(`Start proc ${r3.pid}:com.pawmate.pawmate_mobile/`));
assert.equal(start.message, '00:00 +0: D122 isolated Onboarding host compositor and real IME');
assert.equal(end.message, '00:13 +2: All tests passed!');
assert([start, end].every(r => r.pid === r3.pid && r.tag === 'flutter'));
const interval = lines.slice(owner.line - 1, end.line);
assert.equal(interval.length, r3.lines_scanned);
const fatal = /FATAL EXCEPTION|ANR in|Fatal signal|E\/flutter|Unhandled Exception|PlatformException|EXCEPTION CAUGHT BY FLUTTER|Some tests failed|Lost \d+ log messages|chatty.*expire/i;
const timeChange = /(?:android\.intent\.action\.(?:TIME_SET|TIMEZONE_CHANGED)|(?:setTimeZone|setCurrentTimeMillis|persist\.sys\.timezone)\b)/u;
function checkInterval(raw, parsed) {
  assert(!raw.some(line => fatal.test(line)), 'Fatal/ANR/Flutter error or lost logs in interval');
  assert(!parsed.some(r => r.priority === 'F' || (r.pid === start.pid && r.priority === 'E')),
    'Fatal severity or owning app error in interval');
}
assert(!lines.slice(anchors[0].line - 1, end.line).some(line => timeChange.test(line)),
  'Possible clock reset between calibration and testcase');
checkInterval(interval, rows.filter(r => r.line >= owner.line && r.line <= end.line));
const runtime = read(inputs[1].path);
const response = read(inputs[2].path);
assert.deepEqual(runtime.apk, inputs[3]);
assert.deepEqual([runtime.exit_code, runtime.capture_error, runtime.checkpoints, response.run,
  response.rows[0].id, response.rows[0].runtime], [0, null, 2, 'onboarding-r3', r3.id, 'PASS']);
const packets = ['top', 'end'].map((stage, index) => {
  const p = read(inputs[4 + index].path);
  assert.deepEqual([p.stage, p.id, p.run, p.png_sha256], [stage, r3.id, 'onboarding-r3', inputs[6 + index].sha256]);
  const at = Date.parse(p.at);
  assert(at >= start.epoch && at <= end.epoch && at <= Date.parse(runtime.at));
  return {stage, at: p.at, png_sha256: p.png_sha256};
});
assert(Date.parse(packets[0].at) < Date.parse(packets[1].at));
assert(end.epoch <= Date.parse(runtime.at));

if (process.argv.includes('--negative-replay')) {
  assert.throws(() => calibrate(unoffset.filter(x => x.line !== 2605)), /Wrong clock source/u);
  assert.throws(() => calibrate(unoffset.map(x => x.line === 6415 ? {...x, epoch: x.epoch + 200} : x)), /precision mismatch/u);
  assert.throws(() => uniqueOffset([{offsetMinutes: 420}, {offsetMinutes: 480}]), /contradict/u);
  assert.throws(() => checkInterval([...interval, 'FATAL EXCEPTION: other process'], []), /Fatal\/ANR/u);
  assert.throws(() => checkInterval([], [{pid: start.pid, priority: 'E'}]), /owning app error/u);
  console.log('PASS: five negative replays; sealed positive interval validated');
} else {
  assert(process.argv.includes('--publish'), 'Choose --negative-replay or --publish');
  const output = `${root}/onboarding-diagnostics-clock-r69-20261118.json`;
  const result = {at: new Date().toISOString(), gate, prior, seal, inputs, case_id: r3.id,
    clock: {independent_of_capture_packets: true, timezone_id_measured: false, utc_offset_minutes: offset, anchors},
    owner: {pid: owner.message.match(/^Start proc (\d+)/u)?.[1], line: owner.line, at: new Date(owner.epoch).toISOString()},
    interval: {start_line: start.line, end_line: end.line, started_at: new Date(start.epoch).toISOString(),
      ended_at: new Date(end.epoch).toISOString(), raw_lines_scanned_from_owner: interval.length, packets,
      verdict: 'PASS_CAPTURED_CASE_INTERVAL_SCAN_ONLY'},
    scope: 'Historical single-case clock/diagnostics; no new device run or Day122 acceptance',
    day122: 'BLOCKED', day123: 'NOT_STARTED'};
  fs.writeFileSync(path.join(ROOT, output), JSON.stringify(result, null, 2) + '\n', {flag: 'wx'});
  assert.deepEqual(read(output), result);
  console.log(JSON.stringify({output: ref(output), offset, residual_ms: anchors.map(a => a.residualMs), interval: result.interval}));
}
