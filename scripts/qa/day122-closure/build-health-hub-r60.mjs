import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, read, ref } from '../day113/reconcile.mjs';
import { inspectApk, requiredRepoAssets } from './runtime-guards.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const run = `${day}/closure-20261118-r60-build`;
const out = path.join(ROOT, run);
const sandbox = path.join(ROOT, '_scratch/d122-r60-build/mobile');
const alias = 'D:/mp/PawMate/_scratch/d122-r60-build/mobile';
const target = 'integration_test/day122_closure_health_hub_qa_app.dart';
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
const fixture = ['mobile/test/visual/day60_health_preferences_golden_test.dart',
  'mobile/lib/features/health_hub/presentation/health_hub_screen.dart',
  'mobile/lib/features/health_hub/domain/health_knowledge.dart'].map(ref);
for (const item of fixture) assert.deepEqual(item, baseline.source.find(pin => pin.path === item.path));
const [gold, qa] = [fixture[0].path, `mobile/${target}`]
  .map(file => fs.readFileSync(path.join(ROOT,file),'utf8').replace(/\s+/gu,''));
const block = gold.match(/class_GoldenPetListNotifierextendsPetListNotifier\{.*?\];\}/u)?.[0];
assert.ok(block && qa.includes(block));
for (const marker of ['overrides:[petListProvider.overrideWith(_GoldenPetListNotifier.new)]',
  'home:constHealthHubScreen()', 'theme:AppTheme.light()']) assert.ok(gold.includes(marker) && qa.includes(marker));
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
  for (const entry of ['lib','android','assets','config','.metadata','analysis_options.yaml','pubspec.yaml','pubspec.lock',target]) copy(entry);
  emit('source-copy.json',{gate,source_fingerprint:baseline.source_fingerprint,inputs});
  flutter('offline-pub',['pub','get','--offline','--enforce-lockfile'],120000);
  assert.equal(ref(path.join(sandbox,'pubspec.lock')).sha256,ref('mobile/pubspec.lock').sha256);
  flutter('analyze',['analyze','--no-pub',target],120000);
  flutter('qa-build',['build','apk','--debug','--no-pub',`--target=${target}`],600000);
  const apk = path.join(sandbox,'build/app/outputs/flutter-apk/app-debug.apk');
  emit('packaging.json',inspectApk(fs.readFileSync(apk),requiredRepoAssets(ROOT)));
  fs.copyFileSync(apk,path.join(out,'instrumented.apk'),fs.constants.COPYFILE_EXCL);
  for (const pin of inputs) assert.deepEqual(ref(pin.path),pin);
  emit('apk.json',{apk:ref(`${run}/instrumented.apk`),target:ref(`mobile/${target}`),fixture,gate,
    source_copy:ref(`${run}/source-copy.json`),scope:'P2-13 Health Hub; canonical pet override, Android viewport, scroll only'});
} finally {
  fs.closeSync(fd);
  const live = fs.statSync(lock);
  assert.ok(live.ino === owner.ino && live.dev === owner.dev);
  fs.unlinkSync(lock);
  verify();
}
