import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync, execFileSync} from 'node:child_process';
import {ROOT, read, ref, inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {inspectApk, requiredRepoAssets} from './runtime-guards.mjs';
import {validateClosureCheckpoint} from './checkpoint.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r5';
const out=path.join(ROOT,rel),write=(name,obj)=>fs.writeFileSync(path.join(out,name),JSON.stringify(obj,null,2)+'\n',{flag:'wx'});
assert(!fs.existsSync(path.join(out,'verification.json')),'Immutable verification already exists');
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const current=inventory(),original=current.filter(file=>baseline.source.some(pin=>pin.path===file.path));
assert.equal(original.length,852);assert.equal(fingerprint(original),baseline.source_fingerprint);
const apk=read(`${rel}/apk.json`);assert.deepEqual(ref(apk.apk.path),apk.apk);
for(const pin of apk.inputs)assert.deepEqual(ref(pin.path),pin,'Mobile input drift');
const packaged=inspectApk(fs.readFileSync(path.join(ROOT,apk.apk.path)),requiredRepoAssets(ROOT));
assert.equal(packaged.verified.length,45);
const runtime=read(`${rel}/runtime-result.json`),dispatch=read(`${rel}/dispatch.json`);
assert.equal(runtime.checkpoints,3);assert.equal(runtime.exit_code,0);assert(runtime.failure);
assert.equal(runtime.finalization.execution_status,'FAIL');
assert.equal(read(`${rel}/cleanup.json`).decision,'PASS');
for(const [i,stage] of ['top','middle','end'].entries()){
 const packet=read(`${rel}/${i+1}-${stage}.json`);
 assert.deepEqual(ref(packet.png.path),packet.png);
 validateClosureCheckpoint(packet,{...dispatch.identity,id:'ANDROID-DT-08-360x800',
  screen:'RescueReportReviewSheet',stage,width:360,height:800,font_scale:1,
  not_before:dispatch.started_at,required_keys:['rescue-report-review-sheet'],required_text:['Kiểm tra tin báo mất']},
  fs.readFileSync(path.join(ROOT,packet.png.path)));
}
const args=['--test','scripts/qa/day122-closure/checkpoint.test.mjs',
 'scripts/qa/day122-closure/runtime-guards.test.mjs','scripts/qa/day122-closure/process-lifecycle.test.mjs'];
const started=new Date().toISOString();
const regression=spawnSync(process.execPath,args,{cwd:ROOT,encoding:'utf8',timeout:30000,windowsHide:true});
for(const name of ['stdout','stderr'])fs.writeFileSync(path.join(out,`local/regression-56.${name}.log`),regression[name]??'',{flag:'wx'});
write('local/regression-56.json',{command:[process.execPath,...args],started_at:started,finished_at:new Date().toISOString(),
 exit_code:regression.status,inputs:['checkpoint.mjs','checkpoint.test.mjs','runtime-guards.mjs','runtime-guards.test.mjs',
 'process-lifecycle.mjs','process-lifecycle.test.mjs','canary.mjs'].map(file=>ref(`scripts/qa/day122-closure/${file}`)),
 evidence:['stdout','stderr'].map(name=>ref(`${rel}/local/regression-56.${name}.log`)),proof:'LOCAL_ONLY_NOT_ANDROID_ACCEPTANCE'});
assert.equal(regression.status,0);assert(regression.stdout.includes('tests 56'));assert(regression.stdout.includes('fail 0'));
const adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const devices=execFileSync(adb,['devices','-l'],{encoding:'utf8',timeout:10000});
assert(!/^emulator-5556\s/m.test(devices),'Owned serial remains');
const host=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',
 "$p=Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue; if($p){throw 'Lane ports remain'}; if(Test-Path -LiteralPath 'D:/My Playground/PawMate/mobile/.day122-closure-flutter.lock'){throw 'Flutter lock remains'}; 'ports_absent_lock_absent'"],
 {encoding:'utf8',timeout:10000,windowsHide:true});
