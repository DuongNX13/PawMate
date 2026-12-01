import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
import {parsePermissionServiceTrace, validatePermissionServiceRecovery} from './permission-service-recovery-proof.mjs';

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${base}/closure-20261118-r48`;
const pub = `${base}/publication-20261118-r48-terminal`;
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
assert(!fs.existsSync(path.join(ROOT, pub)), 'R48 already sealed');
const c = local('contract');
const result = local('runtime-result');
assert.equal(c.case_id, 'D122-PERM-05');
assert.equal(result.case_id, c.case_id);
const journal = local('commands');
const source = read(`${base}/closure-20261020-r4/baseline.json`).source;
const build = read(`${base}/closure-20261110-r28/build-inputs.json`).files;
assert.equal(source.length, 852);
assert.equal(build.length, 233);
for (const item of [...source, ...build.map(x => x.pin), ...c.runner_sources,
  c.qa_apk,c.original_gate,c.avd,c.launcher,c.r46_publication,c.r46_replay,c.r47_publication]) pin(item);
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
const offObservation = exists('off-outcome.json') ? local('off-outcome') : null;
const acceptance = {off_observation:offObservation, verdict:'NOT_ACCEPTED', case_id:c.case_id, full_day122:false, talkback:false,
  day123:'NOT_STARTED', failure:result.failure, severe_match_count:severe.length, evidence_scope:'LOCAL_ONLY'};
if (cleanup.verdict === 'PASS' && result.verdict === 'ORACLES_OBSERVED_REVIEW_REQUIRED' && process.argv[2]) {
  assert(!result.failure && diagnostics && severe.length === 0);
  assert.equal(local('installed').sha256,c.qa_apk.sha256);
  const offline = local('offline-before-install'), admission = local('offline-admission');
  assert(offline.ready && offline.wifi === '0' && offline.airplane === '1' && offline.network_default === 'none');
  assert(admission.accepted && admission.consecutive_ready === 2);
  const commands = journal.map(j => j.args.slice(2).join(' '));
  assert.equal(journal.filter(j => j.args[2] === 'install').length,1);
  assert.equal(commands.filter(x => x.startsWith('shell am start ')).length,1);
  assert(!commands.some(x => /^shell (pm clear|am force-stop)\b/.test(x)));
  const off = local('service-off'), on = local('service-on'), injection = local('gps-injection');
  assert(off.expected === 'false' && off.observed === 'false' && on.expected === 'true' && on.observed === 'true');
  assert(Date.parse(off.at) < Date.parse(on.at) && Date.parse(on.at) < Date.parse(injection.at));
  assert.equal(injection.reply,'OK');
  assert.deepEqual(injection.fixture,[10.7769,106.7009]);
  assert.equal(commands.filter(x => x === 'emu geo fix 106.7009 10.7769').length,1);
  assert(offObservation?.acceptance_branch_ready && offObservation.classification === 'EXPECTED_OFF_ERROR');
  assert.equal(offObservation.pid, local('launcher-pid').pid);
  assert.deepEqual(offObservation.trace.map(x => x.event),['PHASE','ERROR']);
  assert.deepEqual(offObservation.trace[0].data,{request:1,phase:'checkingService'});
  assert.deepEqual(offObservation.trace[1].data,{request:1,kind:'serviceDisabled'});
  const cold = ['cold-off-first','cold-off-second','pre-action-off','post-action-off'].map(local);
  assert(cold.every(x => x.location_enabled === 'false' && x.providers_disabled === true));
  const uptimes = cold.map(x => Number(x.uptime.split(' ')[0]));
  assert(uptimes.every((value,i) => Number.isFinite(value) && value > (i ? uptimes[i-1] : 0)));
  assert(uptimes[1]-uptimes[0] >= 1);
  const firstLaunchIdx = commands.findIndex(x => x.startsWith('shell am start '));
  const offIdx = commands.findIndex(x => x === 'shell cmd location set-location-enabled false');
  assert(offIdx >= 0 && firstLaunchIdx > offIdx);
  assert.equal(commands.slice(offIdx,firstLaunchIdx).filter(x => x === 'shell dumpsys location').length,2);
  const oracle = result.oracles;
  assert(oracle.blank_fields && oracle.same_pid && oracle.no_confirmation_before_tap);
  const pid = local('launcher-pid').pid;
  const proof = validatePermissionServiceRecovery({log:diagnostics,pid,
    manual:{latitude:10.55,longitude:106.55},injected:{latitude:10.7769,longitude:106.7009}});
  const eventsBefore = name => parsePermissionServiceTrace(raw(name + '.log'),pid).map(x => x.event);
  assert.deepEqual(eventsBefore('before-manual-confirm'),['PHASE','ERROR']);
  assert.deepEqual(eventsBefore('before-gps-confirm'),['PHASE','ERROR','CONFIRMED','PHASE','PHASE','GPS']);
  const review = read(process.argv[2]);
  assert(review.reviewer && review.case_id === c.case_id && review.decision === 'PASS_NATIVE_PERMISSION_CASE_ONLY');
  const checkpoints = local('checkpoints');
  const blank = checkpoints.filter(x => x.name === 'picker-service-off' || /^manual-scroll-\d+$/.test(x.name)).at(-1);
  assert(blank && blank.name === review.blank_checkpoint);
  const recovered = checkpoints.filter(x => x.name === 'recovery-selected' ||
    /^recovery-selected-state-scroll-\d+$/.test(x.name)).at(-1);
  assert(recovered);
  for (const name of new Set(['picker-service-off',blank.name,'manual-keyboard-closed','manual-applied',
    'launcher-manual-confirmed','recovery-selected',recovered.name,'launcher-gps-confirmed'])) {
    for (const ext of ['png','xml']) {
      const item = review.reviewed_files.find(x => x.path === at(`${name}.${ext}`));
      assert(item, `Missing visual checkpoint ${name}.${ext}`);
      pin(item);
    }
  }
  Object.assign(acceptance,{verdict:'PASS_NATIVE_PERMISSION_CASE_ONLY',proof,visual_review:ref(process.argv[2])});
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
  ...(acceptance.visual_review ? [acceptance.visual_review] : []),
  ref('scripts/qa/day122-closure/seal-permission-r48.mjs')]});
console.log(JSON.stringify({acceptance:acceptance.verdict,cleanup:cleanup.verdict,manifest:ref(`${pub}/manifest.json`)}));
process.exitCode = acceptance.verdict === 'PASS_NATIVE_PERMISSION_CASE_ONLY' && cleanup.verdict === 'PASS' ? 0 : 1;
