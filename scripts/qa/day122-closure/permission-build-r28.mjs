import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
import {inspectApk, requiredRepoAssets} from './runtime-guards.mjs';

const run = 'output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r28';
const out = path.join(ROOT, run), sandbox = path.join(ROOT, '_scratch/d122-r28/mobile');
const alias = 'D:/mp/PawMate/_scratch/d122-r28/mobile';
const target = 'integration_test/day122_permission_qa_app.dart';
const gate = 'docs/management/gates/D122-EXIT-20261020.json';
const baseline = read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const avd = 'C:/Users/duongnx/.android/avd/PawMate_API_35.avd/config.ini';
const check = pin => assert.deepEqual(ref(pin.path), pin, `Source changed: ${pin.path}`);
const verifyProtected = () => {assert.equal(baseline.source.length,852); baseline.source.forEach(check);};
const write = (name, data) => fs.writeFileSync(path.join(out, `${name}.json`), `${JSON.stringify(data,null,2)}\n`, {flag:'wx'});
assert(!fs.existsSync(out) && !fs.existsSync(sandbox), 'New run and sandbox required');
const start = Date.now();
const deadline = new Date(start + 45*60_000).toISOString();
const originalGate = ref(gate);
assert.equal(originalGate.sha256,'580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776');
verifyProtected();
fs.mkdirSync(out); fs.mkdirSync(sandbox,{recursive:true});
assert.equal(fs.realpathSync.native(sandbox),fs.realpathSync.native(alias));
write('contract',{run,case_id:'D122-PERM-02',started_at:new Date(start).toISOString(),deadline,cleanup_reserve_minutes:10,
  max_builds:1,max_boots:1,max_entries:1,max_corrections:0,talkback:false,original_gate:originalGate,avd:ref(avd),
  oracle:'Clean permission denied by real Android controller, visible picker error, blank-to-valid manual coordinates, explicit confirmation. Network isolated, no production write.',
  source_fingerprint:baseline.source_fingerprint,launcher:ref(`mobile/${target}`)});
const files=[];
function copy(rel) {
  const src=path.join(ROOT,'mobile',rel), dst=path.join(sandbox,rel), stat=fs.lstatSync(src);
  assert(!stat.isSymbolicLink());
  if(stat.isDirectory()) {
    for(const child of fs.readdirSync(src)) {
      if(['build','.git','.gradle','.dart_tool','.kotlin'].includes(child))continue;
      copy(`${rel}/${child}`);
    }
    return;
  }
  assert(!/\.(jks|keystore|p12)$/i.test(rel) && !/(^|\/)key\.properties$/i.test(rel));
  fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(src,dst,fs.constants.COPYFILE_EXCL);
  const pin=ref(src), copied=ref(dst);assert.equal(pin.sha256,copied.sha256);files.push({pin,copied});
}
for(const rel of ['lib','assets','android','config','pubspec.yaml','pubspec.lock','.metadata','analysis_options.yaml',target])copy(rel);
write('build-inputs',{files});
function flutter(name,args,timeout) {
  assert(Date.now()+timeout<Date.parse(deadline)-600000,'Insufficient time for build and cleanup');
  const before = new Date().toISOString();
  const r=spawnSync('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],
    {cwd:alias,windowsHide:true,timeout,maxBuffer:8*1024*1024});
  const logs=['stdout','stderr'].map(stream=>{
    const log=`${run}/${name}.${stream}.log`;
    fs.writeFileSync(path.join(ROOT,log),r[stream]??'',{flag:'wx'});return ref(log);
  });
  write(name,{args,started_at:before,finished_at:new Date().toISOString(),exit_code:r.status,error:r.error?.message??null,logs});
  assert.equal(r.status,0,`${name} failed; no retry`);assert(!r.error);
  console.log(`${name}: exit 0`);
}
const lock=path.join(ROOT,'mobile/.day122-closure-flutter.lock');
const fd=fs.openSync(lock,'wx');
try {
  fs.writeFileSync(fd,JSON.stringify({pid:process.pid,run,at:new Date().toISOString()}));
  flutter('pub',['pub','get','--offline','--enforce-lockfile'],120000);
  assert.equal(ref(path.join(sandbox,'pubspec.lock')).sha256,ref('mobile/pubspec.lock').sha256);
  flutter('build',['build','apk','--debug','--no-pub',`--target=${target}`],600000);
  const built=path.join(sandbox,'build/app/outputs/flutter-apk/app-debug.apk');
  const packaging=inspectApk(fs.readFileSync(built),requiredRepoAssets(ROOT));
  const apk=`${run}/permission-qa.apk`;
  fs.copyFileSync(built,path.join(ROOT,apk),fs.constants.COPYFILE_EXCL);
  files.map(f=>f.pin).forEach(check);check(originalGate);verifyProtected();
  write('apk',{apk:ref(apk),inputs:ref(`${run}/build-inputs.json`),packaging,scope:'QA_PERMISSION_ONLY'});
  console.log(JSON.stringify(ref(apk)));
} finally {
  fs.closeSync(fd);fs.unlinkSync(lock);
}
