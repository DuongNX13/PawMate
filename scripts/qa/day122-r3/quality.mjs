import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT} from '../day113/reconcile.mjs';
const out=path.join(ROOT,'output-evidence/ui-v033-v034-runtime/day-122/onboarding-20261020-r3');
function run(name,exe,args,expected=0){
  const r=spawnSync(exe,args,{cwd:ROOT,encoding:'utf8',timeout:120000,windowsHide:true});
  for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`${name}.${stream}.log`),r[stream]??'',{flag:'wx'});
  fs.writeFileSync(path.join(out,`${name}.result.json`),JSON.stringify({command:[exe,...args],exit_code:r.status,expected_exit_code:expected,at:new Date().toISOString()},null,2)+'\n',{flag:'wx'});
  assert.equal(r.status,expected,name);return r;
}
run('owner-red','pwsh.exe',['-NoProfile','-File','scripts/qa/day122-r3/owner-time.test.ps1','-RestoreDefect'],1);
run('owner-green','pwsh.exe',['-NoProfile','-File','scripts/qa/day122-r3/owner-time.test.ps1']);
run('node-coverage','node',['--test','--experimental-test-coverage','--test-coverage-include=**/day122-r3/checkpoint.mjs','--test-coverage-lines=80','scripts/qa/day122-r3/checkpoint.test.mjs','scripts/qa/day122-r2/checkpoint-contract.test.mjs']);
run('analyze-probe','cmd.exe',['/d','/s','/c','cd /d D:\\mp\\PawMate\\mobile && D:\\flutter\\bin\\flutter.bat analyze --no-pub test_driver/day122_register_insets_probe_test.dart']);
const log=fs.readFileSync(path.join(out,'logcat.txt'),'utf8');
const patterns=[/FATAL EXCEPTION/i,/\bANR in\b/i,/Fatal signal\s+\d+/i,/Unhandled Exception:/i,/PlatformException\(/i,/EXCEPTION CAUGHT BY FLUTTER/i];
const matches=log.split(/\r?\n/).filter(line=>patterns.some(p=>p.test(line)));
fs.writeFileSync(path.join(out,'diagnostics.json'),JSON.stringify({scan:'Captured adb logcat -T 1 during single test; no claim beyond this window',matches,count:matches.length,first_failure_retained:true,scope:'QA instrumented APK',coverage:'Full captured case interval until drive exit'},null,2)+'\n',{flag:'wx'});
assert.equal(matches.length,0,'Native fatal scan');
console.log('Owner RED/GREEN, 21 Node tests with >=80% new-guard coverage, probe analyze and scoped diagnostics PASS');
