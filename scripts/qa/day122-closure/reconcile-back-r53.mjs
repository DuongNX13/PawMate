import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/closure-20261118-r53`;
const readRun = name => read(`${run}/${name}.json`);
const raw = name => fs.readFileSync(path.join(ROOT, run, name), 'utf8');
const pin = name => ref(`${run}/${name}`);
const terminal = readRun('terminal');
assert.equal(terminal.cases_complete, 2);
assert.equal(terminal.cleanup.owned_stop.decision, 'PASS');
assert.equal(terminal.cleanup.owned_stop.serial_absent, true);
assert.equal(terminal.cleanup.owned_stop.ports_absent, true);
assert.equal(terminal.cleanup.restore_error, 'Restore readback mismatch: wifi');
assert.equal(readRun('device-baseline').wifi, '1');
assert.equal(readRun('restore-1').wifi, '2');
assert.equal(terminal.cleanup.original_gate_unchanged, true);
assert.equal(terminal.cleanup.original_avd_unchanged, true);

const apk = read(`${day}/closure-20261118-r49/apk.json`);
assert.deepEqual(ref(apk.apk.path), apk.apk);
assert.deepEqual(ref(apk.target.path), apk.target);
assert.deepEqual(ref(apk.gate.path), apk.gate);
assert.equal(read(apk.gate.path).decision, 'BLOCKED');
assert.equal(read(apk.gate.path).day123, 'NOT_STARTED');
assert.equal(readRun('installed').hash, apk.apk.sha256);
assert.equal(readRun('offline').accepted, true);
const baseline = read(`${day}/closure-20261020-r4/baseline.json`);
assert.equal(baseline.source.length, 852);
for (const source of baseline.source) assert.deepEqual(ref(source.path), source);
const commands = readRun('commands');
const actionCount = command => commands.filter(row => row.exit_code === 0 && row.argv?.join(' ') ===
  `-s emulator-5556 shell input ${command}`).length;
assert.equal(actionCount('touchscreen tap 120 120'), 2);
assert.equal(actionCount('keyevent KEYCODE_BACK'), 2);

const results = [];
for (const [viewport, width, bottom] of [['360x800', 1080, 136], ['430x932', 1290, 158]]) {
  const id = `ANDROID-P1-03-${viewport}`;
  const caseResult = readRun(id);
  assert.equal(caseResult.apk_sha256, apk.apk.sha256);
  assert.equal(caseResult.dp.join('x'), viewport);
  assert.deepEqual(caseResult.touch, {x: 120, y: 120, bounds: [48,48,192,192]});
  assert.equal(caseResult.native_touch, 'DESTINATION_NOT_CONFIRMED');
  assert.equal(caseResult.android_back, 'DESTINATION_CONFIRMED');
  assert.match(raw(`${id}-display.txt`), new RegExp(`type=statusBars frame=\\[0,0\\]\\[${width},${bottom}\\] visible=true`));
  for (const suffix of ['before', 'after-touch']) {
    assert.match(raw(`${id}-${suffix}.xml`), /content-desc="Quay lại"/u);
    assert.match(raw(`${id}-${suffix}.xml`), /content-desc="Tạo tài khoản"/u);
    assert.doesNotMatch(raw(`${id}-${suffix}.xml`), /QA_LOGIN_DESTINATION/);
  }
  assert.match(raw(`${id}-after-system.xml`), /QA_OPEN_REGISTER/);
  assert.equal(pin(`${id}-before.png`).sha256, pin(`${id}-after-touch.png`).sha256);
  results.push({id, verdict: 'PRODUCT_DEFECT_NATIVE_CENTER_TOUCH', owner: 'PawMate Mobile',
    touch_px: [120,120], back_bounds_px: [48,48,192,192], status_bar_bottom_px: bottom,
    android_back: 'QA_LAUNCHER_NOT_LOGIN', evidence: ['.json','-before.xml','-before.png','-display.txt',
      '-after-touch.xml','-after-touch.png','-before-system.xml','-after-system.xml','-after-system.png'].map(suffix => pin(id + suffix))});

  const vet = `ANDROID-P1-11-${viewport}`;
  assert.equal(readRun(vet).first_failure, 'Wrong clinic detail entry');
  assert.equal(readRun(vet).native_touch, 'NOT_RUN');
  assert.match(raw(`${vet}-vet-0.xml`), /content-desc="PetHome Q7(?:&#10;|&#xA;|\n)/u);
  results.push({id: vet, verdict: 'NATIVE_BACK_NOT_RUN_LOCATOR_MISMATCH',
    evidence: ['.json','-launcher.xml','-vet-0.xml'].map(suffix => pin(vet + suffix))});
}

const logSignals = raw('logcat-final.txt').split(/\r?\n/).filter(line =>
  /FATAL EXCEPTION|ANR in com\.pawmate|E\/flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(line)).length;
assert.equal(logSignals, 0);
const output = {status: 'PARTIAL_NOT_DAY122_ACCEPTANCE', defect: 'D122-VIS-001',
  recorded_at: new Date().toISOString(), gate: apk.gate, apk: apk.apk, source_count_rechecked: baseline.source.length,
  results, cleanup: {owned_resources: 'RETIRED', settings_restore: 'INCOMPLETE_NO_STABLE_WIFI_READBACK'},
  provenance: ['dispatch.json','terminal.json','commands.json','offline.json','installed.json','device-baseline.json',
    'restore-1.json','logcat-final.txt'].map(pin), diagnostics: {bounded_log_signals: logSignals, campaign_coverage: 'NOT_PROVEN'}};
const target = path.join(ROOT, day, 'back-triage-r53-20261118.json');
fs.writeFileSync(target, `${JSON.stringify(output, null, 2)}\n`, {flag:'wx'});
console.log('R53: 2 Register native failures; 2 Write Review Back NOT_RUN; owned stop verified, settings cleanup incomplete.');
