// Emergency cleanup only: Start spawned the emulator before owner serialization failed.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r10',out=path.join(ROOT,rel);
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
assert(!fs.existsSync(path.join(out,'manifest.json')));
assert(!fs.existsSync(path.join(out,'owner.json')));
assert(!fs.existsSync(path.join(out,'setup.json')));
assert(!fs.existsSync(path.join(out,'device-before.json')));
const coordinator=read(`${rel}/coordinator-owner.json`),contract=read(`${rel}/contract.json`);
assert.match(read(`${rel}/native-envelope-result.json`).failure,/Get-FileHash/);
function ps(command) {
 const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true,timeout:10000});
 assert.equal(result.status,0,result.stderr);return JSON.parse(result.stdout);
}
const live=ps("$p=@(Get-CimInstance Win32_Process | Where-Object {$_.Name -match '^(emulator|qemu-system).*'} | ForEach-Object {@{pid=$_.ProcessId;parent=$_.ParentProcessId;created=$_.CreationDate.ToUniversalTime().ToString('o');exe=$_.ExecutablePath;cmd=$_.CommandLine}});ConvertTo-Json -InputObject $p -Depth 4 -Compress");
const root=live.find(p=>p.parent===coordinator.pid&&p.exe?.replaceAll('\\','/').endsWith('/emulator/emulator.exe'));
assert(root,'Owned emulator not uniquely identified');
assert.equal(live.filter(p=>p.parent===coordinator.pid).length,1);
assert(Date.parse(root.created)>=Date.parse(coordinator.created));
assert.match(root.cmd,/-avd PawMate_API_35 -port 5556 -read-only -no-snapshot-load -no-snapshot-save/);
const child=live.find(p=>p.parent===root.pid);assert(child);assert.match(child.cmd,/-port 5556/);
const ports=ps('$p=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue|ForEach-Object{@{port=$_.LocalPort;pid=$_.OwningProcess}});ConvertTo-Json -InputObject $p -Compress');
assert(ports.length>0&&ports.every(p=>p.pid===child.pid));
write('preowner-cleanup-ownership.json',{at:new Date().toISOString(),root,child,ports,coordinator,
 reason:'Start-Process completed, then owner serialization failed at Get-FileHash; Setup never dispatched'});
const adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const result=spawnSync(adb,['-s','emulator-5556','emu','kill'],{encoding:'utf8',windowsHide:true,timeout:10000});
write('preowner-kill-command.json',{at:new Date().toISOString(),command:[adb,'-s','emulator-5556','emu','kill'],exit_code:result.status,stdout:result.stdout,stderr:result.stderr});
assert.equal(result.status,0,'Owned console kill failed; no broad kill');
let absent=false,probe;
for(let i=0;i<50;i++) {
 probe=ps(`$p=@(Get-CimInstance Win32_Process|Where-Object{$_.ProcessId -in @(${root.pid},${child.pid})}|ForEach-Object{@{pid=$_.ProcessId;created=$_.CreationDate.ToUniversalTime().ToString('o')}});$ports=@(Get-NetTCPConnection -LocalPort 5556,5557 -State Listen -ErrorAction SilentlyContinue);@{processes=$p;ports=$ports.Count}|ConvertTo-Json -Depth 4 -Compress`);
 if(probe.processes.length===0&&probe.ports===0){absent=true;break;}
 await new Promise(resolve=>setTimeout(resolve,200));
}
assert(absent,'Owned process/port cleanup not proved');
const devices=spawnSync(adb,['devices','-l'],{encoding:'utf8',windowsHide:true,timeout:10000});
assert.equal(devices.status,0);assert(!/^emulator-5556\s/m.test(devices.stdout));
assert.deepEqual(ref(contract.avd_config.path),contract.avd_config);
write('preowner-cleanup-validation.json',{at:new Date().toISOString(),decision:'PASS_OWNED_RESOURCE_CLEANUP_ONLY',
 owner_receipt_missing:true,reconstructed_owner:ref(`${rel}/preowner-cleanup-ownership.json`),
 settings_restore:'NOT_APPLICABLE_SETUP_NOT_DISPATCHED_NO_LANE_SETTINGS_MUTATION',
 original_settings_baseline:'NOT_CAPTURED_NOT_CLAIMED',original_avd_config_unchanged:true,
 owned_processes_absent:true,serial_absent:true,ports_absent:true,probe,devices:devices.stdout,
 shared_adb_retained:true,acceptance:'NOT_RUN',day122:'BLOCKED'});
console.log('PASS_OWNED_RESOURCE_CLEANUP_ONLY');
