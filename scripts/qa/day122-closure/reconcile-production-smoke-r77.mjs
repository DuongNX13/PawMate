import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, read, ref } from '../day113/reconcile.mjs';
import { fingerprint } from '../day116/evidence.mjs';
import { parseDeviceLog } from './diagnostic-interval.mjs';

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${base}/host-20261020-r2`;
const packageName = 'com.pawmate.pawmate_mobile';
const component = `${packageName}/.MainActivity`;
const gateDirectory = 'docs/management/gates';
const raw = name => fs.readFileSync(path.join(ROOT, `${run}/${name}`), 'utf8');
function pinned(file, expected) {
  const actual = ref(file);
  assert.equal(actual.sha256, expected, `Pinned input changed: ${file}`);
  return actual;
}
const day121 = pinned(`${gateDirectory}/D121-EXIT-20261020.json`,
  'cdd344e70cb1f8f70b6654cc0d941be780b241045498e04cf1652a4970ab751f');
const day122 = pinned(`${gateDirectory}/D122-EXIT-20261020.json`,
  '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
const addendum = pinned(`${gateDirectory}/D122-HOST-CAPTURE-20261020-R2.json`,
  '70d90dee1ec23d536b26fc393238dfd563be57e3817a28e6e9d16896b3fc50d0');
const seal = pinned(`${run}/publication-seal.json`,
  '9e5a3e69774d8e4b5f8701ca831d0035e8e7812857ed46ff2189758d287d3eb8');
const sealed = read(seal.path).files;
const getSealed = name => {
  const actual = ref(`${run}/${name}`);
  const matches = sealed.filter(pin => pin.path === actual.path);
  assert.equal(matches.length, 1, `Missing/duplicate historical pin: ${name}`);
  assert.deepEqual(actual, matches[0]);
  return actual;
};
const commands = ['install', 'package-path', 'installed-hash', 'force-stop', 'launch', 'before-back', 'back', 'after-back', 'logcat'];
const captures = ['production-smoke.json', 'fixture-preflight.json', 'final-production-native.png', 'cleanup.json',
  ...commands.flatMap(cmd => ['result.json', 'stdout.log', 'stderr.log'].map(suffix => `final-${cmd}.${suffix}`))].map(getSealed);
const artifactManifest = read(day121.path).artifacts?.['acceptance-manifest.json'];
assert(artifactManifest, 'Day121 acceptance manifest pin required');
assert.deepEqual(ref(artifactManifest.path), artifactManifest);
const apk = read(artifactManifest.path).production_debug_apk;
assert.deepEqual(ref(apk.path), apk);
assert.deepEqual(read(`${run}/fixture-preflight.json`).installed_production, apk);
const baseline = read(`${base}/closure-20261020-r4/baseline.json`);
const liveSources = baseline.source.map(pin => ref(pin.path));
assert.equal(new Set(liveSources.map(x => x.path)).size, 852);
const source = fingerprint(liveSources);
assert.equal(source, '4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36');
assert.equal(read(addendum.path).source_fingerprint, source);

const receipts = commands.map(name => read(`${run}/final-${name}.result.json`));
const [install, appPath, hash, forceStop, launch, beforeBack, back, afterBack, logcat] = receipts;
let last = -Infinity;
for (const item of receipts) {
  const start = Date.parse(item.start), end = Date.parse(item.end);
  assert(item.exit_code === 0 && start >= last && end >= start, 'Invalid command interval or exit status');
  last = end;
}
const installPath = install.args.at(-1).replaceAll('\\', '/');
assert(installPath.endsWith(`/${apk.path}`));
assert.deepEqual(appPath.args, ['shell', 'pm', 'path', packageName]);
const match = /^package:(\/data\/app\/[^\r\n]+\/base\.apk)$/u.exec(raw('final-package-path.stdout.log').trim());
assert(match, 'Unique Android package path required');
assert.deepEqual(hash.args, ['shell', 'sha256sum', match[1]]);
assert.deepEqual(raw('final-installed-hash.stdout.log').trim().split(/\s+/u), [apk.sha256, match[1]]);
assert.deepEqual(forceStop.args, ['shell', 'am', 'force-stop', packageName]);
assert.deepEqual(launch.args, ['shell', 'am', 'start', '-W', '-n', component]);
const launchLines = raw('final-launch.stdout.log').trim().split(/\r?\n/u);
for (const line of ['Status: ok', 'LaunchState: COLD', `Activity: ${component}`]) assert(launchLines.includes(line), line);
const totalMs = Number(launchLines.find(line => line.startsWith('TotalTime: '))?.slice(11));
assert(Number.isSafeInteger(totalMs) && totalMs > 0 && totalMs <= Date.parse(launch.end) - Date.parse(launch.start));
assert.deepEqual(beforeBack.args, ['shell', 'dumpsys', 'activity', 'activities']);
assert.deepEqual(afterBack.args, beforeBack.args);
assert.match(raw('final-before-back.stdout.log'), /topResumedActivity=[^\r\n]* com\.pawmate\.pawmate_mobile\/\.MainActivity /u);
assert.deepEqual(back.args, ['shell', 'input', 'keyevent', 'KEYCODE_BACK']);
assert.match(raw('final-after-back.stdout.log'), /topResumedActivity=[^\r\n]* com\.google\.android\.apps\.nexuslauncher\/\.NexusLauncherActivity /u);
assert.deepEqual(logcat.args, ['logcat', '-d', '-v', 'threadtime']);
const cleanup = read(`${run}/cleanup.json`);
assert.equal(cleanup.decision, 'PASS');
for (const key of ['settings_restored_readback', 'serial_absent', 'owner_pid_absent', 'owned_ports_absent', 'avd_config_unchanged', 'shared_adb_retained']) assert.equal(cleanup[key], true);

// Ordering and elapsed milliseconds below are in the retained Android log's
// own clock. A timezone is not assumed and ring retention is not continuity.
const logText = raw('final-logcat.stdout.log');
const rows = parseDeviceLog(logText, {year: 2026, utcOffsetMinutes: 0});
const unique = (items, predicate, label) => {
  const hits = items.filter(predicate);
  assert.equal(hits.length, 1, `Expected exactly one ${label}`);
  return hits[0];
};
function scanRenderedColdLaunch(rows) {
  const displayTime = `+${Math.floor(totalMs / 1000)}s${totalMs % 1000}ms`;
  const shown = unique(rows, r => r.tag === 'ActivityTaskManager' && r.message === `Displayed ${component} for user 0: ${displayTime}`, 'cold render marker');
  const start = unique(rows, r => r.tag === 'ActivityTaskManager' && r.message.startsWith(`START u0 {flg=0x10000000 cmp=${component}}`) &&
    r.epoch >= shown.epoch - totalMs - 500 && r.line < shown.line, 'adjacent Android launch');
  const owner = unique(rows, r => r.tag === 'ActivityManager' && /^Start proc \d+:com\.pawmate\.pawmate_mobile\/u0a\d+ for next-top-activity /u.test(r.message) &&
    r.line > start.line && r.line < shown.line, 'app PID/UID owner');
  const [, pid, uid] = owner.message.match(/^Start proc (\d+):[^/]+\/(u0a\d+) /u);
  const app = Number(pid);
  const home = unique(rows, r => r.tag === 'TopTaskTracker' && r.message.includes('moved taskInfo to front') &&
    r.message.includes('cmp=com.google.android.apps.nexuslauncher/.NexusLauncherActivity') && r.line > shown.line && r.epoch < shown.epoch + 8000, 'launcher resumed after Back');
  const destroyed = unique(rows, r => r.pid === app && r.tag === 'FlutterGeolocator' && r.message === 'Destroyed location service.' &&
    r.line > home.line && r.epoch < home.epoch + 2000, 'same PID shutdown marker');
  const interval = rows.filter(r => r.line >= start.line && r.line <= destroyed.line);
  const fatal = /FATAL EXCEPTION|ANR in\b|Fatal signal|Unhandled Exception|PlatformException|EXCEPTION CAUGHT BY FLUTTER|Lost \d+ log messages|chatty.*expire/iu;
  assert(!interval.some(r => fatal.test(r.text) || r.priority === 'F' || (r.priority === 'E' && r.tag === 'flutter')), 'Fatal, ANR, Flutter error or log-loss marker');
  const appErrors = interval.filter(r => r.pid === app && r.priority === 'E');
  const [a, b, c, d] = appErrors;
  assert(appErrors.length === 4 && [a, b, c].every(r => r?.tag === 'FlutterSecureStorage' && r.tid === a.tid) &&
    a.message === 'Key mismatch detected during cipher initialization: Algorithm changed detected' &&
    b.message === 'This typically occurs after an algorithm change.' &&
    c.message === 'Stored key cannot be decrypted with current algorithm.' && d.tag === 'FlutterGeolocator' &&
    d.message === 'Geolocator position updates stopped' && home.line < d.line && d.line < destroyed.line,
  'Unexpected app errors in smoke interval');
  const secure = predicate => interval.filter(r => r.pid === app && r.tid === a.tid && r.tag === a.tag && predicate(r));
  const empty = unique(secure(r => r.line < a.line), r => r.message === 'No data found in EncryptedSharedPreferences.', 'empty smoke store');
  const successful = unique(secure(r => c.line < r.line && r.line < shown.line), r => r.message === 'Non-biometric migration completed successfully! Migrated 0 items.', 'same-thread recovery');
  const detached = unique(interval, r => r.pid === app && r.tid === d.tid && r.tag === d.tag &&
    r.message === 'Detaching Geolocator from activity' && home.line < r.line && r.line < d.line, 'geolocator activity detach');
  return {pid: app, uid_label: uid, start_line: start.line, start_proc_line: owner.line, displayed_line: shown.line,
    resume_launcher_line: home.line, teardown_line: destroyed.line, rows_scanned: interval.length,
    warnings: [{code: 'EMPTY_STORE_CIPHER_MIGRATION_SUCCEEDED', lines: [empty.line, a.line, b.line, c.line, successful.line]},
      {code: 'LOCATION_STOP_DURING_ACTIVITY_TEARDOWN', lines: [detached.line, d.line, destroyed.line]}]};
}
const diagnostic = scanRenderedColdLaunch(rows);
const mode = process.argv[2];
assert(['--verify', '--publish', '--negative-replay'].includes(mode));
if (mode === '--negative-replay') {
  assert.throws(() => scanRenderedColdLaunch(rows.filter(r => r.line !== diagnostic.start_proc_line)), /PID\/UID owner/u);
  assert.throws(() => scanRenderedColdLaunch(rows.filter(r => r.line !== diagnostic.resume_launcher_line)), /launcher resumed/u);
  assert.throws(() => scanRenderedColdLaunch(rows.filter(r => r.line !== diagnostic.warnings[0].lines.at(-1))), /same-thread recovery/u);
  assert.throws(() => scanRenderedColdLaunch(rows.map(r => r.line === diagnostic.displayed_line - 1 ?
    {...r, text: 'E AndroidRuntime: FATAL EXCEPTION: unrelated collector', pid: 6000} : r)), /Fatal/u);
  console.log('R77: 4 negative evidence replays rejected');
} else {
  const result = {at: new Date().toISOString(), decision: 'PASS_IMMUTABLE_PRODUCTION_COLD_LAUNCH_AND_OS_BACK_ONLY',
    day122: 'BLOCKED', day123: 'NOT_STARTED', run: 'host-20261020-r2', evidence_mode: 'REVALIDATED_HISTORICAL_DEVICE_EVIDENCE',
    current_source_count: liveSources.length, source_fingerprint: source, apk, installed_sha256: apk.sha256, total_ms: totalMs,
    diagnostics_scope: 'RETAINED_INTERVAL_SCAN_ONLY_NOT_CONTINUOUS_RECORDING', diagnostic,
    cleanup: 'HISTORICAL_RECONCILED_PASS', native_boots_this_run: 0, talkback_acceptance: false,
    inputs: [day121, artifactManifest, day122, addendum, seal, ...captures]};
  if (mode === '--publish') {
    const file = `${base}/production-smoke-reconciliation-r77-20261118.json`;
    fs.writeFileSync(path.join(ROOT, file), JSON.stringify(result, null, 2) + '\n', {flag: 'wx'});
    assert.deepEqual(read(file), result);
    console.log(JSON.stringify(ref(file)));
  }
  console.log(JSON.stringify({decision: result.decision, source_count: liveSources.length, total_ms: totalMs, diagnostic}));
}
