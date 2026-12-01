import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/quality-20261102-chat-scroll',out=path.join(ROOT,rel);
assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const lock=path.join(ROOT,'mobile/.day122-closure-flutter.lock'),fd=fs.openSync(lock,'wx');fs.writeFileSync(fd,JSON.stringify({pid:process.pid,scope:rel}));
try {
 const args=['test','--no-pub','--reporter=expanded','--coverage',`--coverage-path=../${rel}/coverage.lcov`,'test/qa'];
 const r=spawnSync('cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{cwd:path.join(ROOT,'mobile'),windowsHide:true,encoding:'utf8',timeout:180000,maxBuffer:8e6});
 for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`coverage.${stream}.log`),r[stream]??'',{flag:'wx'});
 write('coverage-command',{at:new Date().toISOString(),command:['flutter',...args],exit_code:r.status,error:r.error?.message??null});assert(!r.error);assert.equal(r.status,0);assert.match(r.stdout,/All tests passed!/);
}finally{fs.closeSync(fd);fs.unlinkSync(lock);}
const verify=p=>assert.deepEqual(ref(p.path),p);
const pub=read('output-evidence/ui-v033-v034-runtime/day-122/publication-20261102-r20-terminal/manifest.json');pub.artifacts.forEach(verify);pub.raw_artifacts.forEach(verify);
read('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261102-chat-scroll/manifest.json').artifacts.forEach(verify);
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');const protectedFiles=inventory().filter(p=>baseline.source.some(q=>p.path===q.path));assert.equal(protectedFiles.length,852);assert.equal(fingerprint(protectedFiles),baseline.source_fingerprint);
const c=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261102-r20/contract.json');verify(c.original_gate);verify(c.avd_config);c.historical.forEach(p=>{verify(p);read(p.path).artifacts.forEach(verify);});
const require=createRequire(path.join(ROOT,'backend/package.json'));const board=require('js-yaml').load(fs.readFileSync(path.join(ROOT,'docs/goals/day122-android-closure/state.yaml'),'utf8'));assert.equal(board.active_task,'T003');assert.equal(board.tasks.find(t=>t.id==='T003').status,'active');assert.match(board.tasks.find(t=>t.id==='T003').receipt.summary,/focused50PASS/);
const scripts=['publish-r20-terminal.mjs','chat-scroll-r20-local.mjs','chat-scroll-r20-quality.mjs'].map(n=>`scripts/qa/day122-closure/${n}`);
for(const file of scripts){const r=spawnSync(process.execPath,['--check',file],{cwd:ROOT,encoding:'utf8',timeout:10000,windowsHide:true});write(path.basename(file)+'.syntax',{exit_code:r.status,stdout:r.stdout,stderr:r.stderr});assert.equal(r.status,0);}
const docs=['docs/qa/day122/DAY122_CHAT_SCROLL_LOCAL_FIX_20261102.md','docs/qa/day122/DAY122_CLOSURE_R20_ANDROID_20261102.md','docs/goals/day122-android-closure/state.yaml'];
for(const file of docs)for(const match of fs.readFileSync(path.join(ROOT,file),'utf8').matchAll(/\]\(<([A-Za-z]:\/[^>]+)>\)/g))assert(fs.existsSync(match[1]));
const diff=spawnSync('git',['diff','--check','--',...scripts,...docs,'mobile/integration_test/day122_closure_journeys.dart','mobile/test/qa/day122_closure_journey_test.dart'],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:10000});write('diff',{exit_code:diff.status,stdout:diff.stdout,stderr:diff.stderr});assert.equal(diff.status,0);
const records=fs.readFileSync(path.join(out,'coverage.lcov'),'utf8').split('end_of_record').filter(s=>s.includes('SF:')).map(s=>{const da=[...s.matchAll(/^DA:(\d+),(\d+)/gm)];return {source:s.match(/^SF:(.+)$/m)[1].trim(),found:da.length,hit:da.filter(m=>+m[2]>0).length};});
const helper=records.filter(r=>r.source.endsWith('day122_closure_journeys.dart'));
write('validation',{at:new Date().toISOString(),decision:'PASS_SCOPED_LOCAL_QUALITY_ONLY',source852_unchanged:true,gate_unchanged:true,avd_unchanged:true,history_and_r20_raw_unchanged:true,yaml_parse:true,board_consistent:true,syntax_scripts:3,diff_check_exit:diff.status,coverage_records:records.length,helper_coverage:helper.length?helper:null,coverage_limit:helper.length?'Per-record line counts only':'Flutter coverage excludes integration helper; 80-percent helper gate NOT_PROVEN',full_app_coverage_gate:'NOT_EVALUATED',dependency_audit:'NOT_RUN_QA_ONLY_NO_DEPENDENCY_CHANGE',native_retest:'NOT_RUN',builds:0,boots:0,fullDay122Acceptance:false,inputs:[...scripts,...docs,'mobile/integration_test/day122_closure_journeys.dart','mobile/test/qa/day122_closure_journey_test.dart'].map(ref)});
const artifacts=fs.readdirSync(out).sort().map(n=>ref(path.join(out,n)));await new Promise(r=>setTimeout(r,250));artifacts.forEach(verify);write('manifest',{at:new Date().toISOString(),artifacts,local_only:true});console.log(JSON.stringify({manifest:ref(`${rel}/manifest.json`),coverage_records:records.length,helper_coverage:helper}));
