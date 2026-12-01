import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { ROOT, read, ref } from '../day113/reconcile.mjs';
import { validateClosureCheckpoint } from './checkpoint.mjs';
import { androidMetrics } from './native-metrics.mjs';
import { collectCheckpoints, stopOwnedProcess } from './process-lifecycle.mjs';
import { boundedStep, finalizeRuntime } from './runtime-guards.mjs';
import { pendingPath, readPetEditPending } from './pet-edit-pending.mjs';
import { awaitLogStream, inspectProbeLog, markerMatches, probeFailure } from './pet-edit-log.mjs';
import { alias, driver, evidence as buildRoot, flutter, run as baseRun, target, verifyPins } from './pet-edit-build.mjs';

assert.equal(process.argv[2], '--fresh-clone', 'An admitted config-only clone is required');
const run = baseRun + '-c1', evidence = buildRoot + '-c1', out = path.join(ROOT, evidence);
const write = (name, data) => saveRaw(name, JSON.stringify(data, null, 2) + '\n');

const serial = 'emulator-5556', pkg = 'com.pawmate.pawmate_mobile';
const adb = 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const bridge = 'files/day122-pet-edit';
const id = 'ANDROID-STRESS-PetEdit', nameKey = 'pet-form-name-field';
const stages = ['before-ime', 'ime-initial', 'ime-centered', 'ime-leading', 'ime-after-drag', 'ime-closed'];

function adbCall(args, timeout = 10000) {
  return execFileSync(adb, ['-s', serial, ...args], {timeout, windowsHide: true,
    maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe']});
}
const shell = command => adbCall(['shell', command]).toString('utf8').trim();
function saveRaw(name, bytes) {
  fs.writeFileSync(path.join(out, name), bytes, {flag: 'wx'});
}
function deliver(name) {
  assert.match(name, /^(?:identity|ack-\d+)\.json$/u);
  const temporary = '/data/local/tmp/d122-pet-edit-' + name;
  adbCall(['push', path.join(out, name), temporary], 15000);
  try {
    shell(`chmod 644 ${temporary} && run-as ${pkg} cp ${temporary} ${bridge}/transfer.tmp && run-as ${pkg} mv ${bridge}/transfer.tmp ${bridge}/${name}`);
  } finally {
    shell('rm ' + temporary);
  }
}
function processOwner(pid) {
  assert(Number.isSafeInteger(pid) && pid > 0);
  const script = `$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}'; if($p){[pscustomobject]@{pid=$p.ProcessId;started=$p.CreationDate.ToUniversalTime().ToString('o');executable=$p.ExecutablePath;command=$p.CommandLine}|ConvertTo-Json -Compress}`;
  const raw = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script],
    {timeout:5000, encoding:'utf8', windowsHide:true}).trim();
  return raw ? JSON.parse(raw) : null;
}
function deviceMetrics() {
  return {window: shell('dumpsys window'), size: shell('wm size'), density: shell('wm density')};
}
function pending() {
  return readPetEditPending(() => shell(`run-as ${pkg} cat ${pendingPath}`));
}
function validateFrame(packet, before, after, png, sequence, identity, started) {
  const metrics = [before, after].map(value => androidMetrics({...value, packageName: pkg}));
  assert.deepEqual(metrics[0], metrics[1], 'Display changed across capture');
  assert.deepEqual(metrics[0].physical, packet.physical);
  assert.equal(metrics[0].dpr, packet.dpr);
  assert.equal(packet.input_scope, 'WIDGET_AND_SYSTEM_IME_NOT_TALKBACK');
  assert.equal(packet.sequence, sequence);
  const stage = stages[sequence - 1];
  validateClosureCheckpoint(packet, {...identity, screen: 'CreatePetScreen', stage,
    width: 320, height: 568, font_scale: 2, not_before: started,
    required_keys: [nameKey, 'pet-form-save-button']}, png);
  const ime = metrics[0].view_insets[3] / packet.dpr;
  assert(Math.abs(ime - packet.native_ime_bottom) < 1, 'Flutter and Android IME insets differ');
  if (['before-ime', 'ime-closed', 'ime-initial'].includes(stage)) {
    assert.equal(ime > 0, stage === 'ime-initial', 'Wrong system IME state');
  }
  assert.equal(packet.diagnostic_only, true);
  for (const key of ['field', 'viewport', 'editable', 'update_cta']) {
    assert.equal(packet.geometry[key].length, 4);
    assert(packet.geometry[key].every(Number.isFinite), key);
  }
  return metrics;
}

