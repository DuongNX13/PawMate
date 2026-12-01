// R8 QA-only Android rendering. Widget actions are explicitly NOT TalkBack.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {journeyPlan, validateJourneyCheckpoint, validateCompleteJourney} from './journey-contract.mjs';
import {collectCheckpoints, stopOwnedProcess, finishWritable} from './process-lifecycle.mjs';
import {boundedStep, finalizeRuntime} from './runtime-guards.mjs';
import {androidMetrics} from './native-metrics.mjs';
import {validateCaptureBracket} from './capture-bracket.mjs';
import {readPendingBridge,pendingPath} from './pending-reader.mjs';
import {observedAdb} from './observed-adb.mjs';
import {validateFrameContext} from './frame-contract.mjs';

const tranche=process.env.D122_NATIVE_TRANCHE??'r8';
assert(['r8','r9','r10','r11','r12','r13','r14','r15','r16','r17','r18','r19','r21'].includes(tranche));
const base = `output-evidence/ui-v033-v034-runtime/day-122/closure-${tranche==='r21'?'20261102':['r18','r19','r21'].includes(tranche)?'20261028':tranche==='r17'?'20261023':['r11','r12','r13','r14','r15','r16','r17'].includes(tranche)?'20261022':'20261021'}-${tranche}`;
assert(!fs.existsSync(path.join(ROOT,base,'manifest.json')),'Sealed run cannot dispatch');
const [journey, widthArg, heightArg] = process.argv.slice(2);
const width = Number(widthArg), height = Number(heightArg);
assert.equal(({360:800, 390:844, 430:932})[width], height);
const plan = journeyPlan(journey, '11111111-1111-4111-8111-111111111111');
const slug = `${journey.toLowerCase()}-${width}`;
const rel = `${base}/native/${slug}`, out = path.join(ROOT, rel);
const run = `closure-${tranche}-${slug}`, bridge = 'files/day122-closure-journey';
const pkg = 'com.pawmate.pawmate_mobile', serial = 'emulator-5556';
const adb = 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const write = (name, value) => fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(value, null, 2) + '\n', {flag:'wx'});
const adbCall = (args,options) => observedAdb({args,options,identity:{run,journey,serial,package:pkg},
  execute:(actual,settings)=>execFileSync(adb,actual,{windowsHide:true,...settings}),
  record:row=>fs.appendFileSync(path.join(out,'shell-commands.jsonl'),JSON.stringify(row)+'\n')});
