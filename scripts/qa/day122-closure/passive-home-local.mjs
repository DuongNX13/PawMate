import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/passive-home-local-20261102',out=path.join(ROOT,rel);
const files=['mobile/integration_test/day122_passive_home_observer.dart','mobile/integration_test/day122_passive_home_native_test.dart','mobile/test/qa/day122_passive_home_test.dart'];
const mode=process.argv[2],write=(name,value)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
if(!fs.existsSync(out)){fs.mkdirSync(out);write('contract',{at:new Date().toISOString(),scope:'QA passive observer readiness, not native/TalkBack acceptance',max_builds:0,max_boots:0,max_native_entries:0,max_corrections_per_failure_class:1,inputs:files.map(ref)});}
assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed local proof');
function guard(){const b=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');const s=inventory().filter(p=>b.source.some(q=>p.path===q.path));assert.equal(s.length,852);assert.equal(fingerprint(s),b.source_fingerprint);return fingerprint(s);}
if(mode==='seal'){
 assert.equal(read(`${rel}/focused.json`).exit_code,1);
 for(const n of ['focused-final','analyze','node'])assert.equal(read(`${rel}/${n}.json`).exit_code,0);
 const source=fs.readFileSync(path.join(ROOT,files[1]),'utf8');assert(!/session\.rehearse|tester\.(tap|enterText|drag|fling|ensureVisible)\(/.test(source),'Passive entry cannot inject widget actions');
 write('validation',{at:new Date().toISOString(),decision:'PASS_LOCAL_PASSIVE_OBSERVER_READINESS_ONLY',source852:guard(),inputs:files.map(ref),no_input_commands:true,native:'NOT_RUN',talkback:'NOT_RUN',day122:'BLOCKED',day123:'NOT_STARTED',dependency_audit:'NOT_RUN_QA_ONLY_NO_DEPENDENCY_CHANGE'});
 const artifacts=fs.readdirSync(out).sort().map(n=>ref(`${rel}/${n}`));await new Promise(r=>setTimeout(r,250));artifacts.forEach(p=>assert.deepEqual(ref(p.path),p));write('manifest',{at:new Date().toISOString(),artifacts});console.log(JSON.stringify(ref(`${rel}/manifest.json`)));
}else{
 let command,cwd,args;
 if(mode==='node'){command=process.execPath;cwd=ROOT;args=['--test',...fs.readdirSync(path.join(ROOT,'scripts/qa/day122-closure')).filter(n=>n.endsWith('.test.mjs')).map(n=>'scripts/qa/day122-closure/'+n)];}
 else {command='cmd.exe';cwd=path.join(ROOT,'mobile');const flutterArgs=['focused','focused-final'].includes(mode)?['test','--no-pub','--reporter=expanded','--coverage',`--coverage-path=../${rel}/${mode}-coverage.lcov`,'test/qa']:mode==='analyze'?['analyze','--no-pub',...files.map(n=>n.replace('mobile/',''))]:null;assert(flutterArgs);args=['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${flutterArgs.join(' ')}`];}
 assert(!fs.existsSync(path.join(out,mode+'.json')));guard();
 const lock=path.join(ROOT,'mobile/.day122-closure-flutter.lock'),fd=fs.openSync(lock,'wx');fs.writeFileSync(fd,JSON.stringify({pid:process.pid,scope:rel}));
 try{const start=new Date().toISOString(),r=spawnSync(command,args,{cwd,windowsHide:true,encoding:'utf8',timeout:180000,maxBuffer:15e6});for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,mode+'.'+stream+'.log'),r[stream]??'',{flag:'wx'});write(mode,{started_at:start,finished_at:new Date().toISOString(),command:[command,...args],exit_code:r.status,error:r.error?.message??null,inputs:files.map(ref)});assert(!r.error);assert.equal(r.status,0,(r.stdout??'')+(r.stderr??''));console.log(JSON.stringify({mode,exit_code:r.status,tail:r.stdout.slice(-600)}));}finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