function openDeviceLog() {
  const file = path.join(out, 'logcat.txt'), err = path.join(out, 'logcat.stderr.log');
  const stdout = fs.openSync(file, 'wx'), stderr = fs.openSync(err, 'wx');
  const child = spawn(adb, ['-s', serial, 'logcat', '-b', 'all', '-v', 'epoch', '-T', '1'],
    {windowsHide: true, stdio: ['ignore', stdout, stderr]});
  fs.closeSync(stdout);
  fs.closeSync(stderr);
  let ended = false, error = null;
  child.once('error', e => {error = e.message;});
  const done = new Promise(resolve => child.once('close', (status, signal) => {
    ended = true; resolve({status, signal, error});
  }));
  function readLog() {
    assert(fs.statSync(file).size <= 64 * 1024 * 1024, 'Diagnostic stream size exceeded');
    return fs.readFileSync(file, 'utf8');
  }
  return {
    ready: () => awaitLogStream({read:readLog, running:() => !ended && !error}),
    async mark(phase) {
      assert(!ended && !error, 'Logcat stopped before marker');
      shell('log -p i -t D122_PET_EDIT ' + phase + '_' + run);
      const deviceLog = adbCall(['shell', 'logcat', '-d', '-b', 'all', '-v', 'epoch', 'D122_PET_EDIT:V', '*:S']);
      const onDevice = markerMatches(deviceLog.toString('utf8'), phase, run);
      const deadline = performance.now() + 5000;
      let streamed = [];
      do {
        streamed = markerMatches(readLog(), phase, run);
        if (streamed.length || ended || error) break;
        await new Promise(resolve => setTimeout(resolve, 100));
      } while (performance.now() < deadline);
      write('marker-' + phase + '.json', {phase, run, on_device:onDevice, live_stream:streamed});
      assert.equal(onDevice.length, 1, 'Expected one ' + phase + ' in the Android log buffer');
      assert.deepEqual(streamed, onDevice, 'Live stream differs from the Android ' + phase + ' marker');
    },
    async stop() {
      if (ended) {
        const status = await done;
        throw Error('Unexpected logcat termination: ' + JSON.stringify(status));
      }
      assert(child.kill(), 'Could not stop owned logcat child');
      const status = await boundedStep(() => done, 6000);
      assert(!status.error && (status.signal !== null || status.status === 0), 'Logcat failed');
      assert.equal(fs.statSync(err).size, 0, 'Logcat stderr requires triage');
      return status;
    },
    readLog,
  };
}

