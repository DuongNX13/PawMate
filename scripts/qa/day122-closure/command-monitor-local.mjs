import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261021-command-monitor';
const out=path.join(ROOT,rel),mode=process.argv[2];
const write=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
if(mode==='prepare') {
  assert(!fs.existsSync(out),'Fresh root required');fs.mkdirSync(path.join(out,'rollback'),{recursive:true});
  const source='scripts/qa/day122-closure/Invoke-R9Canary.ps1';
  fs.copyFileSync(path.join(ROOT,source),path.join(out,'rollback/Invoke-R9Canary.ps1'));
  const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
  const pins=inventory().filter(pin=>baseline.source.some(old=>old.path===pin.path));
  assert.equal(pins.length,852);assert.equal(fingerprint(pins),'4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36');
  const historical=['closure-20261021-r9','diagnostic-20261021-frame-identity'].map(name=>ref(`output-evidence/ui-v033-v034-runtime/day-122/${name}/manifest.json`));
  write('contract.json',{at:new Date().toISOString(),scope:'LOCAL_PROCESS_MONITOR_ONLY',max_builds:0,max_boots:0,max_native_entries:0,
    model_api_calls:0,max_corrections_per_class:1,source:{files:pins.length,fingerprint:fingerprint(pins)},historical,
    rollback:ref(`${rel}/rollback/Invoke-R9Canary.ps1`),hypotheses:[
      'Inherited pipe handles can outlive exited root; synthetic fixture should show exit before EOF',
      'Real DeviceCanary already redirects emulator output; actual R9 handle owner remains unproved',
      'Unbounded root WaitForExit is a separate monitor risk']});
} else if(['red','red-corrected','green','green-corrected'].includes(mode)) {
  assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed');
  const args=['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/Test-CommandMonitor.ps1',
    '-Mode',mode,'-EvidenceRoot',out,'-NodePath',process.execPath];
  const start=new Date().toISOString();
  const result=spawnSync('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',args,{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:2*1024*1024});
  fs.writeFileSync(path.join(out,`${mode}.stdout.log`),result.stdout??'',{flag:'wx'});
  fs.writeFileSync(path.join(out,`${mode}.stderr.log`),result.stderr??'',{flag:'wx'});
  write(`${mode}.json`,{started_at:start,finished_at:new Date().toISOString(),command:args,exit_code:result.status,signal:result.signal,error:result.error?.message??null,
    inputs:['scripts/qa/day122-closure/Test-CommandMonitor.ps1','scripts/qa/day122-closure/command-monitor-fixture.mjs','scripts/qa/day122-closure/command-monitor-fixture.ps1',...(mode.startsWith('green')?['scripts/qa/day122-closure/CommandMonitor.ps1']:[])].map(ref),
    logs:[ref(`${rel}/${mode}.stdout.log`),ref(`${rel}/${mode}.stderr.log`)],native_dispatched:false});
  console.log(JSON.stringify({mode,exit:result.status,stdout:result.stdout,stderr:result.stderr}));
  if(result.status!==(mode.startsWith('green')?0:1)||result.error||mode.startsWith('red')&&!result.stdout?.includes('RED: exited root still waits'))process.exitCode=1;
} else if(mode==='quality') {
  assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed');
  const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
  const psFiles=['CommandMonitor.ps1','Test-CommandMonitor.ps1','command-monitor-fixture.ps1','Invoke-R9Canary.ps1'];
  const syntax=`$ErrorActionPreference='Stop';foreach($name in @(${psFiles.map(file=>`'${file}'`).join(',')})){$tokens=$null;$errors=$null;[Management.Automation.Language.Parser]::ParseFile((Join-Path 'scripts/qa/day122-closure' $name),[ref]$tokens,[ref]$errors)|Out-Null;if($errors.Count){throw ($errors|Out-String)}};'PS_SYNTAX_PASS_4'`;
  const tests=fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(name=>name.endsWith('.test.mjs')).map(name=>`scripts/qa/day122-closure/${name}`);
  const receipts=[];
  for(const [name,exe,args,expected,signal,timeout] of [
    ['syntax',ps,['-NoProfile','-NonInteractive','-Command',syntax],0,'PS_SYNTAX_PASS_4',10000],
    ['final',ps,['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/Test-CommandMonitor.ps1','-Mode','final','-EvidenceRoot',out,'-NodePath',process.execPath],0,'GREEN: bounded root/EOF',20000],
    ['sealed-guard',ps,['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/Invoke-R9Canary.ps1','-ProbeProcessOnly'],1,'R9 sealed and budget exhausted',10000],
    ['node',process.execPath,['--test','--experimental-test-coverage',...tests],0,'tests 108',30000],
  ]) {
    const artifact=`quality-${name}`;
    for(const channel of ['stdout','stderr'])assert(!fs.existsSync(path.join(out,`${artifact}.${channel}.log`)),'No repeated quality command');
    const result=spawnSync(exe,args,{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout,maxBuffer:4*1024*1024});
    for(const channel of ['stdout','stderr'])fs.writeFileSync(path.join(out,`${artifact}.${channel}.log`),result[channel]??'',{flag:'wx'});
    write(`${artifact}.json`,{at:new Date().toISOString(),command:[exe,...args],exit_code:result.status,expected_exit:expected,
      error:result.error?.message??null,inputs:psFiles.map(file=>ref(`scripts/qa/day122-closure/${file}`)),logs:['stdout','stderr'].map(c=>ref(`${rel}/${artifact}.${c}.log`)),native_dispatched:false});
    assert.equal(result.status,expected,name);assert(!result.error,name);assert((result.stdout+result.stderr).includes(signal),`${name} oracle missing`);
    receipts.push({name,exit:result.status,oracle:signal});
  }
  console.log(JSON.stringify({receipts,native_dispatched:false}));
} else if(mode==='audit') {
  assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed');
  assert(!fs.existsSync(path.join(out,'dependency-audit.json')),'No repeat audit');
  const args=['/d','/c','npm.cmd audit --json --ignore-scripts'];
  const result=spawnSync(process.env.ComSpec??'C:/Windows/System32/cmd.exe',args,{cwd:path.join(ROOT,'backend'),encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:4*1024*1024});
  for(const channel of ['stdout','stderr'])fs.writeFileSync(path.join(out,`dependency-audit.${channel}.log`),result[channel]??'',{flag:'wx'});
  let audit;try{audit=JSON.parse(result.stdout);}catch{}
  write('dependency-audit.json',{at:new Date().toISOString(),command:args,cwd:'backend',exit_code:result.status,error:result.error?.message??null,
    vulnerabilities:audit?.metadata?.vulnerabilities??null,registry_error:audit?.error??null,
    inputs:['backend/package.json','backend/package-lock.json','mobile/pubspec.lock'].map(ref),
    logs:['stdout','stderr'].map(channel=>ref(`${rel}/dependency-audit.${channel}.log`)),automatic_fixes:0});
  console.log(JSON.stringify({exit:result.status,error:result.error?.message??null,vulnerabilities:audit?.metadata?.vulnerabilities??null}));
} else throw new Error('prepare | red | red-corrected | green | green-corrected | quality | audit');
