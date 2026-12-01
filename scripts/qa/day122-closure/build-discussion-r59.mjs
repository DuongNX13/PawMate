import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
import {inspectApk, requiredRepoAssets} from './runtime-guards.mjs';

const evidence = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${evidence}/closure-20261118-r59-build-c1`;
const out = path.join(ROOT, run);
const sandbox = path.join(ROOT, '_scratch/d122-r59-build-c1/mobile');
const alias = 'D:/mp/PawMate/_scratch/d122-r59-build-c1/mobile';
const target = 'integration_test/day122_closure_discussion_qa_app.dart';
const lock = path.join(ROOT, 'mobile/.day122-closure-flutter.lock');
const write = (name, value) => fs.writeFileSync(path.join(out, name),
  `${JSON.stringify(value, null, 2)}\n`, {flag: 'wx'});

const gate = ref('docs/management/gates/D122-EXIT-20261020.json');
assert.equal(gate.sha256, '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
const baseline = read(`${evidence}/closure-20261020-r4/baseline.json`);
assert.equal(baseline.source.length, 852);
const verify = () => {
  assert.deepEqual(ref(gate.path), gate);
  for (const pin of baseline.source) assert.deepEqual(ref(pin.path), pin, `Source drift: ${pin.path}`);
};
verify();
const fixtures = [
  ['test/visual/day46_rescue_status_discussion_golden_test.dart', 'RescueCaseDetail _discussionGoldenDetail()'],
];
const support = ['test/features/rescue/rescue_test_fixtures.dart',
  'test/features/rescue/rescue_comment_test_fixtures.dart'];
const fixture = [...fixtures.map(([name]) => name), ...support].map(name => {
  const pin = ref('mobile/'+name);
  assert.deepEqual(pin, baseline.source.find(item => item.path === pin.path), 'Canonical source drift');
  return pin;
});
const qaSource = fs.readFileSync(path.join(ROOT,'mobile',target),'utf8');
const compact = s => s.replace(/\s+/g,'');
for (const [name,marker] of fixtures) {
  const goldSource=fs.readFileSync(path.join(ROOT,'mobile',name),'utf8');
  assert.ok(goldSource.includes(marker) && qaSource.includes(marker));
  const block=compact(goldSource.slice(goldSource.indexOf(marker),goldSource.indexOf('Widget _discussionGoldenMedia')));
  assert.ok(compact(qaSource).includes(block), 'Canonical detail block drift');
  const start=goldSource.indexOf('Future<void> pumpDay118Discussion');
  const overrides=goldSource.slice(goldSource.indexOf('overrides: [',start),goldSource.indexOf('child: child,',start));
  assert.ok(compact(qaSource).includes(compact(overrides)), 'Canonical comment fixture drift');
  for (const asset of ['_discussionPetAsset','_discussionOwnerAsset']) {
    const declaration=goldSource.split('\n').find(l=>l.startsWith('const '+asset+' = '));
    assert.ok(declaration && qaSource.includes(declaration));
  }
}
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
    'pubspec.yaml', 'pubspec.lock', ...support, target]) copy(item);
  write('source-copy.json', {gate, baseline: baseline.source_fingerprint, inputs});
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
    source_copy: ref(`${run}/source-copy.json`), fixture, gate,
    scope: 'Canonical P2-08 discussion fixture: 12 comments; native scroll and visual proof only'});
} finally {
  fs.closeSync(fd);
  const liveLock = fs.statSync(lock);
  assert(liveLock.ino === ownedLock.ino && liveLock.dev === ownedLock.dev, 'Lock ownership changed');
  fs.unlinkSync(lock);
  verify();
}
