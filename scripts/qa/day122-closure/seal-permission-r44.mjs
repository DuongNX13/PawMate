import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
import {validateRepeatedDenial} from './permission-repeat-proof.mjs';

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const requestedRun = process.argv[2];
assert.equal(requestedRun, 'r44', 'Versioned R44 permission publication only');
const repeated = true;
const hasRestoreProof = ['r36', 'r37'].includes(requestedRun) || repeated;
const hasOfflineProof = requestedRun === 'r35' || hasRestoreProof;
const suffix = requestedRun === 'r32' ? '20261110-r32' : `20261111-${requestedRun}`;
const run = `${base}/closure-${suffix}`;
const pub = `${base}/publication-${suffix}-terminal`;
const adb = 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const pin = p => {
  const current = ref(p.path);
  assert.equal(current.sha256, p.sha256, `SHA drift: ${p.path}`);
  assert.equal(current.bytes, p.bytes, `Byte drift: ${p.path}`);
  return current;
};
const rp = name => `${run}/${name}`;
const write = (name, data) => fs.writeFileSync(path.join(ROOT, pub, name), JSON.stringify(data, null, 2) + '\n', {flag: 'wx'});
const text = name => fs.readFileSync(path.join(ROOT, rp(name)), 'utf8');
const list = dir => fs.readdirSync(path.join(ROOT, dir), {withFileTypes: true}).filter(f => f.isFile()).map(f => ref(`${dir}/${f.name}`));
assert(!fs.existsSync(path.join(ROOT, pub)), 'Publication must not be overwritten');
const contract = read(rp('contract.json'));
assert.equal(contract.require_android_decisions, true);
const runtime = read(rp('runtime-result.json'));
const cleanup = read(rp('owned-stop.json'));
const journal = read(rp('commands.json'));
const before = read(rp('device-before.json'));
const afterPath = rp('device-after.json');
const after = fs.existsSync(path.join(ROOT,afterPath)) ? read(afterPath) : null;
const source = read(`${base}/closure-20261020-r4/baseline.json`).source;
const build = read(`${base}/closure-20261110-r28/build-inputs.json`).files;
assert.equal(source.length, 852);
assert.equal(build.length, 233);
for (const p of [...source, ...build.map(x => x.pin), ...contract.runner_sources,
  contract.qa_apk, contract.original_gate, contract.launcher, contract.avd, contract.r31_publication,
  ...(contract.r32_publication ? [contract.r32_publication] : []),
  ...(contract.r33_publication ? [contract.r33_publication] : []),
  ...(hasOfflineProof ? [contract.r34_publication] : []),
  ...(hasRestoreProof ? [contract.r35_publication] : []),
  ...(requestedRun === 'r37' || repeated ? [contract.r36_publication] : []),
  ...(repeated ? [contract.r37_publication] : []),
  contract.r39_publication,contract.r41_publication,contract.r42_publication,contract.r43_publication]) pin(p);
const originalAvdHash = contract.avd.sha256;
assert.equal(cleanup.decision, 'PASS');
assert(cleanup.serial_absent && cleanup.owner_absent && cleanup.ports_absent);
assert.equal(cleanup.config_hash_after, originalAvdHash);
assert.equal(before.packages, '');
if (!after) assert(runtime.cleanup_errors.some(e => e.startsWith('Settings rollback: ')),
  'Missing readback is only publishable as a recorded rollback failure');
const baselineDifferences = after ? [...new Set([...Object.keys(before), ...Object.keys(after)])]
  .filter(key => before[key] !== after[key]) : null;
