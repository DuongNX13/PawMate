import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
import {inspectApk, requiredRepoAssets} from './runtime-guards.mjs';

const evidence = 'output-evidence/ui-v033-v034-runtime/day-122';
assert(process.argv.length === 2 || (process.argv.length === 3 && ['--safe-area-retest', '--b2'].includes(process.argv[2])));
const b2 = process.argv[2] === '--b2';
const retest = b2 || process.argv[2] === '--safe-area-retest';
const run = `${evidence}/${b2 ? 'b2-build-20261120' : retest ? 'back-deviation-build-20261119' : 'closure-20261118-r49'}`;
const out = path.join(ROOT, run);
const localSandbox = `_scratch/${b2 ? 'd122-b2-build' : retest ? 'd122-safe-area-retest' : 'd122-r49'}/mobile`;
const sandbox = path.join(ROOT, localSandbox);
const alias = `D:/mp/PawMate/${localSandbox}`;
const target = b2 ? 'integration_test/day122_b2_qa_app.dart' : 'integration_test/day122_closure_back_qa_app.dart';
const lock = path.join(ROOT, 'mobile/.day122-closure-flutter.lock');
const write = (name, value) => fs.writeFileSync(path.join(out, name),
  `${JSON.stringify(value, null, 2)}\n`, {flag: 'wx'});

const gate = ref('docs/management/gates/D122-EXIT-20261020.json');
assert.equal(gate.sha256, '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
const baseline = read(`${evidence}/closure-20261020-r4/baseline.json`);
assert.equal(baseline.source.length, 852);
const deviations = retest ? new Map([
  ['mobile/lib/features/auth/presentation/register_screen.dart', '8aa79a1bfd83dbad2beb8c6da07b32078ee5fc817a783398de772469c032d0cf'],
  ['mobile/lib/features/vets/presentation/vet_detail_screen.dart', '97cd6a1baf6860dbdeb215a000bceb9bed0d1ca9e17d698e90dbd1f8af756f06'],
]) : new Map();
const preimages = new Map([...deviations.keys()].map(file => [file, ref(`${evidence}/back-deviation-20261119/${path.basename(file)}.preimage`)]));
const postimages = new Map([...deviations.keys()].map(file => [file, ref(file)]));
for (const [file, hash] of deviations) {
  assert.equal(postimages.get(file).sha256, hash, `Unexpected deviation bytes: ${file}`);
  assert.equal(preimages.get(file).sha256, baseline.source.find(pin => pin.path === file)?.sha256, `Wrong baseline preimage: ${file}`);
}
const verify = () => {
  assert.deepEqual(ref(gate.path), gate);
  for (const pin of baseline.source) assert.deepEqual(ref(pin.path), postimages.get(pin.path) ?? pin, `Source drift: ${pin.path}`);
  for (const pin of preimages.values()) assert.deepEqual(ref(pin.path), pin, 'Preimage drift');
};
verify();
assert(!fs.existsSync(out) && !fs.existsSync(sandbox), 'Use only a fresh owned run');
const fd = fs.openSync(lock, 'wx');
const ownedLock = fs.fstatSync(fd);
try {
  fs.writeFileSync(fd, JSON.stringify({run, pid: process.pid, started_at: new Date().toISOString()}));
  fs.mkdirSync(out, {recursive: true});
  fs.mkdirSync(sandbox, {recursive: true});
  assert.equal(fs.realpathSync.native(alias), fs.realpathSync.native(sandbox));
  const inputs = [];
  function copy(relative) {
    const source = path.join(ROOT, 'mobile', relative);
    const to = path.join(sandbox, relative);
    const stat = fs.lstatSync(source);
    assert(!stat.isSymbolicLink(), `Unexpected symlink: ${relative}`);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(source)) {
        if (!['.gradle', '.kotlin', 'build', '.dart_tool', '.git'].includes(name)) copy(`${relative}/${name}`);
      }
      return;
    }
    assert(stat.isFile() && !/\.(jks|keystore|p12)$/i.test(relative));
    fs.mkdirSync(path.dirname(to), {recursive: true});
    fs.copyFileSync(source, to, fs.constants.COPYFILE_EXCL);
    const pin = ref(source);
    assert.equal(ref(to).sha256, pin.sha256);
    inputs.push(pin);
  }
  for (const item of ['lib', 'android', 'assets', 'config', '.metadata', 'analysis_options.yaml',
    'pubspec.yaml', 'pubspec.lock', target]) copy(item);
  write('source-copy.json', {gate, baseline: baseline.source_fingerprint, inputs,
    ...(retest ? {deviation: 'D122-VIS-001', preimages: [...preimages.values()], allowed_source_changes: [...postimages.values()]} : {})});
  function flutter(name, args, timeout) {
    const started = new Date().toISOString();
    const result = spawnSync('cmd.exe', ['/d', '/s', '/c', `D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],
      {cwd: alias, timeout, windowsHide: true, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
    for (const [stream, value] of [['stdout', result.stdout], ['stderr', result.stderr]]) {
      fs.writeFileSync(path.join(out, `${name}.${stream}.log`), value ?? '', {flag: 'wx'});
    }
    write(`${name}.json`, {args, started_at: started, ended_at: new Date().toISOString(),
      exit: result.status, signal: result.signal, error: result.error?.code ?? null});
    assert(!result.error && result.status === 0, `${name} stopped; inspect logs before action`);
    console.log(`${name}: exit 0`);
  }
  flutter('offline-pub', ['pub', 'get', '--offline', '--enforce-lockfile'], 120000);
  assert.equal(ref(path.join(sandbox, 'pubspec.lock')).sha256, ref('mobile/pubspec.lock').sha256);
  flutter('analyze', ['analyze', '--no-pub', target], 120000);
  flutter('qa-build', ['build', 'apk', '--debug', '--no-pub', `--target=${target}`], 600000);
  const apk = path.join(sandbox, 'build/app/outputs/flutter-apk/app-debug.apk');
  write('packaging.json', inspectApk(fs.readFileSync(apk), requiredRepoAssets(ROOT)));
  fs.copyFileSync(apk, path.join(out, 'instrumented.apk'), fs.constants.COPYFILE_EXCL);
  for (const pin of inputs) assert.deepEqual(ref(pin.path), pin);
  write('apk.json', {apk: ref(`${run}/instrumented.apk`), target: ref(`mobile/${target}`),
    source_copy: ref(`${run}/source-copy.json`), gate, scope: 'QA only; device proof NOT_RUN'});
} finally {
  fs.closeSync(fd);
  const liveLock = fs.statSync(lock);
  assert(liveLock.ino === ownedLock.ino && liveLock.dev === ownedLock.dev, 'Lock ownership changed');
  fs.unlinkSync(lock);
  verify();
}