assert(host.includes('ports_absent_lock_absent'));
const log=fs.readFileSync(path.join(out,'logcat.txt'),'utf8').split(/\r?\n/);
const fatal=log.flatMap((line,i)=>/FATAL EXCEPTION|ANR in|\[ERROR:flutter|EXCEPTION CAUGHT|Unhandled Exception|MissingPluginException|PlatformException|RenderFlex overflowed/.test(line)?[{line:i+1,text:line}]:[]);
assert(fatal.some(item=>item.text.includes('ANR in com.google.android.apps.photos')),'Preserve actual ANR evidence');
write('diagnostics.json',{verdict:'DATA_OR_ENV_FAILURE_REQUIRES_TRIAGE',raw:ref(`${rel}/logcat.txt`),findings:fatal,
 no_zero_anr_claim:true,device_clock_not_assumed_host_clock:true,
 note:'Photos PID3819 startup ANR retained. No automatic exclusion or full campaign diagnostic acceptance.'});
write('visual-observation.json',{case_id:'ANDROID-DT-08-360x800',reviewer:'Current PM direct original-resolution inspection; not independent review',
 method:'Three original1080x2400 PNGs opened; source RescueReportReviewSheet inspected',
 source:ref('mobile/lib/features/rescue/presentation/rescue_report_review_sheet.dart'),
 observed:'Correct sheet. Pet summary/privacy/media confirmation/two CTA visible across top and end. No critical overflow seen in captured content. Middle and end identical; counted once.',
 images:['1-top','2-middle','3-end'].map(name=>ref(`${rel}/${name}.png`)),
 disposition:'STATIC_VISUAL_SUPPORT_ONLY',native_runtime:'INVALID_RUN_HOST_RACE',talkback:'NOT_RUN',
 historical_row_unchanged:true});
const textExtensions=/\.(json|log|txt|md)$/;
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?files(path.join(dir,entry.name)):[path.join(dir,entry.name)]);}
const paths=files(out).sort();
const suspect=paths.filter(file=>textExtensions.test(file)&&/(?:AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{20,}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/.test(fs.readFileSync(file,'utf8')));
assert.equal(suspect.length,0,'Suspected credential: do not publish');
const before=paths.map(ref);await new Promise(resolve=>setTimeout(resolve,200));
for(const pin of before)assert.deepEqual(ref(pin.path),pin,'Active writer/artifact drift');
write('manifest.json',{at:new Date().toISOString(),artifacts:before,
 outside_run_refs:['docs/qa/day122/DAY122_CLOSURE_R5_PROGRESS_20261021.md','docs/goals/day122-android-closure/state.yaml',
 'scripts/qa/day122-closure/verify-r5.mjs'].map(ref),
 scope:'R5 progress evidence only, not acceptance manifest',secret_scan:'No matches for bounded credential patterns; not a comprehensive PII audit; not uploaded'});
write('verification.json',{at:new Date().toISOString(),mechanical_checks:'PASS',protected_source:{files:852,fingerprint:fingerprint(original),unchanged:true},
 packaging_assets:45,mobile_input_pins:apk.inputs.length,local_tests:{pass:56,fail:0},checkpoints_validated:3,
 device_cleanup:'PASS_RESTORE_READBACK_AND_SERIAL_PORTS_ABSENT',writer_finalization:runtime.finalization.cleanup_status,
 diagnostic_verdict:'DATA_OR_ENV_FAILURE_REQUIRES_TRIAGE',acceptance:'BLOCKED',day123:'NOT_STARTED',
 corrected_host_native_revalidation:'NOT_RUN',runner_current_version_not_claimed_pre_dispatch_pin:true,manifest:ref(`${rel}/manifest.json`)});
console.log(JSON.stringify({mechanical_checks:'PASS',local_tests:56,source852:'UNCHANGED',device_cleanup:'PASS',acceptance:'BLOCKED',manifest:ref(`${rel}/manifest.json`)}));