const cleanupPassed = after !== null && runtime.cleanup_errors.length === 0 && baselineDifferences.length === 0;
if (!cleanupPassed) {
  assert(hasOfflineProof, 'Unexpected cleanup failure on historical publication path');
  assert(runtime.cleanup_errors.length > 0, 'Runtime did not report the observed cleanup failure');
}
if (hasRestoreProof && cleanupPassed) {
  const restore = read(rp('restore-observation.json'));
  assert(restore.restored === true && restore.consecutive_matches === 2);
  assert(restore.samples.length >= 2 && restore.samples.length <= 8);
  const last = restore.samples.slice(-2);
  for (const s of last) {
    assert(s.elapsed_ms < 12000);
    assert.deepEqual(s.state, before);
    assert.deepEqual(s.differences, []);
  }
  assert(last[1].elapsed_ms > last[0].elapsed_ms);
}
const inventory = execFileSync(adb, ['devices', '-l'], {encoding: 'utf8', windowsHide: true, timeout: 5000});
assert(!/^emulator-5556\s/m.test(inventory), 'Owned serial is not absent');
const installFile = rp('installed.json');
const install = fs.existsSync(path.join(ROOT, installFile)) ? read(installFile) : null;
const pidFile = rp('launcher-pid.json');
const pid = fs.existsSync(path.join(ROOT, pidFile)) ? read(pidFile).pid : null;
const installCommands = journal.filter(row => row.args[0] === 'install' || (row.args[0] === '-s' && row.args[2] === 'install'));
if (install) assert.equal(install.sha256, contract.qa_apk.sha256);
else assert(installCommands.length === 0, 'Unverified install outcome');
if (hasOfflineProof && install) {
  const admission = read(rp('offline-admission.json'));
  assert.equal(installCommands.length, 1);
  assert(admission.accepted === true && admission.consecutive_ready === 2);
  const wifiBefore = list(run).filter(p => /\/wifi-before-airplane-\d+\.json$/.test(p.path))
    .sort((a, b) => a.path.localeCompare(b.path, 'en', {numeric: true}))
    .map(p => read(p.path));
  assert(wifiBefore.length >= 2);
  assert.deepEqual(wifiBefore.slice(-2).map(p => p.consecutive_ready), [1, 2]);
  assert(wifiBefore.slice(-2).every(p => p.sample.airplane === '0' && p.sample.wifi === '0'));
  const wifiWrites = journal.filter(j => j.args.join(' ') === '-s emulator-5556 shell svc wifi disable');
  const planeWrites = journal.filter(j => j.args.join(' ') === '-s emulator-5556 shell cmd connectivity airplane-mode enable');
  assert(wifiWrites.length >= 1 && planeWrites.length === 1 && wifiWrites[0].exit_code === 0 && planeWrites[0].exit_code === 0);
  assert(Date.parse(wifiWrites[0].finished_at) <= Date.parse(wifiBefore.at(-2).at));
  assert(Date.parse(wifiBefore.at(-1).at) <= Date.parse(planeWrites[0].started_at));
  const samples = list(run).filter(p => /\/offline-sample-\d+\.json$/.test(p.path))
    .sort((a, b) => a.path.localeCompare(b.path, 'en', {numeric: true}))
    .map(p => read(p.path));
  assert(samples.length >= 2);
  assert.deepEqual(samples.slice(-2).map(p => p.consecutive_ready), [1, 2]);
  assert(Date.parse(planeWrites[0].finished_at) <= Date.parse(samples.at(-2).at));
  for (const sample of [...samples.slice(-2).map(entry => entry.sample), read(rp('offline-before-install.json'))]) {
    assert(sample.ready === true && sample.network_default === 'none' && sample.airplane === '1' && sample.wifi === '0');
    assert.deepEqual(sample.failed_checks, []);
  }
  assert(Date.parse(samples.at(-1).at) <= Date.parse(installCommands[0].started_at));
}
assert.equal(runtime.apk_sha256, contract.qa_apk.sha256);
assert.equal(runtime.case_id, repeated ? 'D122-PERM-03' : 'D122-PERM-02');
assert.equal(runtime.case_id, contract.case_id);
const logsPath = rp('case-logcat.log');
const logExists = fs.existsSync(path.join(ROOT, logsPath));
const logs = logExists ? text('case-logcat.log') : '';
const severe = logs.split(/\r?\n/).filter(line => /FATAL EXCEPTION|ANR in\b|Unhandled Exception|EXCEPTION CAUGHT BY|Unhandled platform message|PlatformException/.test(line));
const appEvents = pid === null ? [] : logs.split(/\r?\n/).filter(line => new RegExp(`^\\d{2}-\\d{2} \\S+\\s+${pid}\\s+\\d+\\s+.*D122_PERMISSION_`).test(line));
const suspicious = list(run).filter(p => /\.(xml|log|txt|json)$/.test(p.path) && !/\/contract\.json$/.test(p.path)).flatMap(p => {
  const raw = fs.readFileSync(path.join(ROOT, p.path), 'utf8');
  return /(?:eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}|[\w.+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\bBearer\s+[A-Za-z0-9_-]{20,})/i.test(raw) ? [p.path] : [];
});
const attemptedInputs = journal.filter(j => j.args.includes('input') && j.args.includes('shell')).length;
let decision = 'NOT_ACCEPTED';
let proof = null;
let repeatedProof = null;
const reviewArg = process.argv[3];
if (cleanupPassed && runtime.verdict === 'ORACLES_OBSERVED_REVIEW_REQUIRED' && !runtime.failure && reviewArg) {
  const review = read(reviewArg);
  assert(Number.isInteger(pid) && install && logExists);
  const oracles = runtime.oracles;
  assert.deepEqual(oracles.confirmed_fixture, ['10.7769','106.7009']);
  assert(oracles.blank_fields && oracles.no_confirmation_before_tap);
  assert(['com.google.android.permissioncontroller','com.android.permissioncontroller'].includes(oracles.system_package));
  assert(appEvents.some(line => line.includes('D122_PERMISSION_ERROR') && line.includes('permissionDenied')));
  assert.equal(appEvents.filter(line => line.includes('D122_PERMISSION_CONFIRMED')).length, 1);
  assert(!appEvents.some(line => line.includes('D122_PERMISSION_GPS')));
  assert.equal(severe.length, 0, 'Fatal scan needs human disposition');
  assert.equal(review.decision, 'PASS_NATIVE_PERMISSION_CASE_ONLY');
  assert.equal(review.case_id, runtime.case_id);
  assert(review.reviewer && review.permission_controller && review.blank_fields && review.confirmed_launcher);
  assert(review.reviewed_files.length >= 5);
  review.reviewed_files.forEach(pin);
  if (['r36', 'r37'].includes(requestedRun)) {
    const deny = read(rp('deny-target.json'));
    assert.equal(deny.package, oracles.system_package);
    assert(/^com\.(?:google\.)?android\.permissioncontroller:id\/permission_deny_button$/.test(deny.resource_id));
    const bounds = /^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$/.exec(deny.bounds);
    assert(bounds);
    const centers = [(Number(bounds[1]) + Number(bounds[3])) / 2, (Number(bounds[2]) + Number(bounds[4])) / 2];
    const matchingTaps = journal.filter(j => j.args.slice(0, 5).join(' ') === '-s emulator-5556 shell input tap' &&
      centers.every((center, i) => Math.abs(center - Number(j.args[5+i])) <= 0.5) &&
      Date.parse(j.started_at) >= Date.parse(deny.at));
    assert.equal(matchingTaps.length, 1);
    assert.equal(matchingTaps[0].exit_code, 0);
    const snaps = read(rp('checkpoints.json'));
    const blank = snaps.filter(x => x.name === 'picker-denied' || /^manual-scroll-\d+$/.test(x.name)).at(-1);
    assert(blank && review.blank_checkpoint === blank.name);
    const dialogName = requestedRun === 'r37' ? deny.checkpoint : 'system-permission';
    if (requestedRun === 'r37') {
      assert(/^system-permission-[0-2]$/.test(dialogName));
      const attempts = list(run).filter(p => /\/dialog-state-[0-2]\.json$/.test(p.path))
        .sort((a, b) => a.path.localeCompare(b.path)).map(p => read(p.path));
      const ready = attempts.at(-1);
      assert(ready.state === 'READY' && ready.package === deny.package && ready.checkpoint === dialogName);
      assert(ready.elapsed_ms < 24000 && attempts.slice(0, -1).every(x => x.state === 'PENDING'));
    }
    for (const name of new Set([dialogName, 'picker-denied', blank.name, 'manual-keyboard-closed', 'manual-applied', 'launcher-confirmed'])) {
      assert(snaps.some(x => x.name === name));
      assert(review.reviewed_files.some(p => p.path === rp(`${name}.png`)));
    }
  }
  if (repeated) {
    repeatedProof = validateRepeatedDenial({
      app:'com.pawmate.pawmate_mobile',
      controller:oracles.system_package,
      permissionDumps:['permission-before','permission-after-deny-1','permission-after-deny-2','permission-after-fixed-retry']
        .map(name => text(name + '.txt')),
      logs, appEvents, requireAndroidDecisions:true,
    });
    const snaps = read(rp('checkpoints.json'));
    const required = ['picker-denied-1','picker-denied-2','picker-fixed-retry','manual-keyboard-closed','manual-applied','launcher-confirmed'];
    const blank = snaps.filter(x => x.name === 'picker-fixed-retry' || /^manual-scroll-\d+$/.test(x.name)).at(-1);
    assert(blank && review.blank_checkpoint === blank.name);
    required.push(blank.name);
    for (const round of [1, 2]) {
      const target = read(rp('deny-target-' + round + '.json'));
      assert.equal(target.package, oracles.system_package);
      const id = round === 1 ? 'permission_deny_button' : 'permission_deny_and_dont_ask_again_button';
      assert(new RegExp('^com\\.(?:google\\.)?android\\.permissioncontroller:id/' + id + '$').test(target.resource_id));
      const attempts = [0,1,2].map(index => rp('dialog-state-' + round + '-' + index + '.json'))
        .filter(p => fs.existsSync(path.join(ROOT,p))).map(read);
      const ready = attempts.at(-1);
      assert(ready?.state === 'READY' && ready.package === target.package && ready.checkpoint === target.checkpoint);
      assert(ready.elapsed_ms < 24000 && attempts.slice(0,-1).every(x => x.state === 'PENDING'));
      const dialog = snaps.find(x => x.name === target.checkpoint);
      const denied = snaps.find(x => x.name === 'picker-denied-' + round);
      assert(dialog?.packages.includes(target.package) && denied);
      assert(Date.parse(dialog.at) <= Date.parse(target.at));
      const actions = journal.filter(j => j.args.slice(0,4).join(' ') === '-s emulator-5556 shell input' &&
        Date.parse(j.started_at) >= Date.parse(target.at) && Date.parse(j.finished_at) <= Date.parse(denied.at));
      assert.equal(actions.length, 1, 'One input between dialog target and denied state');
      const [action] = actions;
      assert(action.args[4] === 'tap' && action.exit_code === 0);
      const bounds = /^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$/.exec(target.bounds);
      assert(bounds);
      const centers = [(Number(bounds[1]) + Number(bounds[3])) / 2, (Number(bounds[2]) + Number(bounds[4])) / 2];
      assert(centers.every((center,i) => Math.abs(center - Number(action.args[i+5])) <= 0.5));
      required.push(target.checkpoint);
    }
    for (const name of new Set(required)) {
      assert(snaps.some(x => x.name === name));
      assert(review.reviewed_files.some(p => p.path === rp(name + '.png')));
    }
  }
  proof = ref(reviewArg);
  decision = 'PASS_NATIVE_PERMISSION_CASE_ONLY';
}
fs.mkdirSync(path.join(ROOT, pub));
write('cleanup-provenance-validation.json', {
  verdict:cleanupPassed ? 'PASS' : 'FAIL', scope:`${requestedRun.toUpperCase()} owned emulator and exact six settings/package baseline`, source_files:source.length,
  build_inputs:build.length, original_gate_unchanged:true, original_avd_config_unchanged:true, serial_absent:true,
  baseline_differences:baselineDifferences, cleanup_errors:runtime.cleanup_errors,
  sdk_installed_apk:install?.sha256 ?? null, app_removed:install !== null &&
    journal.some(row => row.exit_code === 0 && row.args.join(' ') === '-s emulator-5556 uninstall com.pawmate.pawmate_mobile'),
  app_absent_before_and_after:after?.packages === before.packages,
  r31_publication_unchanged:true, readback:after ? ref(afterPath) : null,
});
write('acceptance-validation.json', {
  verdict:decision, case_id:runtime.case_id, native_permission_input_count:attemptedInputs, full_day122:false,
  talkback:false, day123:'NOT_STARTED', first_failure:runtime.failure ? ref(rp('first-failure.json')) : null,
  visual_review:proof, diagnostic_window:logExists ? 'This run only, from recorded device wall time' : 'NO_APP_DIAGNOSTICS_PREINSTALL_STOP', app_pid:pid,
  ...(repeated ? {repeated_denial_proof:repeatedProof} : {}),
  app_event_count:logExists ? appEvents.length : null, severe_match_count:logExists ? severe.length : null, evidence_scope:'LOCAL_ONLY',
  raw_pii_scan_candidate_files:suspicious, diagnostics:logExists ? ref(logsPath) : null,
});
const files = [...list(run), ...list(pub), ...(proof ? [proof] : [])];
write('manifest.json', {run, case_id:runtime.case_id, verdict:decision, files});
files.forEach(pin);
console.log(JSON.stringify({decision, cleanup:cleanupPassed ? 'PASS' : 'FAIL', manifest:ref(`${pub}/manifest.json`), attemptedInputs, severe:severe.length, appEvents:appEvents.length, suspicious:suspicious.length}));
if (decision !== 'PASS_NATIVE_PERMISSION_CASE_ONLY') process.exitCode = 1;