async function main() {
  const fingerprint = verifyPins();
  const build = read(buildRoot + '/apk.json'), boot = read(evidence + '/boot-ready.json');
  assert.equal(read(evidence + '/offline.json').accepted, true);
  assert.equal(build.source_fingerprint, fingerprint);
  assert.deepEqual(ref(build.apk.path), build.apk);
  assert.deepEqual(ref(build.source_copy.path), build.source_copy);
  for (const pin of read(build.source_copy.path).inputs) assert.deepEqual(ref(pin.path), pin);
  assert.equal(boot.serial, serial);
  assert.equal(shell('getprop sys.boot_completed'), '1');
  assert.equal(shell('getprop ro.build.version.sdk'), '35');
  assert.equal(shell('settings get secure accessibility_enabled'), '0');
  assert.equal(shell('settings get system font_scale'), '2.0');
  const apk = path.resolve(ROOT, build.apk.path);
  assert.match(adbCall(['install', apk], 120000).toString('utf8'), /Success/u);
  const installedPath = shell('pm path ' + pkg).match(/^package:(\/data\/app\/[^\s]+\/base\.apk)$/u)?.[1];
  assert(installedPath, 'Expected one installed APK');
  const sha = shell('sha256sum ' + installedPath).split(/\s+/u)[0];
  assert.equal(sha, build.apk.sha256, 'Installed APK differs');
  shell(`run-as ${pkg} mkdir -p ${bridge}`);
  assert.equal(shell(`run-as ${pkg} ls ${bridge}`), '', 'Bridge is not fresh');
  const identity = {run, id, apk_sha256: sha, source_fingerprint: fingerprint};
  write('identity.json', identity);
  deliver('identity.json');
  const started = new Date().toISOString();
  const shortApk = 'D:/mp/PawMate/' + build.apk.path;
  assert.equal(fs.realpathSync.native(shortApk), fs.realpathSync.native(apk));
  const args = ['drive', '--no-pub', '--driver=' + driver, '--target=' + target,
    '--use-application-binary=' + shortApk, '-d', serial];
  assert(args.every(arg => /^[\w.\/=:-]+$/u.test(arg)));
  write('dispatch.json', {identity, args, started, expected_stages: stages, installed_path: installedPath});
  const log = openDeviceLog();
  try {
    await log.ready();
    await log.mark('BEGIN');
  } catch (error) {
    try { await log.stop(); } catch { /* retain initial marker failure */ }
    write('log-admission-failure.json', {failure: error.message});
    throw error;
  }
  const stdOut = fs.openSync(path.join(out, 'drive.stdout.log'), 'wx');
  const stdErr = fs.openSync(path.join(out, 'drive.stderr.log'), 'wx');
  const child = spawn('cmd.exe', ['/d','/s','/c', flutter + ' ' + args.join(' ')], {
    cwd: alias, windowsHide: true, env: {...process.env, D122_HOST_OUTPUT: out},
    stdio: ['ignore', stdOut, stdErr],
  });
  let closed = false, exit = null, spawnFailure = null, owner = null, failure = null, seen = 0;
  child.once('error', error => {spawnFailure = error.message;});
  const done = new Promise(resolve => child.once('close', code => {closed = true; exit = code; resolve();}));
  const deadline = Date.now() + 240000;
  const frames = [], packets = [];
  try {
    owner = processOwner(child.pid);
    assert(owner, 'Missing Flutter process owner');
    write('driver-owner.json', owner);
    await collectCheckpoints({expected: stages.length, closed: () => closed, deadline, read: pending,
      accept: async request => {
        if (request.sequence === seen) return false;
        const sequence = seen + 1;
        const before = deviceMetrics();
        const png = adbCall(['exec-out', 'screencap', '-p']);
        const packet = {...request, host_capture_at: new Date().toISOString()};
        const after = deviceMetrics();
        saveRaw('frame-' + sequence + '.png', png);
        write('capture-' + sequence + '.json', {packet, before, after});
        const metrics = validateFrame(packet, before, after, png, sequence, identity, started);
        assert.deepEqual(pending(), request, 'Request changed while capturing');
        const frame = ref(evidence + '/frame-' + sequence + '.png');
        write('frame-' + sequence + '.json', {packet, metrics, frame, review: 'REQUIRED'});
        frames.push(frame);
        packets.push(packet);
        const ack = 'ack-' + sequence + '.json';
        write(ack, {run, id, stage: request.stage, sequence});
        deliver(ack);
        seen = sequence;
        console.log('Verified checkpoint ' + sequence + ' ' + request.stage);
        return true;
      }});
    if (!closed) await boundedStep(() => done, Math.max(1, deadline - Date.now()));
    assert.equal(spawnFailure, null);
    assert.equal(exit, 0, 'Flutter drive failed');
    assert.equal(seen, stages.length, 'Incomplete capture sequence');
    assert.ok(fs.existsSync(path.join(out, 'response.json')), 'Missing Flutter driver response');
  } catch (error) {
    failure = error.message;
  } finally {
    let logProof = null, logStop = null;
    const finalized = await finalizeRuntime({primaryFailure: failure, steps: [
      ['stop-driver', () => stopOwnedProcess({owner, closed: () => closed, lookup: () => processOwner(child.pid),
        terminate: () => execFileSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'],
          {timeout: 12000, stdio: 'pipe', windowsHide: true})})],
      ['wait-driver', () => done],
      ['close-stdout', () => {assert(closed); fs.closeSync(stdOut);}],
      ['close-stderr', () => {assert(closed); fs.closeSync(stdErr);}],
      ['log-end', () => log.mark('END')],
      ['stop-logcat', async () => {logStop = await log.stop(); return logStop;}],
      ['log-review', () => {
        assert(logStop, 'Logcat was not frozen');
        logProof = inspectProbeLog(log.readLog(), run, packets);
        write('diagnostics.json', {log: ref(evidence + '/logcat.txt'), ...logProof});
        assert.deepEqual(logProof.critical, [], 'Critical device errors observed');
      }],
      ['protected-source', verifyPins],
    ], save: cleanup => {
      const output = fs.readFileSync(path.join(out, 'drive.stdout.log'), 'utf8');
      const first = probeFailure({driverOutput: output, hostFailure: failure, exitCode: exit});
      write('runtime-result.json', {
        identity, exit, spawn_failure: spawnFailure, first_failure: first.primary,
        secondary_failure: first.secondary, observed_frames: seen, frames,
        diagnostic_only: true, cleanup,
        verdict: !failure && cleanup.cleanup_status === 'PASS' ? 'PROBE_REVIEW_REQUIRED' : 'NOT_ACCEPTED',
        talkback: false, finished: new Date().toISOString(),
      });
    }});
    assert.equal(finalized.cleanup_status, 'PASS', 'Runtime cleanup or diagnostics incomplete');
  }
  assert.equal(failure, null);
}

await main();
