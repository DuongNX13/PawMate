import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {abs,save,OUT} from './init.mjs';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
if(process.argv[2]==='manifest-host122'){
 const base=read(`${OUT}/baseline.json`),plan=read(`${OUT}/campaign-plan.json`);
 const batches=fs.readdirSync(abs('')).filter(n=>/^host-.+-result\.json$/.test(n)).map(n=>({name:n.replace(/-result\.json$/,''),...read(`${OUT}/${n}`)}));
 const rows=plan.cases.map(c=>({id:c.id,basis:c.basis,runtime:'NOT_RUN',verdict:'NOT_RUN',evidence:[]}));
 for(const batch of batches){
  const response=read(`${OUT}/${batch.name}/response.json`);
  for(const r of response.rows??[]){
   const row=rows.find(x=>x.id===r.id);assert(row,`Unknown ${r.id}`);
   const images=fs.readdirSync(abs(batch.name)).filter(n=>n.endsWith('.png')&&n.includes(r.id));
   const runtimePassed=r.runtime==='PASS'||r.verdict==='RUNTIME_ASSERTIONS_PASS_HOST_VISUAL_REVIEW_REQUIRED';
   row.runtime=batch.exit_code===0&&runtimePassed&&images.length===2?'PASS':'INCOMPLETE';
   row.verdict='REVIEW_REQUIRED';row.batch=batch.name;
   row.evidence=[ref(`${OUT}/${batch.name}-result.json`),...images.map(n=>ref(`${OUT}/${batch.name}/${n}`))];
  }
 }
 assert.equal(rows.length,120);assert.equal(new Set(rows.map(r=>r.id)).size,120);
 const counts={required_responsive:113,runtime_observed:rows.filter(r=>r.runtime==='PASS').length,responsive_accepted:0,talkback_required:7,talkback_accepted:0,captures:rows.reduce((n,r)=>n+r.evidence.filter(e=>e.path.endsWith('.png')).length,0)};
 save('acceptance-manifest.json',{at:new Date().toISOString(),source_fingerprint:base.source_fingerprint,rows,counts,review_mode:'SELF_CHECK',day123:'NOT_STARTED'});
 save('acceptance-validation.json',{decision:'BLOCKED',required:120,unique:120,counts,reason:'Runtime and nonblank captures do not replace semantic visual review, unresolved Onboarding stress, seven actual TalkBack journeys or Permission Controller proof',validator_rejected_incomplete:true});
 const source=inventory();assert.equal(fingerprint(source),base.source_fingerprint);assert.equal(source.length,852);
 assert.equal(ref(base.parent.path).sha256,base.parent.sha256);
 const pins=read('output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1/publication-seal.json').files;
 for(const pin of pins){const a=ref(pin.path);assert.equal(a.sha256,pin.sha256,pin.path);assert.equal(a.bytes,pin.bytes,pin.path);}
 save('provenance-validation.json',{decision:'PASS',source_files:852,source_fingerprint:fingerprint(source),historical_r1_pins_verified:pins.length,parent_gate_unchanged:true,production_unchanged:true});
 console.log(JSON.stringify({counts,provenance:'PASS',acceptance:'BLOCKED'}));
}
if(process.argv[2]==='handoff-host122'){
 const py='C:/Users/duongnx/AppData/Local/Programs/Python/Python312/python.exe',cli='C:/Users/duongnx/.codex/skills/testing-qe/scripts/qe-run.py';
 function call(args){const v=JSON.parse(execFileSync(py,['-B','-X','utf8',cli,...args],{encoding:'utf8',maxBuffer:8e6}));assert(v.ok,JSON.stringify(v.error));return v.result;}
 const campaign=abs('campaign');
 const proof=call(['capture','--root',campaign,'--source',abs('acceptance-manifest.json'),'--event-id','final-manifest']);
 const clean=call(['capture','--root',campaign,'--source',abs('cleanup.json'),'--event-id','device-cleanup']);
 save('campaign-stop.json',{stop:'TIME_LIMIT',detail:'Bounded host-capture successor ended; unaccepted cases retained. No Day123, no fabricated visual/TalkBack PASS.',evidence:[proof,clean]});
 call(['close','--root',campaign,'--input',abs('campaign-stop.json')]);
 const validation=call(['validate','--root',campaign]);
 call(['export','--root',campaign,'--output',abs('campaign-export.json')]);
 save('campaign-validation.json',{integrity_valid:validation.valid,adoption:'PREDISPATCH_FOR_EXECUTED_ROWS',no_fabricated_pass:true,closure:'TIME_LIMIT'});
 console.log(JSON.stringify({campaign_integrity:validation.valid}));
}
if(process.argv[2]==='seal-host122'){
 const stable=[];
 const outside=[...files(path.join(ROOT,'scripts/qa/day122-r2')),
  ...['mobile/integration_test/day122_host_checkpoint_test.dart','mobile/integration_test/day122_host_stress_test.dart','mobile/test_driver/day122_host_driver.dart','docs/qa/day122/DAY122_HOST_CAPTURE_R2_REPORT_20261020.md','docs/qa/day122/DAY122_HOST_CAPTURE_VISUAL_NOTES_20261020.md','docs/management/gates/D122-HOST-CAPTURE-20261020-R2.json'].map(p=>path.join(ROOT,p))];
 for(const file of [...files(abs('')),...outside]){
  const before=fs.statSync(file),h=crypto.createHash('sha256');
  for await(const chunk of fs.createReadStream(file))h.update(chunk);
  const after=fs.statSync(file);assert.equal(before.size,after.size);assert.equal(before.mtimeMs,after.mtimeMs);
  stable.push({path:path.relative(ROOT,file).replaceAll('\\','/'),bytes:after.size,sha256:h.digest('hex')});
 }
 save('publication-seal.json',{at:new Date().toISOString(),files:stable,scope:'Stable artifact bytes, not acceptance'});
 for(const p of stable){const h=crypto.createHash('sha256');for await(const b of fs.createReadStream(path.join(ROOT,p.path)))h.update(b);assert.equal(h.digest('hex'),p.sha256);assert.equal(fs.statSync(path.join(ROOT,p.path)).size,p.bytes);}
 save('publication-validation.json',{integrity:'PASS',acceptance:'BLOCKED',files_verified:stable.length,cleanup:read(`${OUT}/cleanup.json`).decision,day123:'NOT_STARTED'});
 console.log(JSON.stringify({integrity:'PASS',files:stable.length}));
}
