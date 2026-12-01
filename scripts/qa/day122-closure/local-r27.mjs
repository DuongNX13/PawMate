import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';
import {ROOT,ref} from '../day113/reconcile.mjs';
const out=path.join(ROOT,'output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r27');
const command=process.argv[2];assert(['tests','analyze','node'].includes(command));
const args=command==='tests'?['test','--no-pub','test/qa/day122_fixture_config_test.dart','test/qa/day122_closure_recipe_test.dart']:
 command==='analyze'?['analyze','--no-pub','integration_test/day122_fixture_config.dart','integration_test/day122_fixture_native_test.dart','test/qa/day122_fixture_config_test.dart']:null;
const files=['fixture-native-r27.mjs','fixture-plan-r27.mjs','fixture-plan-r27.test.mjs','prepare-r27.mjs','isolated-build-r27.mjs','local-r27.mjs'];
const started=new Date().toISOString(),prefix=path.join(out,'local-'+command);
assert(!fs.existsSync(prefix+'.json'));const stdout=fs.openSync(prefix+'.stdout.log','wx'),stderr=fs.openSync(prefix+'.stderr.log','wx');
const child=command==='node'?spawn(process.execPath,['--test',...fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(n=>n.endsWith('.test.mjs')).map(n=>'scripts/qa/day122-closure/'+n)],{cwd:ROOT,windowsHide:true,stdio:['ignore',stdout,stderr]}):
 spawn('cmd.exe',['/d','/s','/c','D:\\flutter\\bin\\flutter.bat '+args.join(' ')],{cwd:path.join(ROOT,'mobile'),windowsHide:true,stdio:['ignore',stdout,stderr]});
const exit=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});
fs.closeSync(stdout);fs.closeSync(stderr);const r={started_at:started,finished_at:new Date().toISOString(),exit_code:exit,command:args??['node','--test'],logs:[ref(prefix+'.stdout.log'),ref(prefix+'.stderr.log')],inputs:files.map(n=>ref('scripts/qa/day122-closure/'+n))};
fs.writeFileSync(prefix+'.json',JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({command,exit}));assert.equal(exit,0);
