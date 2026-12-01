import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
import {parsePermissionServiceTrace} from './permission-service-recovery-proof.mjs';

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${base}/closure-20261118-r47`;
const pub = `${base}/publication-20261118-r47-terminal`;
const at = name => `${run}/${name}`;
const local = name => read(at(name + '.json'));
const exists = name => fs.existsSync(path.join(ROOT, at(name)));
const raw = name => fs.readFileSync(path.join(ROOT, at(name)), 'utf8');
const pin = item => {
  const current = ref(item.path);
  assert.equal(current.sha256,item.sha256,`SHA drift: ${item.path}`);
  assert.equal(current.bytes,item.bytes,`Byte drift: ${item.path}`);
};
const capture = (name, value) => fs.writeFileSync(path.join(ROOT, pub, name + '.json'), JSON.stringify(value, null, 2) + '\n', {flag:'wx'});
assert(!fs.existsSync(path.join(ROOT, pub)), 'R47 already sealed');
const c = local('contract');
const result = local('runtime-result');
assert.equal(c.case_id, 'D122-PERM-04');
assert.equal(result.case_id, c.case_id);
const journal = local('commands');
const source = read(`${base}/closure-20261020-r4/baseline.json`).source;
const build = read(`${base}/closure-20261110-r28/build-inputs.json`).files;
assert.equal(source.length, 852);
assert.equal(build.length, 233);
for (const item of [...source, ...build.map(x => x.pin), ...c.runner_sources,
  c.qa_apk,c.original_gate,c.avd,c.launcher,c.r44_publication,c.r46_publication]) pin(item);
const inventory = execFileSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',
  ['devices', '-l'], {encoding:'utf8',timeout:5000,windowsHide:true});
const diagnostics = exists('case-logcat.log') ? raw('case-logcat.log') : '';
const severe = diagnostics.split(/\r?\n/).filter(line => /FATAL EXCEPTION|ANR in\b|Unhandled Exception|EXCEPTION CAUGHT BY|Unhandled platform message|PlatformException/.test(line));
const cleanup = {verdict:'INCONCLUSIVE', serial_absent:!/^emulator-5556\s/m.test(inventory),
  original_gate_unchanged:true, original_avd_config_unchanged:true, errors:result.cleanup_errors};
if (exists('owned-stop.json') && exists('restore-observation.json')) {
  const stop = local('owned-stop'), before = local('device-before'), after = local('device-after');
  const restore = local('restore-observation');
  assert(cleanup.serial_absent && stop.serial_absent && stop.owner_absent && stop.ports_absent);
  assert.equal(stop.config_hash_after, c.avd.sha256);
  assert.equal(before.packages, '');
  if (restore.restored && !result.cleanup_errors.length) {
    assert.equal(stop.decision, 'PASS');
    assert.equal(restore.consecutive_matches, 2);
    assert.deepEqual(after,before);
    assert.equal(restore.samples.slice(-2).length,2);
    for (const sample of restore.samples.slice(-2)) {
      assert(sample.elapsed_ms < 12000);
      assert.deepEqual(sample.state,before);
      assert.deepEqual(sample.differences,[]);
    }
    cleanup.verdict = 'PASS';
  } else cleanup.verdict = 'FAIL';
}
const acceptance = {verdict:'NOT_ACCEPTED', case_id:c.case_id, full_day122:false, talkback:false,
  day123:'NOT_STARTED', failure:result.failure, severe_match_count:severe.length, evidence_scope:'LOCAL_ONLY'};
if (cleanup.verdict === 'PASS' && result.verdict === 'ORACLES_OBSERVED_REVIEW_REQUIRED' && process.argv[2]) {
  assert(!result.failure && diagnostics && severe.length === 0);
  assert.equal(local('installed').sha256,c.qa_apk.sha256);
  const offline = local('offline-before-install'), admission = local('offline-admission');
  assert(offline.ready && offline.wifi === '0' && offline.airplane === '1' && offline.network_default === 'none');
  assert(admission.accepted && admission.consecutive_ready === 2);
  const commands = journal.map(j => j.args.slice(2).join(' '));
  assert.equal(journal.filter(j => j.args[2] === 'install').length,1);
  const pkg = 'com.pawmate.pawmate_mobile';
  assert.equal(commands.filter(x => x === `shell am start -W -n ${pkg}/.MainActivity`).length,2);
  assert.equal(commands.filter(x => x === `shell am force-stop ${pkg}`).length,1);
  assert.equal(commands.filter(x => x === `shell am start -W -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:${pkg}`).length,1);
  assert(!commands.some(x => /^shell pm (clear|grant|revoke)\b/.test(x)));
  const injection = local('gps-injection');
  assert.equal(injection.reply,'OK');
  assert.deepEqual(injection.fixture,[10.7769,106.7009]);
  assert.equal(commands.filter(x => x === 'emu geo fix 106.7009 10.7769').length,1);
  const oracle = result.oracles;
  const old = local('launcher-pid').pid, launched = local('launcher-relaunched-pid'), pid = launched.pid;
  assert(old === launched.previous_pid && old !== pid && old === oracle.old_pid && pid === oracle.new_pid);
  assert(oracle.no_confirmation_before_tap);
  const oldEvents = parsePermissionServiceTrace(diagnostics,old);
  assert.deepEqual(oldEvents.map(x => x.event),['PHASE','PHASE','ERROR']);
  assert.deepEqual(oldEvents.at(-1).data,{request:1,kind:'permissionDenied'});
  const newEvents = parsePermissionServiceTrace(diagnostics,pid);
  assert.deepEqual(newEvents.map(x => x.event),['PHASE','PHASE','GPS','CONFIRMED']);
  assert.deepEqual(newEvents.slice(0,2).map(x => x.data),[{request:1,phase:'checkingService'},{request:1,phase:'acquiringPosition'}]);
  const gps = newEvents[2].data, confirmed = newEvents[3].data;
  assert.equal(gps.request,1);
  assert(Number.isFinite(gps.acquisition_ms) && gps.acquisition_ms >= 0 && gps.acquisition_ms <= 8000);
  for (const [axis, value] of Object.entries({latitude:10.7769, longitude:106.7009})) {
    assert(Number.isFinite(gps[axis]) && Math.abs(gps[axis]-value) <= 0.001);
    assert(Number.isFinite(confirmed[axis]) && Math.abs(confirmed[axis]-gps[axis]) <= 0.000001);
  }
  assert.deepEqual(parsePermissionServiceTrace(raw('before-gps-confirm.log'),pid).map(x => x.event),['PHASE','PHASE','GPS']);
  for (const name of ['ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION']) {
    assert(oracle.permissions_before[name].granted === false && oracle.permissions_denied[name].granted === false);
    assert.match(oracle.permissions_denied[name].flags,/\bUSER_SET\b/);
    assert(!/\bUSER_FIXED\b/.test(oracle.permissions_denied[name].flags));
    assert(oracle.permissions_granted_through_settings[name].granted === true && oracle.permissions_retained[name].granted === true);
  }
  const review = read(process.argv[2]);
  assert(review.reviewer && review.case_id === c.case_id && review.decision === 'PASS_NATIVE_PERMISSION_CASE_ONLY');
  const targets = ['system-deny','settings-app','settings-permissions','settings-location'].map(x => local(x+'-target'));
  const owners = ['com.android.settings','com.android.permissioncontroller','com.google.android.permissioncontroller'];
  assert(targets.every(x => owners.includes(x.owner)));
  assert.match(targets[0].resource_id,/permission_deny_button$/);
  assert.deepEqual(targets.slice(1).map(x => x.label),['Permissions','Location','Allow only while using the app']);
  let previousTap = 0;
  for (const t of targets) {
    const bounds = /^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$/.exec(t.bounds);
    assert(bounds);
    const center = [(Number(bounds[1])+Number(bounds[3]))/2,(Number(bounds[2])+Number(bounds[4]))/2];
    const taps = journal.filter(j => j.args.slice(0,5).join(' ') === '-s emulator-5556 shell input tap' &&
      Date.parse(j.started_at) >= Date.parse(t.at) &&
      center.every((value,i) => Math.abs(value-Number(j.args[i+5])) <= 0.5));
    assert.equal(taps.length,1);
    assert(taps[0].exit_code === 0 && Date.parse(taps[0].started_at) > previousTap);
    previousTap = Date.parse(taps[0].started_at);
  }
  for (const name of [...targets.map(x=>x.checkpoint),'picker-denied','settings-granted','launcher-relaunched','recovery-selected','launcher-gps-confirmed']) {
    for (const ext of ['png','xml']) {
      const item = review.reviewed_files.find(x => x.path === at(`${name}.${ext}`));
      assert(item, `Missing visual checkpoint ${name}.${ext}`);
      pin(item);
    }
  }
  Object.assign(acceptance,{verdict:'PASS_NATIVE_PERMISSION_CASE_ONLY',proof:{old,pid,gps,confirmed,settings_foreground_regrant:true},visual_review:ref(process.argv[2])});
}
const files = fs.readdirSync(path.join(ROOT,run),{withFileTypes:true}).filter(x => x.isFile())
  .sort((a,b) => a.name.localeCompare(b.name)).map(x => ref(at(x.name)));
acceptance.raw_pii_scan_candidate_files = files.filter(f => /\.(?:xml|log|txt|json)$/.test(f.path))
  .filter(f => /(?:eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}|[\w.+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\bBearer\s+[A-Za-z0-9_-]{20,})/i.test(
    fs.readFileSync(path.join(ROOT,f.path),'utf8'))).map(f => f.path);
for (const f of files) pin(f);
fs.mkdirSync(path.join(ROOT,pub));
capture('acceptance-validation',acceptance);
capture('cleanup-provenance-validation',cleanup);
capture('manifest',{run:c.run,case_id:c.case_id,verdict:acceptance.verdict,files:[...files,
  ref(`${pub}/acceptance-validation.json`),ref(`${pub}/cleanup-provenance-validation.json`),
  ...(acceptance.visual_review ? [acceptance.visual_review] : [])]});
console.log(JSON.stringify({acceptance:acceptance.verdict,cleanup:cleanup.verdict,manifest:ref(`${pub}/manifest.json`)}));
process.exitCode = acceptance.verdict === 'PASS_NATIVE_PERMISSION_CASE_ONLY' && cleanup.verdict === 'PASS' ? 0 : 1;