const shell = command => adbCall(['-s',serial,'shell',command],{encoding:'utf8',timeout:10000,maxBuffer:8e6}).trim();
function sourceGuard() {
  const baseline = read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
  const original = inventory().filter(x => baseline.source.some(y => x.path === y.path));
  assert.equal(original.length, 852); assert.equal(fingerprint(original), baseline.source_fingerprint);
  return baseline.source_fingerprint;
}
function owner(pid) {
  const raw = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    `$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}';if($p){[pscustomobject]@{pid=$p.ProcessId;started=$p.CreationDate.ToUniversalTime().ToString('o');exe=$p.ExecutablePath;command=$p.CommandLine}|ConvertTo-Json -Compress}`],
    {encoding:'utf8', timeout:5000, windowsHide:true}).trim();
  return raw ? JSON.parse(raw) : null;
}
function stop(child, pin, closed) {
  return stopOwnedProcess({owner:pin, closed, lookup:() => owner(child.pid),
    terminate:() => execFileSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], {timeout:15000, windowsHide:true, stdio:'pipe'})});
}
function push(local, remote) {
  adbCall(['-s', serial, 'push', local, remote], {timeout:15000, stdio:'pipe'});
  shell(`chmod 644 ${remote}`);
}
const contract = read(`${base}/contract.json`);
let nativeLimits=contract;
if(['r9','r10','r11'].includes(tranche)) {
  const authority=read(`${base}/native-authority.json`);
  assert.equal(authority.authorized,true);assert.equal(authority.max_native_entries,1);
  assert.equal(slug,'tb-home-pet-360');
  nativeLimits=authority;
  if(['r10','r11'].includes(tranche))assert(Date.now()<Date.parse(authority.deadline)-600000,'Cleanup reserve reached');
}
if(tranche==='r12') {
 const authority=read(`${base}/native-authority.json`);
 assert.equal(authority.authorized,true);assert.equal(authority.max_native_entries,6);
 assert.equal(width,360);assert.equal(height,800);
 assert(authority.journeys.includes(journey)&&journey!=='TB-HOME-PET','Only unrun declared R12 journeys');
 assert(Date.now()<Date.parse(authority.deadline)-600000,'Cleanup reserve reached');
 nativeLimits=authority;
}
if(tranche==='r13') {
 const authority=read(`${base}/native-authority.json`);
 assert.equal(authority.authorized,true);assert.equal(authority.max_native_entries,1);
 assert.equal(slug,'tb-auth-360');assert(Date.now()<Date.parse(authority.deadline)-600000,'Cleanup reserve reached');
 nativeLimits=authority;
}
if(['r14','r15','r16','r17'].includes(tranche)) {
 const authority=read(`${base}/native-authority.json`);
 assert.equal(authority.authorized,true);assert.equal(authority.max_native_entries,['r16','r17'].includes(tranche)?4:5);
 assert.deepEqual(authority.journeys,['r16','r17'].includes(tranche)?['TB-HEALTH','TB-NOTIFICATIONS','TB-RESCUE','TB-ADOPTION-CHAT']:['TB-VET','TB-HEALTH','TB-NOTIFICATIONS','TB-RESCUE','TB-ADOPTION-CHAT']);
 assert.equal(width,360);assert.equal(height,800);assert(authority.journeys.includes(journey));
 assert(Date.now()<Date.parse(authority.deadline)-600000,'Cleanup reserve reached');
 nativeLimits=authority;
}
if(['r18','r19','r21'].includes(tranche)) {
 const authority=read(`${base}/native-authority.json`);
 assert.equal(authority.authorized,true);assert.equal(authority.max_native_entries,1);
 assert.deepEqual(authority.journeys,['TB-ADOPTION-CHAT']);assert.equal(slug,'tb-adoption-chat-360');assert.equal(height,800);
 assert(Date.now()<Date.parse(authority.deadline)-600000,'Cleanup reserve reached');nativeLimits=authority;
}
const pin = read(`${base}/apk.json`);
assert.equal(nativeLimits.max_native_corrections, 0);
assert.deepEqual(ref(pin.apk.path), pin.apk);
for (const input of pin.inputs) assert.deepEqual(ref(input.path), input);
const source = sourceGuard();
const nativeRoot = path.join(ROOT, base, 'native');
const previous = fs.existsSync(nativeRoot) ? fs.readdirSync(nativeRoot).filter(x => fs.existsSync(path.join(nativeRoot, x, 'dispatch.json'))) : [];
assert(previous.length < (['r9','r10','r11'].includes(tranche)?1:contract.max_native_entries));
for (const name of previous) {
  const result = read(`${base}/native/${name}/runtime-result.json`);
  assert.equal(result.failure, null, 'Previous native error: branch stopped, no retry');
  assert.equal(result.finalization.cleanup_status, 'PASS');
}
if (!previous.length) assert.equal(slug, ['r18','r19','r21'].includes(tranche)?'tb-adoption-chat-360':['r16','r17'].includes(tranche)?'tb-health-360':['r14','r15'].includes(tranche)?'tb-vet-360':['r12','r13'].includes(tranche)?'tb-auth-360':'tb-home-pet-360', 'Declared first journey');
if(['r14','r15','r16','r17','r18','r19','r21'].includes(tranche))assert.equal(journey,nativeLimits.journeys[previous.length],'Declared ordered distinct journey');
assert(!fs.existsSync(out), 'No repeated journey/viewport'); fs.mkdirSync(out, {recursive:true});
assert.equal(read(`${base}/setup.json`).api, 35);
const lock = path.join(ROOT, 'mobile/.day122-closure-flutter.lock');
const lockFd = fs.openSync(lock, 'wx'); fs.writeFileSync(lockFd, JSON.stringify({pid:process.pid, run, at:new Date().toISOString()}));
let failure = null, finalization, child, logs, childPin, logsPin, done, logsDone;
let childClosed = false, logsClosed = false, exit = null, logExit = null;
let stdout, stderr, logOut, logErr;
const packets = [], pngs = [], metrics = [];
const started = new Date().toISOString();
try {
  shell(`wm size ${width * 3}x${height * 3}`); shell('wm density 480');
  shell('settings put system font_scale 1.0');
  const installed = adbCall(['-s', serial, 'install', '-r', path.join(ROOT, pin.apk.path)], {timeout:120000, encoding:'utf8'});
  assert(installed.includes('Success'));
  const apkPath = shell(`pm path ${pkg}`).split('\n')[0].replace('package:', '');
  assert.equal(shell(`sha256sum ${apkPath}`).split(/\s/)[0], pin.apk.sha256);
  write('installed', {path:apkPath, sha256:pin.apk.sha256, at:new Date().toISOString()});
  if(['r12','r13','r14','r15','r16','r17','r18','r19','r21'].includes(tranche)) {
    // Owned read-only AVD QA package only. Each fixture journey starts clean;
    // never reuse bridge ACK/pending state from the preceding journey.
    assert.equal(shell(`pm clear ${pkg}`),'Success','Independent QA app state required');
    write('fixture-reset',{package:pkg,serial,method:'pm clear',result:'Success',at:new Date().toISOString()});
  }
  shell(`run-as ${pkg} mkdir -p ${bridge}`);
  assert.equal(shell(`run-as ${pkg} ls ${bridge}`), '', 'Fresh app bridge');
  const identity = {run, journey, width, height, font_scale:1, apk_sha256:pin.apk.sha256, source_fingerprint:source};
  write('identity', identity);
  const remote = `/data/local/tmp/day122-${tranche}-identity.json`; push(path.join(out, 'identity.json'), remote);
  shell(`run-as ${pkg} cp ${remote} ${bridge}/identity.json`); shell(`rm ${remote}`);
  const args = ['drive', '--no-pub', '--driver=test_driver/day122_host_driver.dart',
    '--target=integration_test/day122_closure_journey_native_test.dart', `--use-application-binary=../${pin.apk.path}`, '-d', serial];
  write('dispatch', {started_at:started, identity, command:args, plan, adapter:ref(import.meta.filename),
    metrics_parser:ref('scripts/qa/day122-closure/native-metrics.mjs'), driver:ref('mobile/test_driver/day122_host_driver.dart'),
    proof_scope:'NATIVE_RENDER_WIDGET_ACTION_REHEARSAL_NOT_TALKBACK', native_corrections:0});
  logOut = fs.openSync(path.join(out, 'logcat.txt'), 'wx'); logErr = fs.openSync(path.join(out, 'logcat.stderr.log'), 'wx');
  logs = spawn(adb, ['-s', serial, 'logcat', '-v', 'threadtime', '-T', '1'], {windowsHide:true, stdio:['ignore',logOut,logErr]});
  logsDone = new Promise(resolve => logs.once('close', code => {logsClosed=true; logExit=code; resolve();}));
  logsPin = owner(logs.pid);
  stdout = fs.createWriteStream(path.join(out, 'drive.stdout.log'), {flags:'wx'});
  stderr = fs.createWriteStream(path.join(out, 'drive.stderr.log'), {flags:'wx'});
  assert(args.every(x => /^[a-zA-Z0-9_./=:-]+$/.test(x)));
  child = spawn('cmd.exe', ['/d','/s','/c', `D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],
    {cwd:path.join(ROOT,'mobile'), windowsHide:true, env:{...process.env,D122_HOST_OUTPUT:out}, stdio:['ignore','pipe','pipe']});
  child.stdout.pipe(stdout, {end:false}); child.stderr.pipe(stderr, {end:false});
  done = new Promise(resolve => child.once('close', code => {childClosed=true; exit=code??-1; resolve();}));
  childPin = owner(child.pid); write('writers', {driver:childPin, logcat:logsPin});
  const deadline = Date.now() + 240000;
  await collectCheckpoints({expected:plan.length, closed:() => childClosed, deadline,
    read:() => readPendingBridge(() => shell(`run-as ${pkg} cat ${pendingPath}`)),
    accept:async request => {
      if (request.sequence <= packets.length) return false;
      const index=packets.length, prefix=`${index+1}-${request.stage}`;
      let before;
      if(['r13','r14','r15','r16','r17','r18','r19','r21'].includes(tranche)) {
        const window=shell('dumpsys window displays'),size=shell('wm size'),density=shell('wm density');
        fs.writeFileSync(path.join(out,`${prefix}-windows-before.txt`),window,{flag:'wx'});
        write(`${prefix}-device-before`,{size,density});
        before=androidMetrics({window,size,density,packageName:pkg});
      }
      const png=adbCall(['-s',serial,'exec-out','screencap','-p'],{timeout:15000,maxBuffer:15e6});
      const packet={...request,host_capture_at:new Date().toISOString()};
      fs.writeFileSync(path.join(out, `${prefix}.png`),png,{flag:'wx'});
      write(`${prefix}-request`,packet); // Preserve first failure before validating.
      const window=shell('dumpsys window displays'), size=shell('wm size'), density=shell('wm density');
      fs.writeFileSync(path.join(out,`${prefix}-windows.txt`),window,{flag:'wx'});
      write(`${prefix}-device`,{size,density});
      const independent=androidMetrics({window,size,density,packageName:pkg});
      if(['r13','r14','r15','r16','r17','r18','r19','r21'].includes(tranche))write(`${prefix}-capture-bracket`,validateCaptureBracket(packet,before,independent));
      validateJourneyCheckpoint(packet,{...identity,stage_index:index,not_before:started,
        rescue_case_id:'11111111-1111-4111-8111-111111111111',metrics:independent},png);
      if(['r9','r10','r11','r12','r13','r14','r15','r16','r17','r18','r19','r21'].includes(tranche))validateFrameContext(packet,packets.at(-1)?.raster_fence.frame_number??-1);
      assert.deepEqual(JSON.parse(shell(`run-as ${pkg} cat ${bridge}/pending.json`)),request);
      const ack={run,sequence:request.sequence,id:request.id,stage:request.stage};
      write(`ack-${request.sequence}`,ack);
      const temp=`/data/local/tmp/day122-${tranche}-ack-${request.sequence}.json`;push(path.join(out,`ack-${request.sequence}.json`),temp);
      shell(`run-as ${pkg} cp ${temp} ${bridge}/ack-${request.sequence}.json`);shell(`rm ${temp}`);
      packets.push(packet);pngs.push(png);metrics.push(independent);
      console.log(`Captured ${journey}: ${request.stage}`);return true;
    }});
  await boundedStep(() => done, Math.max(1,deadline-Date.now()));
  assert.equal(exit,0,'Driver failed');
  write('complete',validateCompleteJourney(packets,{...identity,not_before:started,
    rescue_case_id:'11111111-1111-4111-8111-111111111111',metrics_by_stage:metrics},pngs));
  sourceGuard();
} catch (error) {failure=String(error.stack??error);}
finally {
  const steps=[];
  if(child) steps.push(['stop-driver',()=>stop(child,childPin,()=>childClosed)],['wait-driver',()=>done],
    ['stdout-flush',()=>{child.stdout.unpipe(stdout);return finishWritable(stdout);}],
    ['stderr-flush',()=>{child.stderr.unpipe(stderr);return finishWritable(stderr);}]);
  if(logs) steps.push(['stop-logcat',()=>stop(logs,logsPin,()=>logsClosed)],['wait-logcat',()=>logsDone],
    ['close-logcat',()=>{assert(logsClosed);fs.closeSync(logOut);fs.closeSync(logErr);}]);
  steps.push(['release-flutter-lock',()=>{fs.closeSync(lockFd);fs.unlinkSync(lock);}]);
  finalization=await finalizeRuntime({primaryFailure:failure,steps,save:value=>write('runtime-result',{
    started_at:started,finished_at:new Date().toISOString(),failure,exit_code:exit,logcat_exit:logExit,
    finalization:value,checkpoints:packets.length,expected:plan.length,talkback_acceptance:false,visual_review:'REQUIRED',day122:'BLOCKED',day123:'NOT_STARTED'})});
}
assert.equal(failure,null);assert.equal(finalization.cleanup_status,'PASS');
console.log('Native-render journey transport complete; original-resolution visual review required. Not TalkBack acceptance.');

