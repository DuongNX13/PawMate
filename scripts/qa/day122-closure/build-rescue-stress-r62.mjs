import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, read, ref } from '../day113/reconcile.mjs';
import { inspectApk, requiredRepoAssets } from './runtime-guards.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/closure-20261118-r62-build`;
const out = path.join(ROOT, run);
const sandbox = path.join(ROOT, '_scratch/d122-r62-build/mobile');
const alias = 'D:/mp/PawMate/_scratch/d122-r62-build/mobile';
const target = 'integration_test/day122_closure_rescue_stress_qa_app.dart';
const lock = path.join(ROOT, 'mobile/.day122-closure-flutter.lock');
const emit = (name, value) => fs.writeFileSync(path.join(out, name), `${JSON.stringify(value, null, 2)}\n`, {flag:'wx'});
const gate = ref('docs/management/gates/D122-EXIT-20261020.json');
assert.equal(gate.sha256, '580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
const baseline = read(`${day}/closure-20261020-r4/baseline.json`);
function verify() {
  assert.deepEqual(ref(gate.path), gate);
  assert.equal(baseline.source.length, 852);
  for (const pin of baseline.source) assert.deepEqual(ref(pin.path), pin);
}
verify();
const baseTarget = 'integration_test/day122_closure_rescue_state_qa_app.dart';
const part = 'integration_test/day122_closure_rescue_state_fixture.part.dart';
const fake = 'test/features/rescue/rescue_test_fixtures.dart';
const fixture = ['mobile/test/test_support/day119_detail_support.dart', `mobile/${fake}`,
  'mobile/lib/features/rescue/presentation/rescue_home_screen.dart',
  'mobile/lib/features/rescue/presentation/rescue_map_preview.dart'].map(ref);
for (const item of fixture) assert.deepEqual(item, baseline.source.find(pin => pin.path === item.path));
const stressContract = ref('mobile/integration_test/day122_android_stress_test.dart');
assert.equal(stressContract.sha256, '637081ca630b00cfdd6d8a17a7816cb23e22e914dda03eeaf674979f95cae818');
const content = p => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/gu, '\n');
const gold = content(fixture[0].path);
const copyPart = content(`mobile/${part}`);
for (const pattern of [/const day119LongPetName = [^\n]+/u,
  /List<RescueCaseSummary> day119Cases[\s\S]+?\n\}/u]) {
  const exact = gold.match(pattern)?.[0];
  assert.ok(exact && copyPart.includes(exact), 'Day119 fixture drift');
}
assert.ok(!fs.existsSync(out) && !fs.existsSync(sandbox));
const fd = fs.openSync(lock, 'wx');
const owner = fs.fstatSync(fd);
const inputs = [];
function copy(relative) {
  const from = path.join(ROOT, 'mobile', relative), to = path.join(sandbox, relative);
  const info = fs.lstatSync(from);
  assert.ok(!info.isSymbolicLink());
  if (info.isDirectory()) {
    for (const child of fs.readdirSync(from)) {
      if (!['.gradle','.kotlin','build','.dart_tool','.git'].includes(child)) copy(`${relative}/${child}`);
    }
    return;
  }
  assert.ok(info.isFile() && !/\.(jks|keystore|p12)$/iu.test(relative));
  fs.mkdirSync(path.dirname(to), {recursive:true});
  fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
  const pin = ref(from);
  assert.equal(ref(to).sha256, pin.sha256);
  inputs.push(pin);
}
function flutter(name, args, timeout) {
  const start = new Date().toISOString();
  const result = spawnSync('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],
    {cwd:alias,timeout,windowsHide:true,encoding:'utf8',maxBuffer:16*1024*1024});
  for (const stream of ['stdout','stderr']) fs.writeFileSync(path.join(out,`${name}.${stream}.log`),result[stream]??'',{flag:'wx'});
  emit(`${name}.json`,{args,start,end:new Date().toISOString(),exit:result.status,error:result.error?.code??null});
  assert.ok(!result.error && result.status === 0, `${name} failed; retain receipt`);
  console.log(`${name}: exit 0`);
}
try {
  fs.writeFileSync(fd,JSON.stringify({run,pid:process.pid,started_at:new Date().toISOString()}));
  fs.mkdirSync(out,{recursive:true});
  fs.mkdirSync(sandbox,{recursive:true});
  assert.equal(fs.realpathSync.native(alias),fs.realpathSync.native(sandbox));
  for (const entry of ['lib','android','assets','config','.metadata','analysis_options.yaml','pubspec.yaml','pubspec.lock',target,baseTarget,part,fake]) copy(entry);
  emit('source-copy.json',{gate,source_fingerprint:baseline.source_fingerprint,inputs});
  flutter('offline-pub',['pub','get','--offline','--enforce-lockfile'],120000);
  assert.equal(ref(path.join(sandbox,'pubspec.lock')).sha256,ref('mobile/pubspec.lock').sha256);
  flutter('analyze',['analyze','--no-pub',target],120000);
  flutter('qa-build',['build','apk','--debug','--no-pub',`--target=${target}`],600000);
  const apk = path.join(sandbox,'build/app/outputs/flutter-apk/app-debug.apk');
  emit('packaging.json',inspectApk(fs.readFileSync(apk),requiredRepoAssets(ROOT)));
  fs.copyFileSync(apk,path.join(out,'instrumented.apk'),fs.constants.COPYFILE_EXCL);
  for (const pin of inputs) assert.deepEqual(ref(pin.path),pin);
  emit('apk.json',{apk:ref(`${run}/instrumented.apk`),target:ref(`mobile/${target}`),fixture,gate,stressContract,
    fixture_part:ref(`mobile/${part}`), source_copy:ref(`${run}/source-copy.json`),scope:'RescueExpanded/Selected, canonical longContent fixture, native Android 320x568 font 2.0'});
} finally {
  fs.closeSync(fd);
  const live = fs.statSync(lock);
  assert.ok(live.ino === owner.ino && live.dev === owner.dev);
  fs.unlinkSync(lock);
  verify();
}
