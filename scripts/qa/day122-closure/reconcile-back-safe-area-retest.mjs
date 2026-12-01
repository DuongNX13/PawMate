import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/back-deviation-native-20261119-c2`;
const pin = name => ref(`${run}/${name}`);
const rd = name => read(`${run}/${name}.json`);
const bytes = name => fs.readFileSync(path.join(ROOT, run, name));
const raw = name => bytes(name).toString('utf8');
const build = read(`${day}/back-deviation-build-20261119/apk.json`);
for (const file of [build.apk, build.target, build.gate, build.source_copy]) assert.deepEqual(ref(file.path), file);
assert.equal(build.gate.sha256, '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
assert.equal(read(build.gate.path).decision, 'BLOCKED');
assert.equal(read(build.gate.path).day123, 'NOT_STARTED');
const inputs = read(build.source_copy.path);
assert.equal(inputs.deviation, 'D122-VIS-001');
const original = read(`${day}/closure-20261020-r4/baseline.json`);
assert.equal(original.source.length, 852);
const changes = new Map(inputs.allowed_source_changes.map(item => [item.path, item]));
assert.deepEqual([...changes.keys()].sort(), [
  'mobile/lib/features/auth/presentation/register_screen.dart',
  'mobile/lib/features/vets/presentation/vet_detail_screen.dart',
]);
for (const item of original.source) assert.deepEqual(ref(item.path), changes.get(item.path) ?? item);
for (const item of inputs.inputs) assert.deepEqual(ref(item.path), item);
for (const item of inputs.preimages) assert.deepEqual(ref(item.path), item);

const terminal = rd('terminal');
assert.equal(terminal.run_error, null);
assert.equal(terminal.cases_complete, 4);
assert.equal(terminal.cleanup.original_gate_unchanged, true);
assert.equal(terminal.cleanup.original_avd_unchanged, true);
assert.equal(terminal.cleanup.owned_stop.decision, 'PASS');
assert.equal(terminal.cleanup.owned_stop.serial_absent, true);
assert.equal(terminal.cleanup.owned_stop.ports_absent, true);
for (const key of ['stop_error', 'log_error', 'restore_error']) assert.equal(terminal.cleanup[key], undefined);
const restore = rd('restore-readback');
assert.equal(terminal.cleanup.settings_restored, true);
assert.equal(restore.restored, true);
assert.equal(restore.consecutive_matches, 2);
for (const sample of restore.samples.slice(-2)) {
  assert.deepEqual(sample.state, rd('device-baseline'));
  assert.deepEqual(sample.differences, []);
}
assert.equal(rd('offline').accepted, true);
assert.deepEqual(rd('dispatch').apk, build.apk);
assert.equal(rd('dispatch').runner_sha, ref('scripts/qa/day122-closure/Invoke-BackSafeAreaRetest.ps1').sha256);
const installed = rd('installed');
assert.equal(installed.api, 35);
assert.equal(installed.hash, build.apk.sha256);
assert.match(installed.device_digest, new RegExp(`^${build.apk.sha256}\\s+.*base\\.apk$`));

const commands = rd('commands');
const matchInput = (...args) => commands.filter(row => row.exit_code === 0 &&
  row.argv?.join(' ') === ['-s', 'emulator-5556', 'shell', 'input', ...args].join(' '));
assert.equal(matchInput('keyevent', 'KEYCODE_BACK').length, 6);
const results = [];
const reviewed = new Set(process.argv.slice(2));
for (const [viewport, w, h] of [['360x800', 1080, 2400], ['430x932', 1290, 2796]]) {
  for (const [screen, flow] of [['P1-03', 'register'], ['P1-11', 'review']]) {
    const id = `ANDROID-${screen}-${viewport}`;
    const result = rd(id);
    assert.deepEqual([result.id, result.flow, result.dp.join('x')], [id, flow, viewport]);
    assert.equal(result.first_failure, undefined);
    assert.deepEqual(result.physical, [w, h]);
    assert.equal(result.apk_sha256, installed.hash);
    assert.equal(result.native_touch, 'DESTINATION_CONFIRMED');
    assert.equal(result.android_back, 'DESTINATION_CONFIRMED');
    const [left, top, right, bottom] = result.touch.bounds;
    assert(top >= result.status_bar_bottom_px && left >= 0 && right <= w && bottom <= h);
    assert(right - left >= 144 && bottom - top >= 144);
    assert.deepEqual([result.touch.x, result.touch.y], [Math.floor((left + right) / 2), Math.floor((top + bottom) / 2)]);
    assert.equal(matchInput('touchscreen', 'tap', result.touch.x, result.touch.y).length, 1);
    assert.match(raw(`${id}-display.txt`), new RegExp(`type=statusBars frame=\\[0,0\\]\\[${w},${result.status_bar_bottom_px}\\] visible=true`));
    for (const stage of ['before', 'before-system']) assert.match(raw(`${id}-${stage}.xml`), /content-desc="Quay lại"/u);
    if (flow === 'register') {
      assert.match(raw(`${id}-after-touch.xml`), /QA_LOGIN_DESTINATION/u);
      assert.match(raw(`${id}-after-system.xml`), /QA_OPEN_REGISTER/u);
    } else {
      assert.equal(result.ime.status, 'PASS');
      assert(result.ime.submit_bounds[3] <= result.ime.ime_top_px);
      assert.match(raw(`${id}-ime-open.xml`), /class="android\.widget\.EditText"[^>]* focused="true"/u);
      assert.match(raw(`${id}-ime-displays.txt`), /type=ime frame=.* visible=true/u);
      assert.doesNotMatch(raw(`${id}-ime-closed-displays.txt`), /type=ime frame=.* visible=true/u);
      for (const stage of ['after-touch', 'after-system']) assert.match(raw(`${id}-${stage}.xml`), /content-desc="Viết đánh giá"[^>]* clickable="true"/u);
    }
    const stages = ['before', 'after-touch', 'before-system', 'after-system', ...(flow === 'review' ? ['ime-open', 'ime-closed'] : [])];
    const evidence = stages.flatMap(stage => {
      const png = `${id}-${stage}.png`;
      const data = bytes(png);
      assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [w, h]);
      return [pin(png), pin(`${id}-${stage}.xml`)];
    });
    for (const stage of flow === 'review' ? ['before', 'ime-open'] : ['before']) {
      assert(reviewed.delete(pin(`${id}-${stage}.png`).sha256), `Missing visual review hash: ${id}-${stage}.png`);
    }
    results.push({...result, verdict: 'PASS', evidence: [pin(`${id}.json`), pin(`${id}-display.txt`), ...evidence]});
  }
}
assert.equal(reviewed.size, 0, 'Unexpected reviewed image hash');
const signals = raw('logcat-final.txt').split(/\r?\n/).filter(line =>
  /FATAL EXCEPTION|ANR in com\.pawmate|Unhandled Exception|PlatformException|Force finishing.*pawmate/u.test(line));
assert.equal(signals.length, 0, 'Native retest log contains error signatures; inspect raw log before closure');
const output = `${day}/back-safe-area-retest-20261119.json`;
const report = {status: 'PASS_FIX_RETEST_ONLY', gate: build.gate, apk: build.apk, native_cases: results,
  source_count: original.source.length, source_changes: [...changes.values()], cleanup: terminal.cleanup, talkback: 'NOT_TESTED',
  diagnostics: {scoped_signals: signals.length, full_day_coverage: 'NOT_PROVEN'},
  evidence: ['commands.json', 'terminal.json', 'restore-readback.json', 'installed.json', 'logcat-final.txt'].map(pin)};
fs.writeFileSync(path.join(ROOT, output), `${JSON.stringify(report, null, 2)}\n`, {flag: 'wx'});
console.log('D122-VIS-001: four native cases, two real IME checks, rollout provenance and cleanup PASS; Day 122 not closed.');
