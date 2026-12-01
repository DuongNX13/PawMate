import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const runName = process.argv[2] ?? 'r40';
assert(['r40','r41'].includes(runName), 'Unknown grant proof run');
const run = `${base}/closure-20261111-${runName}`;
const pub = `${base}/publication-20261111-${runName}-terminal`;
const adb = 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const pkg = 'com.pawmate.pawmate_mobile';
const rp = name => `${run}/${name}`;
const exists = name => fs.existsSync(path.join(ROOT, rp(name)));
const load = name => exists(name) ? read(rp(name)) : null;
const raw = name => exists(name) ? fs.readFileSync(path.join(ROOT, rp(name)), 'utf8') : '';
const list = dir => fs.readdirSync(path.join(ROOT, dir), {withFileTypes:true})
  .filter(e => e.isFile()).map(e => ref(`${dir}/${e.name}`));
const pin = p => {
  const actual = ref(p.path);
  assert.equal(actual.bytes, p.bytes, `Byte drift: ${p.path}`);
  assert.equal(actual.sha256, p.sha256, `Hash drift: ${p.path}`);
};
const write = (name, data) => fs.writeFileSync(path.join(ROOT, pub, name),
  JSON.stringify(data, null, 2) + '\n', {flag:'wx'});

assert(!fs.existsSync(path.join(ROOT, pub)), 'Publication already exists');
const contract = load('contract.json');
const runtime = load('runtime-result.json');
const pre = load('source-preflight.json');
const stop = load('owned-stop.json');
const installed = load('installed.json');
const pid = load('launcher-pid.json')?.pid;
const journal = load('commands.json');
assert(runtime && journal, 'Missing terminal runner receipts');
assert.equal(runtime.case_id, 'D122-PERM-01');
assert.equal(contract.case_id, runtime.case_id);
assert.equal(runtime.apk_sha256, contract.qa_apk.sha256);
for (const p of [pre.source_baseline,pre.build_inputs,contract.original_gate,contract.avd,
  contract.qa_apk,contract.r39_publication,contract.r37_publication,
  ...(runName === 'r41' ? [contract.r40_publication] : []),...contract.runner_sources]) pin(p);
const source = read(pre.source_baseline.path).source;
const build = read(pre.build_inputs.path).files;
assert.equal(source.length, 852);
assert.equal(build.length, 233);
for (const p of [...source,...build.map(f => f.pin)]) pin(p);

const matchesCommand = (j, ...args) => j.args.join(' ') === ['-s','emulator-5556',...args].join(' ');
const inventory = execFileSync(adb, ['devices','-l'], {encoding:'utf8',windowsHide:true,timeout:5000});
const serialAbsent = !/^emulator-5556\s/m.test(inventory);
const before = load('device-before.json');
const after = load('device-after.json');
const restore = load('restore-observation.json');
const cleanupFailures = [...runtime.cleanup_errors];
try {
  assert(stop?.decision === 'PASS' && stop.serial_absent && stop.owner_absent && stop.ports_absent && serialAbsent,
    'Owned emulator stop not proven');
  assert.equal(stop.config_hash_after, contract.avd.sha256);
  assert(before && after && before.packages === '', 'Missing or non-empty app baseline');
  assert.deepEqual(after, before);
  assert(restore?.restored === true && restore.consecutive_matches === 2, 'Two complete readbacks required');
  assert(restore.samples.length >= 2 && restore.samples.length <= 8);
  for (const sample of restore.samples.slice(-2)) {
    assert(sample.elapsed_ms < 12000);
    assert.deepEqual(sample.state, before);
    assert.deepEqual(sample.differences, []);
  }
  if (installed) assert(journal.some(j => matchesCommand(j, 'uninstall', pkg) && j.exit_code === 0), 'Uninstall missing');
} catch (err) { cleanupFailures.push(err.message); }

const logs = raw('case-logcat.log');
const severe = logs.split(/\r?\n/).filter(line =>
  /FATAL EXCEPTION|ANR in\b|Unhandled Exception|EXCEPTION CAUGHT BY|Unhandled platform message|PlatformException/.test(line));
