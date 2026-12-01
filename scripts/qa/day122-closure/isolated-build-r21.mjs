import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {inspectApk, requiredRepoAssets} from './runtime-guards.mjs';

const tranche = process.env.D122_BUILD_TRANCHE ?? 'r5';
assert(['r5', 'r8', 'r9','r10','r13','r17','r21'].includes(tranche));
const run = `output-evidence/ui-v033-v034-runtime/day-122/closure-${tranche==='r21'?'20261102':tranche==='r17'?'20261023':tranche==='r13'?'20261022':'20261021'}-${tranche}`;
const out = path.join(ROOT, run), sandbox = path.join(ROOT, `_scratch/d122-${tranche}/mobile`);
assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed run cannot build');
if(['r9','r10','r13','r17','r21'].includes(tranche)) {
  const authority=read(`${run}/native-authority.json`);
  assert.equal(authority.authorized,true);assert.equal(authority.max_builds,1);
  if(['r10','r13','r17','r21'].includes(tranche))assert(Date.now()<Date.parse(authority.deadline)-600000,'Cleanup reserve reached');
}
const alias = `D:/mp/PawMate/_scratch/d122-${tranche}/mobile`;
const files = [], lock = path.join(ROOT, 'mobile/.day122-closure-flutter.lock');
const write = (name, value) => fs.writeFileSync(path.join(out, name), JSON.stringify(value, null, 2) + '\n', {flag:'wx'});
const protectedSource = () => {
  const baseline = read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
  const original = inventory().filter(file => baseline.source.some(pin => pin.path === file.path));
  assert.equal(original.length, 852); assert.equal(fingerprint(original), baseline.source_fingerprint);
  return baseline.source_fingerprint;
};
function copy(relative) {
  const source = path.join(ROOT, 'mobile', relative), target = path.join(sandbox, relative), stat = fs.lstatSync(source);
  assert(!stat.isSymbolicLink(), `Unexpected source symlink: ${relative}`);
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(source)) {
      if (['build', '.gradle', '.kotlin', '.git', '.dart_tool'].includes(entry)) continue;
      copy(`${relative}/${entry}`);
    }
  } else {
    assert(!/\.(jks|keystore|p12)$/i.test(relative), 'No signing credential copies');
    fs.mkdirSync(path.dirname(target), {recursive:true}); fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
    const pin = ref(source); assert.equal(ref(target).sha256, pin.sha256);
    files.push({relative, source:pin, copy:ref(target)});
  }
}
async function command(name, args, timeoutMs) {
  assert(!fs.existsSync(path.join(out, `${name}.json`)), 'No repeated command or implicit correction');
  assert(args.every(arg => /^[a-zA-Z0-9_./=:-]+$/.test(arg)));
  const started = new Date().toISOString();
  const stdout = fs.openSync(path.join(out, `${name}.stdout.log`), 'wx');
  const stderr = fs.openSync(path.join(out, `${name}.stderr.log`), 'wx');
  const child = spawn('cmd.exe', ['/d', '/s', '/c', `D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],
    {cwd:alias, windowsHide:true, stdio:['ignore', stdout, stderr]});
  let timedOut = false, error = null, owner = null;
  const ownerScript = `$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${child.pid}';if($p){[pscustomobject]@{pid=$p.ProcessId;started=$p.CreationDate.ToUniversalTime().ToString('o');exe=$p.ExecutablePath;command=$p.CommandLine}|ConvertTo-Json -Compress}`;
  const getOwner = () => {const raw = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ownerScript], {timeout:5000, encoding:'utf8', windowsHide:true}).trim(); return raw ? JSON.parse(raw) : null;};
  owner = getOwner(); write(`${name}-owner.json`, {at:started, owner, cwd:alias, args, timeout_ms:timeoutMs});
  const timer = setTimeout(() => {
    timedOut = true;
    try {assert(owner); assert.deepEqual(getOwner(), owner, 'PID reused; no termination');
      execFileSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], {timeout:15000, stdio:'pipe', windowsHide:true});
    } catch (failure) {error = failure.message; child.kill();}
  }, timeoutMs);
  let exit;
  try {exit = await new Promise(resolve => {child.once('error', failure => {error = failure.message;}); child.once('close', code => resolve(code ?? -1));});}
  finally {clearTimeout(timer); fs.closeSync(stdout); fs.closeSync(stderr);}
  write(`${name}.json`, {command:['flutter', ...args], started_at:started, finished_at:new Date().toISOString(), exit_code:exit, timed_out:timedOut, error,
    logs:[`${run}/${name}.stdout.log`, `${run}/${name}.stderr.log`].map(ref)});
  assert(!timedOut && !error && exit === 0, `${name} failed; no retry`);
  console.log(`${name}: exit0`);
}
if (process.argv[2] === 'prepare') {
  assert((['r8','r9','r10','r13','r17','r21'].includes(tranche) ? fs.existsSync(path.join(out, 'contract.json')) && !fs.existsSync(path.join(out, 'source-copy.json')) : !fs.existsSync(out)) && !fs.existsSync(sandbox), 'Fresh owned roots required');
  assert(!fs.existsSync(lock), 'Flutter lane busy');
  const source = protectedSource(); fs.mkdirSync(out, {recursive:true}); fs.mkdirSync(sandbox, {recursive:true});
  if (tranche === 'r5') write('contract.json', {at:new Date().toISOString(), authority:'User 2026-10-21: continue Day122 until blockers resolved; ordinary reversible QA build recovery only',
    purpose:'Independent clean generated build outputs, not retry of exhausted r4 cache branch',
    source_fingerprint:source, sandbox, alias, max_builds:1, max_repairs:0, max_model_api_calls:0,
    allow:['Copy hash-verified mobile sources into new owned sandbox', 'Offline pub get with unchanged lockfile', 'One QA debug build and read-only ZIP/hash validation'],
    deny:['Delete or modify original caches', 'Toolchain/dependency upgrade', 'Production source or config mutation', 'Remove r4 stop receipt', 'Cloud/browser operations'],
    rollback:'Original source/cache untouched; retain sandbox and all logs; no deletion needed to restore source',
    stop:'Source drift, offline resolution changes lockfile, one build/preflight failure, unexpected credential/network requirement'});
  for (const relative of ['lib', 'assets', 'integration_test', 'test', 'test_driver', 'test_support', 'android', 'config',
    'pubspec.yaml', 'pubspec.lock', 'analysis_options.yaml', '.metadata']) copy(relative);
  assert.equal(fs.realpathSync.native(alias), fs.realpathSync.native(sandbox));
  write('source-copy.json', {protected_source:source, files});
  console.log(JSON.stringify({prepared:run, sandbox, copied:files.length, protected_source:source}));
}
if (process.argv[2] === 'build') {
  const contract = read(`${run}/contract.json`), pins = read(`${run}/source-copy.json`);
    const limits=['r9','r10','r13','r17','r21'].includes(tranche)?read(`${run}/native-authority.json`):contract;
    assert.equal(limits.max_builds, 1); assert.equal(protectedSource(), contract.source_fingerprint);
  for (const file of pins.files) {assert.deepEqual(ref(file.source.path), file.source); assert.deepEqual(ref(file.copy.path), file.copy);}
  const fd = fs.openSync(lock, 'wx'); fs.writeFileSync(fd, JSON.stringify({pid:process.pid, run, at:new Date().toISOString()}));
  try {
    await command('offline-pub', ['pub', 'get', '--offline', '--enforce-lockfile'], 120000);
    assert.equal(ref(path.join(sandbox, 'pubspec.lock')).sha256, ref('mobile/pubspec.lock').sha256);
    const target = ['r8','r9','r10','r13','r17','r21'].includes(tranche) ? ['--target=integration_test/day122_closure_journey_native_test.dart'] :
      ['--target=integration_test/day122_closure_targeted_test.dart', '--dart-define=D122_RUN=closure-dt08-360',
        '--dart-define=D122_FAMILY=DT-08', '--dart-define=D122_WIDTH=360', '--dart-define=D122_HEIGHT=800'];
    await command('qa-build', ['build', 'apk', '--debug', '--no-pub', ...target], 600000);
    const apk = path.join(sandbox, 'build/app/outputs/flutter-apk/app-debug.apk');
    const packaging = inspectApk(fs.readFileSync(apk), requiredRepoAssets(ROOT));
    write('packaging.json', packaging);
    fs.copyFileSync(apk, path.join(out, 'instrumented.apk'), fs.constants.COPYFILE_EXCL);
    write('apk.json', {apk:ref(`${run}/instrumented.apk`), source_fingerprint:protectedSource(),
      inputs:pins.files.map(file => file.source), packaging:ref(`${run}/packaging.json`),
      scope:'QA instrumentation only. Native acceptance NOT_RUN'});
    console.log(JSON.stringify({apk:ref(`${run}/instrumented.apk`), assets:packaging.verified.length}));
  } finally {fs.closeSync(fd); fs.unlinkSync(lock); protectedSource();}
}

