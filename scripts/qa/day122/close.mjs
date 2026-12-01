import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {OUT,write} from './entry.mjs';

async function streamedRef(rel) {
 const file=path.join(ROOT,rel),before=fs.statSync(file),hash=crypto.createHash('sha256');
 for await(const chunk of fs.createReadStream(file))hash.update(chunk);
 const after=fs.statSync(file);
 assert.equal(before.size,after.size,`Writer changed size: ${rel}`);
 assert.equal(before.mtimeMs,after.mtimeMs,`Writer changed mtime: ${rel}`);
 return {path:rel,bytes:after.size,sha256:hash.digest('hex')};
}
function filesUnder(rel) {
 return fs.readdirSync(path.join(ROOT,rel),{withFileTypes:true}).flatMap(e=>e.isDirectory()?filesUnder(`${rel}/${e.name}`):[`${rel}/${e.name}`]);
}
if(process.argv[2]==='provenance122') {
 const base=read(`${OUT}/baseline.json`),now=inventory();
 assert.equal(now.length,852);assert.equal(fingerprint(now),base.source_fingerprint);
 assert.equal(ref(base.dependency.path).sha256,base.dependency.sha256);
 const pins=read('output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2/publication-seal.json').stable_files;
 for(const p of pins){
  let actual;
  if(p.path==='docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'){
   const raw=fs.readFileSync(path.join(ROOT,p.path),'utf8');
   const start=raw.indexOf('## Trạng thái hiện hành —20/10/2026 — Day122 BLOCKED');
   const end=raw.indexOf('## Trạng thái hiện hành —20/10/2026 — Day121 PASS');
   assert(start>=0&&end>start);const prior=raw.slice(0,start)+raw.slice(end);
   actual={sha256:crypto.createHash('sha256').update(prior).digest('hex'),bytes:Buffer.byteLength(prior)};
  }else actual=await streamedRef(p.path);
  assert.equal(actual.sha256,p.sha256,`Historical pin drift: ${p.path}`);
  if(p.bytes!==undefined)assert.equal(actual.bytes,p.bytes,p.path);
 }
 const cleanup=read(`${OUT}/cleanup-host-validation.json`);
 assert.equal(cleanup.decision,'PASS');assert.equal(read(`${OUT}/restore-validation.json`).decision,'PASS');
 write('provenance-validation.json',{decision:'PASS',at:new Date().toISOString(),source_files:now.length,source_fingerprint:fingerprint(now),historical_publication_pins:pins.length,day121_gate_unchanged:true,production_unchanged:true,ledger:'Only new Day122 prepend sections; previous Day121 bytes reconstructed and verified',cleanup:ref(`${OUT}/cleanup-host-validation.json`),scope:'Source/history and declared setting/host cleanup, not native acceptance'});
 console.log(JSON.stringify({provenance:'PASS',source_files:now.length,pins:pins.length}));
}
if(process.argv[2]==='gate122') {
 const m=read(`${OUT}/checkpoint-r2.json`),acceptance=read(`${OUT}/acceptance-validation.json`);
 assert.equal(m.responsive.length,113);assert.equal(m.talkback.length,7);
 assert.equal(m.counts.runtime_observed,104);assert.equal(m.counts.responsive_accepted,0);
 assert.equal(acceptance.decision,'BLOCKED');assert.equal(acceptance.validator_rejected_incomplete,true);
 assert.equal(read(`${OUT}/provenance-validation.json`).decision,'PASS');
 assert.equal(read(`${OUT}/campaign-handoff-validation.json`).no_fabricated_pass,true);
 const references=['checkpoint-r2.json','acceptance-validation.json','provenance-validation.json','cleanup-host-validation.json','restore-validation.json','local-harness-validation.json','analyze-final.result.json','campaign-handoff-validation.json'].map(n=>ref(`${OUT}/${n}`));
 const gate={day:122,at:new Date().toISOString(),decision:'BLOCKED',scope:'Android responsive/TalkBack native TEST',source_fingerprint:m.source_fingerprint,production_unchanged:true,counts:m.counts,required_cases:120,open_blockers:[...m.blockers,{id:'N-DIAGNOSTICS',classification:'INCOMPLETE',detail:'Final smoke/Back and full diagnostics interrupted; no lane-wide zero-fatal claim'}],dependency:ref('docs/management/gates/D121-EXIT-20261020.json'),report:ref('docs/qa/day122/DAY122_ANDROID_RUNTIME_REPORT_20261020.md'),evidence:references,cleanup_scope:'Known settings restored/read back before runtime disappeared; owned process/serial absent; AVD config unchanged',limitations:['No independent review','Full regression/coverage are inherited Day121 evidence, not fresh native acceptance','Campaign adoption post-run triage only','Raw evidence local and not fully privacy-scanned'],day123:'NOT_STARTED'};
 fs.writeFileSync(path.join(ROOT,'docs/management/gates/D122-EXIT-20261020.json'),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({gate:'BLOCKED',...m.counts,day123:'NOT_STARTED'}));
}
if(process.argv[2]==='seal122') {
 assert.equal(read('docs/management/gates/D122-EXIT-20261020.json').decision,'BLOCKED');
 const files=[...filesUnder(OUT),...filesUnder('scripts/qa/day122'),...filesUnder('docs/qa/day122'),
  'mobile/integration_test/day122_android_native_canary_test.dart','mobile/integration_test/day122_android_responsive_test.dart','mobile/integration_test/day122_android_stress_test.dart','mobile/test_driver/day122_driver.dart',
  'docs/management/gates/D122-EXIT-20261020.json','docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'];
 const stable=[];
 for(const p of [...new Set(files)].sort())stable.push(await streamedRef(p));
 write('publication-seal.json',{at:new Date().toISOString(),decision:'BLOCKED',scope:'Stable bytes only; not behavioral PASS',files:stable});
 const sealed=read(`${OUT}/publication-seal.json`);
 for(const pin of sealed.files){const actual=await streamedRef(pin.path);assert.equal(actual.sha256,pin.sha256,pin.path);assert.equal(actual.bytes,pin.bytes,pin.path);}
 assert.equal(fingerprint(inventory()),read(`${OUT}/baseline.json`).source_fingerprint);
 write('publication-validation.json',{at:new Date().toISOString(),integrity:'PASS',acceptance:'BLOCKED',files_verified:stable.length,seal:ref(`${OUT}/publication-seal.json`),production_unchanged:true,day123:'NOT_STARTED'});
 console.log(JSON.stringify({integrity:'PASS',acceptance:'BLOCKED',files:stable.length}));
}
