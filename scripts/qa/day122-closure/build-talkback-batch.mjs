import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
import {inspectApk, requiredRepoAssets} from './runtime-guards.mjs';

const run = process.argv[2];
assert(/^closure-e2-[a-z0-9-]+$/.test(run ?? ''));
const deviation = process.argv[3];
assert(process.argv.length <= 4 && (!deviation || deviation === 'D122-TB-RESCUE-001'));
const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const out = path.join(ROOT, base, run);
const sandbox = `D:/mp/PawMate/_scratch/${run}/mobile`;
const gate = ref('docs/management/gates/D122-EXIT-20261020.json');
assert.equal(gate.sha256, '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
const c5 = read(`${base}/c3-q3-witness-build-20261120-c5/source-copy.json`);
const target = 'integration_test/day122_talkback_native_test.dart';
const write = (name, body) => fs.writeFileSync(path.join(out, name), JSON.stringify(body, null, 2) + '\n', {flag:'wx'});
assert.equal(fs.realpathSync.native('D:/mp/PawMate'), fs.realpathSync.native(ROOT));
assert(!fs.existsSync(out) && !fs.existsSync(sandbox));
let rescueFix;
if (deviation) {
  const closure = read(`${base}/closure-e3-20261120-replay/batch-terminal.json`);
  assert(closure.cleanup.settings_restored && closure.cleanup.owned_stop.decision === 'PASS');
  const screen = 'mobile/lib/features/rescue/presentation/rescue_home_screen.dart';
  const preimage = ref(`${base}/q6-rescue-20261120/rescue_home_screen.dart.preimage`);
  assert.equal(preimage.sha256, 'd889177839b3ab43880ecc74edaa73e2dd4acdecbad14325e9b987d0fec7e192');
  const raw = fs.readFileSync(path.join(ROOT, preimage.path), 'utf8').replaceAll('\r\n', '\n');
  const expected = raw.replace('  final RestorableBool _isExpanded = RestorableBool(false);\n',
    '  final RestorableBool _isExpanded = RestorableBool(false);\n\n' +
    '  void _toggleExpanded() =>\n' +
    '      setState(() => _isExpanded.value = !_isExpanded.value);\n')
    .replace('                toggled: _isExpanded.value,\n',
      '                toggled: _isExpanded.value,\n                onTap: _toggleExpanded,\n')
    .replace('                    onPressed: () =>\n                        setState(() => _isExpanded.value = !_isExpanded.value),\n',
      '                    onPressed: _toggleExpanded,\n');
  assert.notEqual(expected, raw);
  assert.equal(fs.readFileSync(path.join(ROOT, screen), 'utf8').replaceAll('\r\n', '\n'), expected,
    'Only the same callback binding for the visible and semantic toggle is admitted');
  rescueFix = {id: deviation, screen: ref(screen), preimage};
}
for (const pin of c5.inputs.filter(x => !/\/mobile\/(integration_test|test)\//i.test(x.path) &&
  !/^mobile\/(integration_test|test)\//i.test(x.path))) {
  if (rescueFix?.screen.path === pin.path) {
    assert.equal(rescueFix.preimage.sha256, pin.sha256);
    assert.equal(rescueFix.preimage.bytes, pin.bytes);
    continue;
  }
  assert.deepEqual(ref(pin.path), pin, 'Non-test build input changed since c5');
}
fs.mkdirSync(out, {recursive:true});
fs.mkdirSync(sandbox, {recursive:true});
const inputs = [];
function copy(name) {
  const src = path.join(ROOT, 'mobile', name), dst = path.join(sandbox, name);
  const stat = fs.lstatSync(src);
  assert(!stat.isSymbolicLink());
  if (stat.isDirectory()) {
    for (const child of fs.readdirSync(src)) {
      if (!['build', '.gradle', '.git', '.kotlin', '.dart_tool'].includes(child)) copy(`${name}/${child}`);
    }
  } else {
    assert(stat.isFile() && !/\.(jks|keystore|p12)$/i.test(name));
    fs.mkdirSync(path.dirname(dst), {recursive:true});
    fs.copyFileSync(src, dst, fs.constants.COPYFILE_EXCL);
    const pin = ref(src);
    assert.equal(ref(dst).sha256, pin.sha256);
    inputs.push(pin);
  }
}
for (const name of ['lib', 'android', 'assets', 'config', '.metadata', 'analysis_options.yaml',
  'pubspec.yaml', 'pubspec.lock', 'integration_test', 'test', 'test_driver']) copy(name);
write('build-inputs.json', {gate, c5_source: ref(`${base}/c3-q3-witness-build-20261120-c5/source-copy.json`),
  ...(rescueFix ? {deviation:rescueFix} : {}), inputs});
const settings = {cwd:sandbox, windowsHide:true, encoding:'utf8', maxBuffer:16e6};
function flutter(receipt, args, timeout) {
  const started = new Date().toISOString();
  const run = spawnSync('cmd.exe', ['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`], {...settings, timeout});
  for (const name of ['stdout','stderr']) fs.writeFileSync(path.join(out,`${receipt}.${name}.log`), run[name] ?? '', {flag:'wx'});
  write(`${receipt}.json`, {args, started, finished:new Date().toISOString(), exit:run.status, error:run.error?.code ?? null});
  assert.equal(run.status, 0, `${receipt} failed: see first-failure logs`);
}
flutter('offline-pub', ['pub','get','--offline','--enforce-lockfile'], 120000);
assert.equal(ref(path.join(sandbox,'pubspec.lock')).sha256, ref('mobile/pubspec.lock').sha256);
flutter('analyze', ['analyze','--no-pub',target,'integration_test/day122_talkback_stage_oracle.dart',
  ...(rescueFix ? [rescueFix.screen.path.slice('mobile/'.length),
    'test/features/rescue/day100_rescue_home_collapse_expand_test.dart'] : [])], 120000);
flutter('qa-build', ['build','apk','--debug','--no-pub',`--target=${target}`], 600000);
const apk = path.join(sandbox,'build/app/outputs/flutter-apk/app-debug.apk');
write('packaging.json', inspectApk(fs.readFileSync(apk), requiredRepoAssets(ROOT)));
for (const pin of inputs) assert.deepEqual(ref(pin.path), pin);
assert.deepEqual(ref(gate.path), gate);
fs.copyFileSync(apk,path.join(out,'instrumented.apk'),fs.constants.COPYFILE_EXCL);
write('apk.json',{apk:ref(path.join(out,'instrumented.apk')), gate, target:ref(`mobile/${target}`),
  inputs:ref(path.join(out,'build-inputs.json')), scope:'QA only; device proof NOT_RUN'});
