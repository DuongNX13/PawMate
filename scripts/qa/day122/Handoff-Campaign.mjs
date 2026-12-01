import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {ROOT,read} from '../day113/reconcile.mjs';
import {OUT,write} from './entry.mjs';
const py='C:/Users/duongnx/AppData/Local/Programs/Python/Python312/python.exe';
const cli='C:/Users/duongnx/.codex/skills/testing-qe/scripts/qe-run.py';
const root=path.join(ROOT,OUT,'campaign');
function call(args){
 const value=JSON.parse(execFileSync(py,['-B','-X','utf8',cli,...args],{encoding:'utf8',maxBuffer:8*1024*1024}));
 if(!value.ok)throw Error('Campaign rejected; inspect committed journal, never replay blindly');
 return value.result;
}
if(process.argv[2]==='handoff122' || process.argv[2]==='finish-handoff122'){
 const resume=process.argv[2]==='finish-handoff122';
 const m=read(`${OUT}/checkpoint-r2.json`);
 function existing(name){const p=`evidence/${name}.json`;return {type:'evidence',path:p,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex')};}
 if(resume && fs.readdirSync(path.join(root,'events')).length)throw Error('Unexpected committed prefix; reconcile before continuation');
 const captured=resume?existing('runtime-checkpoint-r2'):call(['capture','--root',root,'--source',path.join(ROOT,OUT,'checkpoint-r2.json'),'--event-id','runtime-checkpoint-r2']);
 const clean=resume?existing('cleanup-host'):call(['capture','--root',root,'--source',path.join(ROOT,OUT,'cleanup-host-validation.json'),'--event-id','cleanup-host']);
 const events=[...m.responsive,...m.talkback].map(r=>({kind:'TRIAGE',payload:{case_id:r.id,state:r.id.startsWith('TB-')?'BLOCKED':'TEST_DEFECT',owner:'AGENT',detail:r.id.startsWith('TB-')?'No seven native focus/action/video journeys. Owned runtime absent at continuation.':r.blocker==='H-FIXTURE'?'Unbundled fixture and code_cache mismatch; correction exhausted.':'Runtime assertions do not satisfy visual oracle; capture/teardown branch stopped after recurrence.',resume:r.id.startsWith('TB-')?'Establish a verified owned input/collector route and bounded per-flow QA entry; retain seven NOT_RUN until real actions.':r.blocker==='H-FIXTURE'?'Prepare a new versioned fixture transport using the observed Dart code_cache path before any fresh campaign.':'Replace in-test image conversion with a stable bounded capture design; first prove matching UI/checkpoint identity before matrix.',next_action:'Do not mark PASS or start Day123; preserve this interruption and raw first failures.',evidence:[captured]}}));
 for(let i=0;i<events.length;i+=40){
  const name=`campaign-triage-${resume?'corrected-':''}${i/40+1}.json`;
  write(name,events.slice(i,i+40).map(e=>({...e,payload:{...e.payload,next_action:'inspect'}})));
  call(['observe','--root',root,'--input',path.join(ROOT,OUT,name)]);
 }
 const resource={id:'owned-api35',case_id:m.responsive[0].id,owned:true,disposition:'CLEANED',owner:'AGENT',detail:'Settings readback completed; owner PID/QEMU/serial absent; original AVD config matches. Runtime disappearance cause not established.',resume:'No active owned device retained; raw fixtures existed only in read-only overlay.',evidence:[clean]};
 write('campaign-resource.json',resource);
 call(['record','--root',root,'--kind','RESOURCE','--input',path.join(ROOT,OUT,'campaign-resource.json')]);
 write('campaign-stop.json',{stop:'TOOL_UNAVAILABLE',detail:'Owned Android runtime absent on continuation. Responsive capture correction recurred, fixture branch stopped, seven real TalkBack journeys not executed. No post-hoc action dispatches or assertions fabricated.',evidence:[captured,clean]});
 call(['close','--root',root,'--input',path.join(ROOT,OUT,'campaign-stop.json')]);
 const validation=call(['validate','--root',root]);
 call(['export','--root',root,'--output',path.join(ROOT,OUT,'campaign-export.json')]);
 write('campaign-handoff-validation.json',{integrity_valid:validation.valid,decision:'PARTIAL',cases:120,adoption:'POST_RUN_TRIAGE_ONLY_NOT_PREACTION_DISPATCH_PROOF',model_api_calls:0,no_fabricated_pass:true});
 console.log(JSON.stringify({decision:'PARTIAL',cases:120,integrity:validation.valid}));
}