const trace = log => [...log.matchAll(new RegExp(
  `^\\d{2}-\\d{2} \\S+\\s+${pid}\\s+\\d+\\s+I\\s+flutter\\s*:\\s+D122_PERMISSION_([A-Z]+) (\\{[^\\r\\n]+\\})\\r?$`, 'gm'
))].map(([,type,payload]) => ({type,data:JSON.parse(payload)}));
const stamps = (entries, expected) => assert.deepEqual(entries.map(e => e.type), expected);
const fixture = ({request,latitude,longitude,acquisition_ms}) => {
  assert([latitude,longitude,acquisition_ms].every(Number.isFinite));
  assert(request === 1 && acquisition_ms >= 0 && acquisition_ms <= 8000);
  assert(Math.abs(latitude - 10.7769) <= 0.001 && Math.abs(longitude - 106.7009) <= 0.001);
};
const reviewPath = process.argv[3];
let acceptanceFailure = runtime.failure?.message ?? null;
let review = null;
let proof = null;
if (!acceptanceFailure) {
  try {
    assert.equal(cleanupFailures.length, 0, 'Cleanup is not proven');
    assert.equal(runtime.verdict, 'ORACLES_OBSERVED_REVIEW_REQUIRED');
    assert(Number.isInteger(pid) && logs && installed?.sha256 === contract.qa_apk.sha256);
    assert.equal(severe.length, 0, 'Fatal/ANR/platform error scan requires review');
    const off = load('offline-admission.json');
    const offInstall = load('offline-before-install.json');
    assert(off?.accepted && off.consecutive_ready === 2 && offInstall?.ready);
    assert(offInstall.network_default === 'none' && offInstall.wifi === '0' && offInstall.airplane === '1');
    const oracles = runtime.oracles;
    assert(oracles.no_confirmation_before_tap);
    assert(Object.values(oracles.permissions_before).length === 2 &&
      Object.values(oracles.permissions_before).every(v => !v.granted && !/USER_(SET|FIXED)/.test(v.flags)));
    assert(Object.values(oracles.permissions_after_grant).length === 2 &&
      Object.values(oracles.permissions_after_grant).every(v => v.granted && !/USER_FIXED/.test(v.flags)));
    const grant = load('grant-target.json');
    assert(grant.precise_checked && ['com.android.permissioncontroller','com.google.android.permissioncontroller'].includes(grant.package));
    assert(/^com\.(?:google\.)?android\.permissioncontroller:id\/permission_allow_foreground_only_button$/.test(grant.resource_id));
    const box = /^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$/.exec(grant.bounds);
    assert(box);
    const centers = [(+box[1] + +box[3]) / 2, (+box[2] + +box[4]) / 2];
    const taps = journal.filter(j => j.args.slice(0,5).join(' ') === '-s emulator-5556 shell input tap' &&
      centers.every((xy,i) => Math.abs(xy - Number(j.args[5+i])) <= 0.5) &&
      Date.parse(j.started_at) >= Date.parse(grant.at));
    assert(taps.length === 1 && taps[0].exit_code === 0);
    const injections = journal.filter(j => j.args.slice(0,5).join(' ') === '-s emulator-5556 emu geo fix');
    assert.equal(injections.length, 1);
    const inject = injections[0];
    assert(matchesCommand(inject,'emu','geo','fix','106.7009','10.7769') && inject.exit_code === 0);
    assert(Date.parse(taps[0].finished_at) <= Date.parse(inject.started_at));
    assert.equal(load('gps-injection.json').reply, 'OK');
    const acquiring = trace(raw('acquiring.log'));
    stamps(acquiring, ['PHASE','PHASE','PHASE']);
    assert.deepEqual(acquiring.map(e => e.data.phase), ['checkingService','awaitingPermission','acquiringPosition']);
    assert(acquiring.every(e => e.data.request === 1));
    const pending = trace(raw('before-confirm.log'));
    stamps(pending, ['PHASE','PHASE','PHASE','GPS']);
    const events = trace(logs);
    stamps(events, ['PHASE','PHASE','PHASE','GPS','CONFIRMED']);
    assert.deepEqual(events.slice(0,-1), pending);
    assert.deepEqual(events[3].data, oracles.gps);
    fixture(oracles.gps);
    for (const axis of ['latitude','longitude']) {
      assert(Math.abs(events[4].data[axis] - events[3].data[axis]) <= 0.000001);
    }
    assert(reviewPath, 'Visual review missing');
    review = read(reviewPath);
    assert(review.case_id === runtime.case_id && review.reviewer && review.controller_precise && review.gps_selected && review.launcher_confirmed);
    for (const name of [grant.checkpoint, review.selected_checkpoint, 'launcher-confirmed']) {
      assert(load('checkpoints.json').some(c => c.name === name), `Unknown checkpoint: ${name}`);
      for (const ext of ['png','xml']) assert(review.files.some(f => f.path === rp(`${name}.${ext}`)));
    }
    review.files.forEach(pin);
    proof = {fixture:oracles.gps,launcher_result:oracles.launcher_result,controller:grant.package,review:ref(reviewPath)};
  } catch (err) { acceptanceFailure = err.message; }
}

const rawFiles = list(run);
const sensitiveCandidates = rawFiles.filter(f => /\.(xml|txt|log|json)$/.test(f.path) &&
  /(?:eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}|[\w.+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\bBearer\s+[A-Za-z0-9_-]{20,})/i
    .test(fs.readFileSync(path.join(ROOT,f.path),'utf8'))).map(f => f.path);
rawFiles.forEach(pin);
const cleanup = cleanupFailures.length ? 'FAIL' : 'PASS';
const decision = proof ? 'PASS_NATIVE_PERMISSION_CASE_ONLY' : 'NOT_ACCEPTED';
fs.mkdirSync(path.join(ROOT,pub));
write('cleanup-provenance-validation.json',{verdict:cleanup,failures:cleanupFailures,serialAbsent,source_files:source.length,build_inputs:build.length,original_gate_unchanged:true});
write('acceptance-validation.json',{case_id:runtime.case_id,verdict:decision,failure:acceptanceFailure,proof,
  severe_matches:logs ? severe.length : null,raw_pii_scan_candidate_files:sensitiveCandidates,evidence_scope:'LOCAL_ONLY',full_day122:false,talkback:false,day123:'NOT_STARTED'});
const files = [...rawFiles,...list(pub),...(proof ? [proof.review] : [])];
files.forEach(pin);
write('manifest.json',{run,case_id:runtime.case_id,decision,files});
console.log(JSON.stringify({decision,cleanup,acceptanceFailure,manifest:ref(`${pub}/manifest.json`)}));
if (!proof) process.exitCode = 1;
