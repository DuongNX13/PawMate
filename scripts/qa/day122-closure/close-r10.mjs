// Close the stopped R10, never dispatch build/device work or relabel acceptance.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r10',out=path.join(ROOT,rel);
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const check=pin=>assert.deepEqual(ref(pin.path),pin,`Changed: ${pin.path}`);
assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed run');
assert(!fs.existsSync(path.join(ROOT,'mobile/.day122-closure-flutter.lock')),'Active Flutter lock');
const contract=read(`${rel}/contract.json`),preflight=read(`${rel}/preflight.json`);
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(pin=>baseline.source.some(old=>old.path===pin.path));
assert.equal(source.length,852);assert.equal(fingerprint(source),contract.source_fingerprint);
contract.historical_manifests.forEach(check);check(contract.avd_config);check(preflight.original_gate);
preflight.inputs.forEach(check);
const copies=read(`${rel}/source-copy.json`).files;assert(copies.length>1000);
copies.forEach(file=>{check(file.source);check(file.copy);});
const apk=read(`${rel}/apk.json`);check(apk.apk);apk.inputs.forEach(check);check(apk.packaging);
for(const name of ['prepare-command','build-command','qa-build','offline-pub'])assert.equal(read(`${rel}/${name}.json`).exit_code,0,name);
assert.equal(read(`${rel}/build-command.json`).classification,'PASS');
const coordinator=read(`${rel}/coordinator.json`);assert.equal(coordinator.exit_code,1);coordinator.logs.forEach(check);
const result=read(`${rel}/native-envelope-result.json`);assert.match(result.failure,/Get-FileHash/);
assert.equal(result.cleanup_failure,null); // This null did not mean cleanup ran: no owner receipt existed.
for(const file of ['owner.json','setup.json','device-before.json','native'])assert(!fs.existsSync(path.join(out,file)),file);
const cleanup=read(`${rel}/preowner-cleanup-validation.json`);check(cleanup.reconstructed_owner);
assert.equal(cleanup.decision,'PASS_OWNED_RESOURCE_CLEANUP_ONLY');
const ownership=read(`${rel}/preowner-cleanup-ownership.json`);
assert.equal(read(`${rel}/preowner-kill-command.json`).exit_code,0);
const ps=`$p=@(Get-CimInstance Win32_Process|Where-Object{$_.ProcessId -in @(${ownership.root.pid},${ownership.child.pid},${ownership.coordinator.pid})}|ForEach-Object{@{pid=$_.ProcessId;created=$_.CreationDate.ToUniversalTime().ToString('o')}});$ports=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue);@{processes=$p;ports=$ports.Count}|ConvertTo-Json -Depth 4 -Compress`;
const probe=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',ps],{encoding:'utf8',windowsHide:true,timeout:10000});
assert.equal(probe.status,0);const live=JSON.parse(probe.stdout);
// A reused PID is not an owned active writer. Retain the probe without terminating it.
for(const process of live.processes){const old=[ownership.root,ownership.child,ownership.coordinator].find(p=>p.pid===process.pid);assert.notEqual(process.created,old.created,'Owned process still present');}
assert.equal(live.ports,0);
const devices=spawnSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',windowsHide:true,timeout:10000});
assert.equal(devices.status,0);assert(!/^emulator-5556\s/m.test(devices.stdout));
write('cleanup-provenance-validation.json',{at:new Date().toISOString(),decision:'PASS_PROVENANCE_AND_OWNED_RESOURCE_CLEANUP_ONLY',
 protected_files:852,source_fingerprint:fingerprint(source),source_copy_files:copies.length,apk:apk.apk,
 historical_pins_unchanged:true,original_gate_unchanged:true,avd_config_unchanged:true,
 live_read_only_probe:live,devices:devices.stdout,cleanup:ref(`${rel}/preowner-cleanup-validation.json`),
 settings_restore:'NOT_CLAIMED_NO_BASELINE_SETUP_NOT_DISPATCHED',historical_r8_cleanup:'INCONCLUSIVE_UNCHANGED'});
write('acceptance-validation.json',{at:new Date().toISOString(),decision:'FAIL_TEST_DEFECT',day122:'BLOCKED',day123:'NOT_STARTED',
 builds:1,boots:1,native_entries:0,native_corrections:0,checkpoints:0,required_canary_checkpoints:3,
 first_failure:result.failure,classification:'BOOTSTRAP_AFTER_SPAWN_BEFORE_OWNER_RECEIPT',
 remaining:'Native frame-ID proof, full responsive/stress/visual/TalkBack/system/diagnostics unchanged',
 accepted_responsive_delta:0,talkback_delta:0,system_permission_delta:0,
 strict_diagnostics:'NOT_RUN_NO_APP_ENTRY',budget:'STOPPED_AT_FIRST_FAILURE_NO_RETRY',
 closure_after_interruption:true,closure_is_not_budget_extension:true});
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const files=walk(out).sort(),artifacts=files.map(ref);
const pattern=/(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
for(const file of files.filter(file=>/\.(json|log|txt|md|dart|mjs|ps1)$/.test(file))){const bytes=fs.readFileSync(file),text=bytes[0]===255&&bytes[1]===254?bytes.toString('utf16le'):bytes.toString('utf8');assert(!pattern.test(text),'Potential credential; stop publication');}
await new Promise(resolve=>setTimeout(resolve,250));artifacts.forEach(check);
const outside=['docs/qa/day122/DAY122_CLOSURE_R10_ANDROID_20261021.md','docs/goals/day122-android-closure/state.yaml',
 'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','scripts/qa/day122-closure/close-r10.mjs',
 'scripts/qa/day122-closure/cleanup-r10-preowner.mjs'].map(ref);
write('manifest.json',{at:new Date().toISOString(),scope:'STOPPED_R10_FIRST_FAILURE_PRESERVED',artifacts,outside_run_snapshot_refs:outside,
 acceptance:'FAIL_TEST_DEFECT',cleanup:'PASS_OWNED_RESOURCE_CLEANUP_ONLY',day122:'BLOCKED',day123:'NOT_STARTED',
 writer_stability_checked:true,scan:'Bounded credential patterns only; not a full PII audit; no upload'});
const manifest=ref(`${rel}/manifest.json`);artifacts.forEach(check);check(manifest);
write('publication-validation.json',{at:new Date().toISOString(),decision:'PASS_STOPPED_RUN_PUBLICATION_ONLY',manifest,
 artifacts:artifacts.length,acceptance:'FAIL_TEST_DEFECT',cleanup:'PASS_OWNED_RESOURCE_CLEANUP_ONLY',day122:'BLOCKED',day123:'NOT_STARTED'});
console.log(JSON.stringify({manifest,artifacts:artifacts.length,acceptance:'FAIL_TEST_DEFECT',cleanup:'PASS_OWNED_RESOURCE_CLEANUP_ONLY'}));
