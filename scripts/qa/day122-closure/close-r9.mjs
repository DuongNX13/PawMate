// Failed canary closure: publication/provenance can pass while acceptance fails.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9',out=path.join(ROOT,rel);
const native=`${rel}/native/tb-home-pet-360`;
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const check=pin=>assert.deepEqual(ref(pin.path),pin,`Changed ${pin.path}`);
assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed run');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')),'Active Flutter writer');
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(pin=>baseline.source.some(old=>old.path===pin.path));
assert.equal(source.length,852);assert.equal(fingerprint(source),baseline.source_fingerprint);
read(`${rel}/contract.json`).historical_manifests.forEach(check);
const local=read(`${rel}/local-publication-validation.json`);check(local.manifest);
read(`${rel}/local-manifest.json`).artifacts.forEach(check);
const copies=read(`${rel}/source-copy.json`).files;
assert.equal(copies.length,1334);copies.forEach(file=>{check(file.copy);check(file.source);});
const apk=read(`${rel}/apk.json`);check(apk.apk);
assert.equal(read(`${rel}/qa-build.json`).exit_code,0);
assert.equal(read(`${native}/installed.json`).sha256,apk.apk.sha256);
const result=read(`${native}/runtime-result.json`);
assert.equal(result.exit_code,1);assert.equal(result.checkpoints,0);assert.equal(result.expected,3);
assert.equal(result.finalization.cleanup_status,'PASS');
const appLog=fs.readFileSync(path.join(ROOT,native,'drive.stdout.log'),'utf8');
assert.match(appLog,/Native raster timing deadline: home-first-pet-selected/);
assert.match(appLog,/Missing raster evidence/);
assert.match(result.failure,/run-as: couldn't stat/);
const cleanup=read(`${rel}/cleanup.json`);assert.equal(cleanup.decision,'PASS');
for(const key of ['settings_restored_readback','avd_config_unchanged','serial_absent','owner_pid_absent','ports_absent'])assert.equal(cleanup[key],true);
assert.equal(read(`${rel}/restore.json`).decision,'PASS');
const owner=read(`${rel}/owner.json`),writers=read(`${native}/writers.json`);
const pids=[owner.pid,writers.driver.pid,writers.logcat.pid,25132];
const probe=`$ErrorActionPreference='Stop';$p=@(${pids.join(',')});$found=@($p|ForEach-Object{if(Get-Process -Id $_ -ErrorAction SilentlyContinue){$_}});$ports=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue);[pscustomobject]@{pids_present=$found;ports_present=$ports.Count}|ConvertTo-Json -Compress`;
const live=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',probe],{encoding:'utf8',windowsHide:true,timeout:10000}));
assert.equal(live.pids_present.length,0);assert.equal(live.ports_present,0);
const devices=execFileSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',windowsHide:true,timeout:10000});
assert(!/^emulator-5556\s/m.test(devices));
assert.equal(ref(owner.config).sha256,owner.config_hash);
write('cleanup-provenance-validation.json',{at:new Date().toISOString(),decision:'PASS',source_files:852,
 source_fingerprint:fingerprint(source),source_copy_files:1334,apk:apk.apk,installed_hash_matches:true,
 live_read_only_probe:live,adb_devices:devices,cleanup:ref(`${rel}/cleanup.json`),local_manifest_unchanged:true,
 historical_r8_cleanup:'INCONCLUSIVE_NOT_RELABELLED',scope:'R9 owned resources and source only'});
const raw=fs.readFileSync(path.join(ROOT,native,'logcat.txt'),'utf8').split(/\r?\n/);
write('acceptance-validation.json',{at:new Date().toISOString(),decision:'FAIL_TEST_DEFECT',day122:'BLOCKED',
 day123:'NOT_STARTED',checkpoints:0,required_canary_checkpoints:3,accepted_responsive_delta:0,talkback_delta:0,
 first_app_failure:'Native raster timing deadline: home-first-pet-selected',secondary:['Missing raster evidence',result.failure],
 frame_timing_root_cause:'NOT_ESTABLISHED: no timing samples logged; cannot distinguish missing callback from mismatched timestamp',
 diagnostic_matches:raw.map((text,i)=>({line:i+1,text})).filter(row=>/FATAL EXCEPTION|ANR in|Fatal signal|E\/flutter|Unhandled Exception|PlatformException|Native raster timing deadline|Missing raster evidence/i.test(row.text)),
 strict_diagnostics:'NOT_PASS',logcat_exit:result.logcat_exit,builds:1,boots:1,native_entries:1,native_corrections:0,
 budget:'EXHAUSTED_NO_RETRY',remaining:'Whole Day122 responsive/stress/genuine TalkBack/permission/diagnostics unchanged'});
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const files=walk(out).sort(),artifacts=files.map(ref);
const secret=/(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
for(const file of files.filter(file=>/\.(json|log|txt|md|dart|mjs|ps1)$/.test(file))){
 const bytes=fs.readFileSync(file),text=bytes[0]===255&&bytes[1]===254?bytes.toString('utf16le'):bytes.toString('utf8');
 assert(!secret.test(text),'Potential secret, do not publish');
}
await new Promise(resolve=>setTimeout(resolve,200));artifacts.forEach(check);
const outside=['docs/qa/day122/DAY122_CLOSURE_R9_ANDROID_20261021.md','docs/goals/day122-android-closure/state.yaml',
 'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','scripts/qa/day122-closure/Invoke-R9Canary.ps1',
 'scripts/qa/day122-closure/Continue-R9AfterBoot.ps1','scripts/qa/day122-closure/close-r9.mjs'].map(ref);
write('manifest.json',{at:new Date().toISOString(),scope:'FAILED_R9_CANARY_PRESERVED',artifacts,outside_run_snapshot_refs:outside,
 acceptance:'FAIL_TEST_DEFECT',day122:'BLOCKED',cleanup:'PASS_R9_ONLY',writer_stability_checked:true,
 scan:'Bounded credential patterns including UTF16 text; no full PII audit and no upload'});
const manifest=ref(`${rel}/manifest.json`);artifacts.forEach(check);check(manifest);
write('publication-validation.json',{at:new Date().toISOString(),decision:'PASS_FAILED_RUN_PUBLICATION_ONLY',manifest,
 artifacts:artifacts.length,acceptance:'FAIL_TEST_DEFECT',cleanup:'PASS_R9_ONLY',day122:'BLOCKED',day123:'NOT_STARTED'});
console.log(JSON.stringify({manifest,artifacts:artifacts.length,acceptance:'FAIL_TEST_DEFECT',cleanup:'PASS_R9_ONLY'}));
