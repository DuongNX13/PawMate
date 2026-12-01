import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {OUT,write,responsiveInventory} from './entry.mjs';
import {readReportHeader} from './status.mjs';
import {validateRuntimeResult} from './runtime-result.mjs';
import {TALKBACK_IDS,validateAcceptance} from './validate.mjs';

if(process.argv[2]==='summarize122'){
 const baseline=read(`${OUT}/baseline.json`);
 const source=fingerprint(inventory());
 assert.equal(source,baseline.source_fingerprint,'Protected production drift');
 const rows=responsiveInventory();
 const cache=new Map();
 const pin=p=>{if(!cache.has(p))cache.set(p,ref(p));return cache.get(p);};
 const observations=[];
 function batch(name,filter=()=>true,requireClean=false){
  const receipt=read(`${OUT}/${name}.result.json`);
  const response=readReportHeader(path.join(ROOT,OUT,`${name}-captures/response.json`));
  const log=fs.readFileSync(path.join(ROOT,OUT,`${name}.stdout.log`),'utf8');
  if(requireClean){assert.equal(receipt.exit_code,0);validateRuntimeResult(response,response.rows.map(r=>r.id),log);}
  assert(response.rows.length>0,'Empty selection is not runtime proof');
  for(const r of response.rows.filter(filter)){
   const row=rows.find(s=>s.id===r.id);assert(row,r.id);
   const apkPath=name==='runtime-390'
     ? `${OUT}/runtime-390-first-failure-qa.apk`
     : `${OUT}/${name}-qa.apk`;
   Object.assign(row,{runtime:'ASSERTIONS_PASS',actual:r,verdict:'INCONCLUSIVE',visual_review:'NOT_ACCEPTED',batch:name,evidence:[pin(`${OUT}/${name}.result.json`),pin(`${OUT}/${name}.stdout.log`)],instrumented_apk:pin(apkPath),apk_binding:name==='runtime-390'?'POST_RUN_PRESERVED_NOT_RECEIPT_ATTESTED':'BUILD_RECEIPT_PINNED'});
  }
  observations.push({name,batch_exit:receipt.exit_code,observed_rows:response.rows.filter(filter).map(r=>r.id),scope:'Per-test runtime assertions only; no visual/TalkBack acceptance'});
 }
 for(const name of ['runtime-390','runtime-360-independent','runtime-430-independent'])batch(name,()=>true,name!=='runtime-390');
 const cleanStress=new Set(['VetMap','Notifications','RescueExpanded','RescueSelected','MyRequests'].map(s=>`ANDROID-STRESS-${s}`));
 batch('stress-320-oracle-correction',r=>cleanStress.has(r.id));
 batch('petedit-runtime-only-oracle',()=>true,true);
 batch('chat-runtime-only',()=>true,true);
 for(const row of rows.filter(r=>['P2-09','P2-10','DT-10'].includes(r.family)))Object.assign(row,{verdict:'BLOCKED',blocker:'H-FIXTURE',runtime:'NOT_PROVEN',actual:'Host fixture absent from Android code_cache; original correction copied to cache. Branch stopped; no replacement image.'});
 const onboard=rows.find(r=>r.id==='ANDROID-STRESS-Onboarding');
 Object.assign(onboard,{verdict:'INCONCLUSIVE',runtime:'UNRESOLVED_TEARDOWN',actual:'Earlier native IME assertion passed, but latest capture run retained a SemanticsHandle at teardown. Do not count its appended row as a clean PASS.',evidence:[pin(`${OUT}/stress-320-oracle-correction.result.json`),pin(`${OUT}/stress-320-oracle-correction.stdout.log`)]});
 const talkback=TALKBACK_IDS.map(id=>({id,verdict:'NOT_RUN',actual:'No actual bound-service focus/action/video journey executed. Mobile MCP inventory reported no devices; owned ADB emulator is separate. No claim from semantics or enabled setting.',evidence:[]}));
 const manifest={day:122,at:new Date().toISOString(),decision:'BLOCKED',source_fingerprint:source,production_unchanged:true,responsive:rows,talkback,counts:{required_responsive:113,runtime_observed:rows.filter(r=>r.runtime==='ASSERTIONS_PASS').length,responsive_accepted:0,talkback_required:7,talkback_accepted:0},observations,blockers:[
  {id:'H-FIXTURE',classification:'TEST_DEFECT',rows:8,correction_exhausted:true,detail:'Unbundled host asset path mismatch; original and failed correction retained.'},
  {id:'H-CAPTURE',classification:'TEST_DEFECT',correction_exhausted:true,detail:'Post-render per-test conversion canary produced valid UI, but stress replay again showed Test starting/stale captures and semantics teardown failure. Capture branch STOPPED; no further retry in this run.'},
  {id:'N-TALKBACK',classification:'NOT_RUN',rows:7,detail:'Seven journeys need an accessible owned input route, one stable in-app entry per flow, real accessibility focus/action and reviewed video. No generic Day103 driver campaign restarted.'},
  {id:'N-SYSTEM',classification:'NOT_RUN',detail:'System permission grant/deny/recovery not executed. Vet stress uses explicit fixture permissionDenied, not Permission Controller proof.'}
 ],day123_started:false,review_mode:'SELF_CHECK_NOT_INDEPENDENT'};
 write('checkpoint-r2.json',manifest);
 let rejected=false;let reason;
 try{validateAcceptance(manifest);}catch(error){rejected=true;reason=error.message;}
 assert(rejected,'Incomplete matrix must never pass acceptance');
 write('acceptance-validation.json',{decision:'BLOCKED',validator_rejected_incomplete:true,reason,counts:manifest.counts,manifest:ref(`${OUT}/checkpoint-r2.json`),scope:'Intentional rejection of actual incomplete acceptance; not harness failure or product PASS'});
 console.log(JSON.stringify({decision:manifest.decision,...manifest.counts,production_unchanged:true}));
}
