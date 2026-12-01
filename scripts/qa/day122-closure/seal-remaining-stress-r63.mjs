import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, read, ref } from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const script = 'scripts/qa/day122-closure';
const buildRef = ref(`${day}/closure-20261118-r63-build/apk.json`);
const build = read(buildRef.path);
const previous = ref(`${day}/rescue-stress-r62-20261118.json`);
assert.equal(previous.sha256, '50f820200f2739e433f25cf65da22d1734f2b877a151579854aebaef2b88019f');
const previousCounters = read(previous.path).visual;
assert.deepEqual(previousCounters, { PASS: 99, FAIL: 11, CAPTURE_REQUIRED: 3 });
const { source } = read(`${day}/closure-20261020-r4/baseline.json`);
assert.equal(source.length, 852);
for (const p of [
  ...source, build.apk, build.gate, build.target, build.stressContract,
  build.build_driver, build.template, build.source_copy, ...build.fixture,
]) assert.deepEqual(ref(p.path), p);
const gate = read(build.gate.path);
assert.deepEqual([gate.decision, gate.day123], ['BLOCKED', 'NOT_STARTED']);
const reviews = new Map();
for (const arg of process.argv.slice(2)) {
  const m = arg.match(/^(r63(?:-c1)?\/ANDROID-STRESS-(?:Onboarding|VetMap|MyRequests)-[a-z0-9-]+)=([\da-f]{64})$/u);
  assert.ok(m && !reviews.has(m[1]), 'Use unique run/stage=reviewed-PNG-sha256');
  reviews.set(m[1], m[2]);
}
assert.ok(reviews.size > 0, 'At least one inspected original image is required');
const ids = ['Onboarding', 'VetMap', 'MyRequests'].map(family => `ANDROID-STRESS-${family}`);
const inspected = new Set();
const outputs = [];
for (const suffix of ['r63', 'r63-c1']) {
  const run = `${day}/closure-20261118-${suffix}`;
  const get = name => read(`${run}/${name}.json`);
  const pin = name => ref(`${run}/${name}`);
  const raw = name => fs.readFileSync(path.join(ROOT, run, name), 'utf8');
  const terminal = get('terminal');
  const dispatch = get('dispatch');
  const cleanup = terminal.cleanup;
  assert.ok(cleanup.original_gate_unchanged && cleanup.original_avd_unchanged &&
    cleanup.settings_restored && !cleanup.restore_error && !cleanup.stop_error && !cleanup.log_error);
  assert.deepEqual([
    cleanup.owned_stop.decision, cleanup.owned_stop.serial_absent, cleanup.owned_stop.ports_absent,
  ], ['PASS', true, true]);
  const baseline = get('device-baseline');
  const restored = get('restore-readback');
  assert.equal(restored.consecutive_matches, 2);
  for (const s of restored.samples.slice(-2)) {
    assert.deepEqual(s.state, baseline);
    assert.deepEqual(s.differences, []);
  }
  assert.deepEqual(dispatch.apk, build.apk);
  const runner = `Invoke-RemainingStressR63${suffix.endsWith('-c1') ? 'Correction' : ''}.ps1`;
  assert.equal(dispatch.runner_sha, ref(`${script}/${runner}`).sha256);
  const cv = get('stress-display');
  assert.equal(cv.font, '2.0');
  assert.match(cv.density, /Override density: 480/u);
  assert.match(cv.size, /Override size: 960x1704/u);
  const installed = get('installed');
  assert.deepEqual([installed.api, installed.serial, installed.hash], [35, 'emulator-5556', build.apk.sha256]);
  assert.equal(get('offline').accepted, true);
  const tag = suffix.endsWith('-c1') ? 'D122_R63C1' : 'D122_R63';
  const logLines = raw('logcat-final.txt').split(/\r?\n/u);
  const rows = ids.map(id => {
    const row = get(id);
    assert.deepEqual([row.id, row.dp, row.physical, row.font, row.apk_sha256],
      [id, [320, 568], [960, 1704], '2.0', build.apk.sha256]);
    assert.ok(Number.isInteger(row.app_pid) && row.app_pid > 0);
    assert.equal(new Set(row.stages).size, row.stages.length);
    const marker = kind => logLines.findIndex(line => line.includes(tag) && line.endsWith(`${kind}:${id}`));
    const lo = marker('BEGIN'), hi = marker('END');
    const epoch = line => Number(line.trim().split(/\s+/u)[0]);
    assert.ok(lo >= 0 && hi > lo &&
      epoch(logLines[lo]) >= Number(raw(`${id}-clock-start.txt`)) - 0.001 &&
      epoch(logLines[hi]) <= Number(raw(`${id}-clock-end.txt`)) + 0.001);
    const signals = logLines.slice(lo, hi + 1).filter(line =>
      /FATAL EXCEPTION|am_anr|ANR in |am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(line));
    const stages = row.stages.map(stage => {
      const stem = `${id}-${stage}`;
      const png = pin(`${stem}.png`), xml = pin(`${stem}.xml`), metrics = pin(`${stem}-metrics.json`);
      const header = fs.readFileSync(path.join(ROOT, png.path)).subarray(0, 24);
      assert.equal(header.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.deepEqual([header.readUInt32BE(16), header.readUInt32BE(20)], [960, 1704]);
      const key = `${suffix}/${stem}`;
      const visually_inspected = reviews.has(key);
      if (visually_inspected) {
        assert.equal(png.sha256, reviews.get(key));
        inspected.add(key);
      }
      return { stage, png, xml, metrics, visually_inspected };
    });
    return { row: pin(`${id}.json`), id, app_pid: row.app_pid, status: row.status,
      first_failure: row.first_failure ?? null, proof: row.proof ?? null, stages, signals };
  });
  outputs.push({ suffix, terminal: pin('terminal.json'), commands: pin('commands.json'), dispatch: pin('dispatch.json'),
    installed: pin('installed.json'), restore: pin('restore-readback.json'), log: pin('logcat-final.txt'), rows });
}
assert.deepEqual([...inspected].sort(), [...reviews.keys()].sort());
const report = {
  decision: gate.decision, day123: gate.day123, visual: previousCounters,
  total_visual: 113, source_count: 852, status: 'NATIVE_DIAGNOSTICS_ONLY_NO_DISPOSITION_CHANGE',
  scope: 'Three stress families, local offline fixtures on Android; no TalkBack, hosted service, or empty/error proof.',
  previous, build: buildRef, gate: build.gate, visually_inspected: reviews.size, attempts: outputs,
};
const out = `${day}/remaining-stress-r63-20261118.json`;
fs.writeFileSync(path.join(ROOT, out), `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
console.log(JSON.stringify({ receipt: ref(out), inspected: reviews.size, visual: previousCounters,
  capture_counts: outputs.map(a => a.rows.map(r => [r.id, r.stages.length, r.status, r.first_failure, r.signals.length])) }));
