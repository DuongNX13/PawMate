import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const parse = s=>JSON.parse(s.replace(/^\uFEFF/,''));
export function projectOwner(owner,live,run){
  assert(/^closure-e3-\d{8}-[a-z0-9]+$/.test(run));
  assert(Number.isInteger(owner.pid)&&owner.pid===live.pid&&owner.parent_pid===live.parent_pid);
  assert.equal(owner.serial,'emulator-5556');
  assert.equal(owner.command_line,live.command_line);
  assert.equal(owner.creation_date,live.creation_date);
  assert.equal(owner.executable.toLowerCase().replaceAll('\\','/'),live.executable.toLowerCase().replaceAll('\\','/'));
  assert(owner.args.includes('-read-only')&&owner.args.includes('-no-snapshot-save'));
  assert.equal(owner.args.at(-1),`D:/mp/PawMate/_scratch/${run}-avd/PawMate_API_35.avd`);
  assert.equal(owner.config,`${owner.args.at(-1)}/config.ini`);
  return {...owner,run_id:run,authority:'EXACT_OWNED_EMULATOR_PROCESS',grpc_port:8554};
}
export function publishOwner(output,run){
  const owner=parse(fs.readFileSync(path.join(output,'owner.json'),'utf8'));
  assert(Number.isSafeInteger(owner.pid)&&owner.pid>0);
  const live=parse(execFileSync('pwsh.exe',['-NoProfile','-NonInteractive','-Command',
    `$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${owner.pid}';if(-not $p){exit 1};@{pid=$p.ProcessId;parent_pid=$p.ParentProcessId;command_line=$p.CommandLine;creation_date=$p.CreationDate.ToUniversalTime().ToString('o');executable=$p.ExecutablePath}|ConvertTo-Json -Compress`],
    {encoding:'utf8',timeout:9000,windowsHide:true}));
  const receipt=projectOwner(owner,live,run);
  fs.writeFileSync(path.join(output,'device-owner.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
  return receipt;
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  publishOwner(process.argv[2],process.argv[3]);
}
