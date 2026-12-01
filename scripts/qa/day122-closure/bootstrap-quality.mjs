// Local validation only. No device/build entrypoint is authorized here.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-bootstrap',out=path.join(ROOT,rel);
assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed diagnostic');
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const inputs=['DeviceCanary.ps1','DeviceBootstrap.ps1','Test-DeviceBootstrap.ps1','bootstrap-local.mjs','bootstrap-quality.mjs'].map(p=>`scripts/qa/day122-closure/${p}`);
function run(name,exe,args,{expected=0,oracle,timeout=30000,cwd=ROOT}={}) {
 const prefix=path.join(out,name);assert(!fs.existsSync(prefix+'.json'),'No repeated quality command');
 const at=new Date().toISOString();const r=spawnSync(exe,args,{cwd,encoding:'utf8',windowsHide:true,timeout,maxBuffer:4e6});
 for(const c of ['stdout','stderr'])fs.writeFileSync(prefix+`.${c}.log`,r[c]??'',{flag:'wx'});
 const receipt={started_at:at,finished_at:new Date().toISOString(),command:[exe,...args],cwd,exit_code:r.status,error:r.error?.message??null,
  inputs:inputs.map(ref),logs:['stdout','stderr'].map(c=>ref(prefix+`.${c}.log`)),native_dispatched:false};
 fs.writeFileSync(prefix+'.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
 assert.equal(r.status,expected,name);assert(!r.error,name);if(oracle)assert((r.stdout+r.stderr).includes(oracle),`${name} missing oracle`);
 console.log(JSON.stringify({name,exit:r.status}));return r;
}
const syntax=`$ErrorActionPreference='Stop';foreach($file in @('DeviceCanary.ps1','DeviceBootstrap.ps1','Test-DeviceBootstrap.ps1')){$tokens=$null;$errors=$null;[Management.Automation.Language.Parser]::ParseFile((Join-Path 'scripts/qa/day122-closure' $file),[ref]$tokens,[ref]$errors)|Out-Null;if($errors.Count){throw ($errors|Out-String)}};'PS_PARSE_PASS_3'`;
run('quality-syntax',ps,['-NoProfile','-NonInteractive','-Command',syntax],{oracle:'PS_PARSE_PASS_3'});
run('quality-js-syntax',process.execPath,['--check','scripts/qa/day122-closure/bootstrap-local.mjs']);
run('quality-js-quality-syntax',process.execPath,['--check','scripts/qa/day122-closure/bootstrap-quality.mjs']);
const tests=fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(p=>p.endsWith('.test.mjs')).map(p=>`scripts/qa/day122-closure/${p}`);
run('quality-node',process.execPath,['--test','--experimental-test-coverage',...tests],{oracle:'tests 108'});
run('quality-sealed-guard',ps,['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/DeviceCanary.ps1',
 '-Phase','Start','-EvidenceRoot',path.join(ROOT,'output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r10')],{expected:1,oracle:'Sealed run is immutable'});
const helper=fs.readFileSync(path.join(ROOT,inputs[1]),'utf8'),caller=fs.readFileSync(path.join(ROOT,inputs[0]),'utf8');
assert(helper.indexOf('config_hash=(Get-Day122ConfigHash $Config)')<helper.indexOf('$process=Start-Process'));
assert(caller.includes('$owner=Start-Day122OwnedProcess'));
assert(!caller.includes('Get-FileHash'));
assert(caller.indexOf('if(-not [IO.File]::Exists("$out/device-before.json"))')<caller.indexOf('$snapshot=Get-Content "$out/device-before.json"'));
const owner=read(`${rel}/final-cases/successful-owner-and-exact-cleanup/owner.json`);
const config=fs.readFileSync(path.join(out,'final-cases/successful-owner-and-exact-cleanup/config.ini'));
assert.equal(owner.config_hash,createHash('sha256').update(config).digest('hex'));
fs.writeFileSync(path.join(out,'structural-integration.json'),JSON.stringify({at:new Date().toISOString(),decision:'PASS_STATIC_ONLY',
 dependency_hash_before_spawn:true,caller_delegates_helper:true,no_GetFileHash_in_caller:true,early_cleanup_branch_present:true,
 config_hash_independently_checked_with_Node:true,not_emulator_rollback_proof:true},null,2)+'\n',{flag:'wx'});
const audit=run('dependency-audit',process.env.ComSpec??'C:/Windows/System32/cmd.exe',['/d','/c','npm.cmd audit --json --ignore-scripts'],
 {expected:1,cwd:path.join(ROOT,'backend')});
const parsed=JSON.parse(audit.stdout);assert(parsed.metadata?.vulnerabilities,'Missing registry audit');
fs.writeFileSync(path.join(out,'dependency-summary.json'),JSON.stringify({at:new Date().toISOString(),vulnerabilities:parsed.metadata.vulnerabilities,
 automatic_fixes:0,inputs:['backend/package.json','backend/package-lock.json','mobile/pubspec.lock'].map(ref)},null,2)+'\n',{flag:'wx'});
assert.equal(parsed.metadata.vulnerabilities.high,0);assert.equal(parsed.metadata.vulnerabilities.critical,0);
console.log('LOCAL_QUALITY_COMPLETE_NO_NATIVE');
