// Final scoped QA checks; no emulator, build, backend, network or dependency mutation.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {ROOT,ref,read,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/quality-20261028-r19',out=path.join(ROOT,rel);
assert(Date.now()<Date.parse('2026-10-28T06:23:18Z'));
assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
const write=(name,value)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const lock=path.join(ROOT,'mobile/.day122-closure-flutter.lock');const fd=fs.openSync(lock,'wx');
fs.writeFileSync(fd,JSON.stringify({pid:process.pid,scope:rel}));
try {
 const args=['test','--no-pub','--reporter=expanded','--coverage',`--coverage-path=../${rel}/coverage.lcov`,'test/qa'];
 const result=spawnSync('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{cwd:path.join(ROOT,'mobile'),encoding:'utf8',timeout:180000,maxBuffer:8e6,windowsHide:true});
 for(const s of ['stdout','stderr'])fs.writeFileSync(path.join(out,`coverage.${s}.log`),result[s]??'',{flag:'wx'});
 write('coverage-command',{at:new Date().toISOString(),command:['flutter',...args],exit_code:result.status,error:result.error?.message??null});
 assert.equal(result.error,undefined);assert.equal(result.status,0);assert.match(result.stdout,/All tests passed!/);
} finally {fs.closeSync(fd);fs.unlinkSync(lock);}
const records=fs.readFileSync(path.join(out,'coverage.lcov'),'utf8').split('end_of_record').filter(x=>x.includes('SF:')).map(t=>{
 const lines=[...t.matchAll(/^DA:(\d+),(\d+)/gm)];return {source:t.match(/^SF:(.+)$/m)[1].trim(),found:lines.length,hit:lines.filter(m=>Number(m[2])>0).length};
});
const helper=records.filter(r=>r.source.endsWith('day122_closure_capture_sync.dart'));
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const protectedFiles=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));assert.equal(protectedFiles.length,852);assert.equal(fingerprint(protectedFiles),baseline.source_fingerprint);
const verify=p=>assert.deepEqual(ref(p.path),p);
for(const root of ['closure-20261028-r19','diagnostic-20261028-chat-requested-ime'])read(`output-evidence/ui-v033-v034-runtime/day-122/${root}/manifest.json`).artifacts.forEach(verify);
const require=createRequire(path.join(ROOT,'backend/package.json'));
const board=require('js-yaml').load(fs.readFileSync(path.join(ROOT,'docs/goals/day122-android-closure/state.yaml'),'utf8'));
assert.equal(board.active_task,'T003');assert.equal(board.tasks.find(t=>t.id==='T003').status,'active');assert.match(board.tasks.find(t=>t.id==='T003').receipt.summary,/R19 Android Chat3\/7/);
const docs=['docs/qa/day122/DAY122_CLOSURE_R19_ANDROID_20261028.md','docs/goals/day122-android-closure/state.yaml'];
for(const file of docs)for(const m of fs.readFileSync(path.join(ROOT,file),'utf8').matchAll(/\]\(<([A-Za-z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]),`Missing handoff target ${m[1]}`);
const diff=spawnSync('git',['diff','--check','--','scripts/qa/day122-closure','mobile/integration_test/day122_closure_capture_sync.dart','mobile/test/qa/day122_closure_capture_sync_test.dart',...docs],{cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true});assert.equal(diff.status,0,diff.stdout+diff.stderr);
write('validation',{at:new Date().toISOString(),decision:'PASS_SCOPED_LOCAL_QUALITY_ONLY',source852_unchanged:true,sealed_artifacts_unchanged:true,yaml_parse:true,board_consistent:true,doc_links_exist:true,diff_check_exit:diff.status,coverage_records:records.length,helper_coverage:helper.length?helper.map(r=>({...r,percent:100*r.hit/r.found})):null,coverage_limit:helper.length?'Measured helper line coverage only, not whole-app acceptance':'Flutter report excludes integration helper; helper coverage unavailable, not an 80-percent gate PASS',full_app_coverage_gate:'NOT_EVALUATED',native_retest:'NOT_RUN',builds:0,boots:0,production_changes:false,dependency_audit:'NOT_RUN_NO_DEPENDENCY_CHANGE',inputs:['mobile/integration_test/day122_closure_capture_sync.dart','mobile/test/qa/day122_closure_capture_sync_test.dart',...docs].map(ref)});
const artifacts=fs.readdirSync(out).sort().map(n=>ref(path.join(out,n)));await new Promise(r=>setTimeout(r,250));artifacts.forEach(verify);
write('manifest',{at:new Date().toISOString(),artifacts,local_only:true});console.log(JSON.stringify({validation:ref(`${rel}/validation.json`),manifest:ref(`${rel}/manifest.json`),helper_coverage:helper}));
