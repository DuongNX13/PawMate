import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
import {inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';

const [name,expected,...args]=process.argv.slice(2);
assert(/^[a-z0-9-]+$/.test(name)); assert(['0','1'].includes(expected));
assert(args.length && ['test','analyze','build'].includes(args[0]));
assert(args.every(a=>/^[a-zA-Z0-9_./=:-]+$/.test(a)), 'No shell operators');
if(args[0]==='build')assert(!fs.existsSync(path.join(ROOT,'output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/device-canary/build-branch-stop.json')),
 'Build branch correction exhausted; no implicit retry or cache reset');
const out=path.join(ROOT,'output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/local');
fs.mkdirSync(out,{recursive:true});
const lock=path.join(ROOT,'mobile/.day122-closure-flutter.lock');
const fd=fs.openSync(lock,'wx');fs.writeFileSync(fd,JSON.stringify({pid:process.pid,at:new Date().toISOString()}));
let exit;
try {
 const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
 const current=inventory();
 const added=current.filter(x=>!baseline.source.some(y=>y.path===x.path));
 assert(added.every(x=>x.path==='mobile/test/qa/day122_closure_recipe_test.dart'),'Unapproved inventory addition');
 const protectedCurrent=current.filter(x=>baseline.source.some(y=>y.path===x.path));
 assert.equal(fingerprint(protectedCurrent),baseline.source_fingerprint,'Protected baseline changed');
 const stdout=fs.createWriteStream(path.join(out,`${name}.stdout.log`),{flags:'wx'});
 const stderr=fs.createWriteStream(path.join(out,`${name}.stderr.log`),{flags:'wx'});
 const started=new Date().toISOString();
 const cwd=args[0]==='build'?'D:/mp/PawMate/mobile':path.join(ROOT,'mobile');
 assert.equal(fs.realpathSync.native(cwd),fs.realpathSync.native(path.join(ROOT,'mobile')),'Alias must resolve to same worktree');
 const child=spawn('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{cwd,windowsHide:true,stdio:['ignore','pipe','pipe']});
 child.stdout.pipe(stdout);child.stderr.pipe(stderr);
 exit=await new Promise((resolve,reject)=>{child.once('exit',resolve);child.once('error',reject);});
 await Promise.all([new Promise(r=>stdout.end(r)),new Promise(r=>stderr.end(r))]);
 fs.writeFileSync(path.join(out,`${name}.json`),JSON.stringify({command:['flutter',...args],started_at:started,finished_at:new Date().toISOString(),exit_code:exit,expected_exit_code:Number(expected),protected_baseline_verified:baseline.source_fingerprint,inputs:['mobile/test/qa/day122_closure_recipe_test.dart','mobile/integration_test/day122_closure_recipes.dart','mobile/integration_test/day122_closure_checkpoint.dart','mobile/integration_test/day122_closure_targeted_test.dart'].map(ref),scope:'Local QA regression/build only; no native acceptance'},null,2)+'\n',{flag:'wx'});
 assert.equal(exit,Number(expected),'Unexpected command exit');
 console.log(JSON.stringify({name,exit,expected:Number(expected)}));
} finally {fs.closeSync(fd);fs.unlinkSync(lock);}
