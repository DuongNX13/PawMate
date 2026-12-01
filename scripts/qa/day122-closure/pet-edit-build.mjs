import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, read, ref } from '../day113/reconcile.mjs';
import { inspectApk, requiredRepoAssets } from './runtime-guards.mjs';

export const run = 'closure-20261119-pet-edit-ime-probe';
export const evidence = 'output-evidence/ui-v033-v034-runtime/day-122/' + run;
export const out = path.join(ROOT, evidence);
export const sandbox = path.join(ROOT, '_scratch/d122-pet-edit-ime/mobile');
export const alias = 'D:/mp/PawMate/_scratch/d122-pet-edit-ime/mobile';
export const target = 'integration_test/day122_pet_edit_ime_probe_test.dart';
export const driver = 'test_driver/day122_host_driver.dart';
export const flutter = 'D:\\flutter\\bin\\flutter.bat';
export const write = (name, data) => fs.writeFileSync(path.join(out, name),
  JSON.stringify(data, null, 2) + '\n', {flag: 'wx'});
const gate = ref('docs/management/gates/D122-EXIT-20261020.json');
const baseline = read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');

export function verifyPins() {
  assert.equal(gate.sha256, '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
  assert.deepEqual(ref(gate.path), gate);
  assert.equal(baseline.source.length, 852);
  for (const pin of baseline.source) assert.deepEqual(ref(pin.path), pin, pin.path);
  return baseline.source_fingerprint;
}

function build() {
  const sourceFingerprint = verifyPins(), inputs = new Map();
  const lock = path.join(ROOT, 'mobile/.day122-closure-flutter.lock');
  assert.ok(!fs.existsSync(out) && !fs.existsSync(sandbox), 'Run or build directory exists');
  const fd = fs.openSync(lock, 'wx');
  const owned = fs.fstatSync(fd);
  function copy(relative) {
    if (inputs.has(relative)) return;
    const from = path.join(ROOT, 'mobile', relative), to = path.join(sandbox, relative);
    const info = fs.lstatSync(from);
    assert.ok(!info.isSymbolicLink(), relative);
    if (info.isDirectory()) {
      for (const next of fs.readdirSync(from)) {
        if (!['.gradle', '.kotlin', 'build', '.dart_tool', '.git'].includes(next)) copy(path.join(relative, next));
      }
      return;
    }
    assert.ok(info.isFile() && !/\.(?:jks|keystore|p12)$/iu.test(relative), relative);
    fs.mkdirSync(path.dirname(to), {recursive: true});
    fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
    const pin = ref(from);
    assert.equal(ref(to).sha256, pin.sha256, relative);
    inputs.set(relative, pin);
    if (!relative.endsWith('.dart') || /^lib[\\/]/u.test(relative)) return;
    const text = fs.readFileSync(from, 'utf8');
    for (const match of text.matchAll(/^(?:import|export|part)\s+['"]([.\w\/-]+\.dart)['"]/gmu)) {
      const dependency = path.normalize(path.join(path.dirname(relative), match[1]));
      assert.ok(!dependency.startsWith('..'), dependency);
      copy(dependency);
    }
  }
  function call(name, args, timeout) {
    assert(args.every(arg => /^[\w.\/=:-]+$/u.test(arg)), 'Unexpected command argument');
    const started = new Date().toISOString();
    const result = spawnSync('cmd.exe', ['/d', '/s', '/c', flutter + ' ' + args.join(' ')],
      {cwd: alias, timeout, windowsHide: true, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
    for (const stream of ['stdout', 'stderr']) {
      fs.writeFileSync(path.join(out, name + '.' + stream + '.log'), result[stream] ?? '', {flag: 'wx'});
    }
    write(name + '.json', {args, started, ended: new Date().toISOString(),
      exit_code: result.status, error: result.error?.code ?? null});
    assert.ok(!result.error && result.status === 0, name + ' failed; see logs');
    console.log(name + ': exit 0');
  }
  try {
    fs.writeFileSync(fd, JSON.stringify({run, pid: process.pid}));
    fs.mkdirSync(out, {recursive: true});
    fs.mkdirSync(sandbox, {recursive: true});
    assert.equal(fs.realpathSync.native(alias), fs.realpathSync.native(sandbox));
    for (const item of ['lib', 'android', 'assets', 'config', '.metadata',
      'analysis_options.yaml', 'pubspec.yaml', 'pubspec.lock', target, driver]) copy(path.normalize(item));
    write('source-copy.json', {gate, source_fingerprint: sourceFingerprint, inputs: [...inputs.values()]});
    call('offline-pub', ['pub', 'get', '--offline', '--enforce-lockfile'], 120000);
    assert.equal(ref(path.join(sandbox, 'pubspec.lock')).sha256, ref('mobile/pubspec.lock').sha256);
    call('analyze', ['analyze', '--no-pub', target], 120000);
    call('qa-build', ['build', 'apk', '--debug', '--no-pub', '--target=' + target], 600000);
    const apk = path.join(sandbox, 'build/app/outputs/flutter-apk/app-debug.apk');
    write('packaging.json', inspectApk(fs.readFileSync(apk), requiredRepoAssets(ROOT)));
    fs.copyFileSync(apk, path.join(out, 'instrumented.apk'), fs.constants.COPYFILE_EXCL);
    for (const pin of inputs.values()) assert.deepEqual(ref(pin.path), pin);
    write('apk.json', {apk: ref(evidence + '/instrumented.apk'), source_fingerprint: sourceFingerprint,
      source_copy: ref(evidence + '/source-copy.json'), driver: ref('mobile/' + driver),
      target: ref('mobile/' + target), scope: 'ANDROID-STRESS-PetEdit: diagnostic snapshot before IME layout verdict'});
  } finally {
    fs.closeSync(fd);
    const live = fs.statSync(lock);
    assert.ok(live.ino === owned.ino && live.dev === owned.dev, 'Build lock owner changed');
    fs.unlinkSync(lock);
    verifyPins();
  }
}

if (process.argv[2] === '--build') build();
