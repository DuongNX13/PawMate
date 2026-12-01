import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,ref} from '../day113/reconcile.mjs';
import {remainingTalkBack} from './talkback-journey-runner.mjs';
import {journeys} from './journey-contract.mjs';

const run=process.argv[2];
assert(/^closure-e3-\d{8}-[a-z0-9]+$/.test(run??''));
const base=path.join(ROOT,'output-evidence/ui-v033-v034-runtime/day-122',run);
const f=name=>path.join(base,name);
const read=name=>JSON.parse(fs.readFileSync(f(name),'utf8').replace(/^\uFEFF/,''));
const lines=name=>fs.existsSync(f(name))?fs.readFileSync(f(name),'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse):[];
const pin=name=>fs.existsSync(f(name))?ref(f(name)):null;
const close=read('batch-terminal.json');
assert(close.cleanup.owned_stop.decision==='PASS' && close.cleanup.original_avd_unchanged &&
  close.cleanup.original_gate_unchanged,'Need terminal rollback readback before handoff');
const observations=lines('observations.jsonl'),outcomes=lines('outcomes.jsonl');
assert.equal(outcomes.length,new Set(outcomes.map(o=>o.journey)).size);
const cases=remainingTalkBack.map(id=>{
  const o=outcomes.find(x=>x.journey===id);
  const stages=observations.filter(x=>x.journey===id&&x.verdict==='OBSERVED');
  assert(stages.length<=journeys[id].length);
  stages.forEach((stage,i)=>{
    assert.equal(stage.stage,journeys[id][i].stage);assert.equal(stage.sequence,i+1);
  });
  const evidence={
    case_terminal:pin(id+'/case-terminal.json'),
    video:pin(id+'/video/video.mkv'),
    engine_driver:pin(id+'/response.json'),
    native_input:pin(id+'/native-contacts.json'),
    actions:pin(id+'/actions.jsonl'),
    last_observed_png:stages.length?pin(id+'/stage-'+stages.length+'.png'):null,
  };
  const machine=o?.decision==='MACHINE_ORACLES_MET_VISUAL_REVIEW_REQUIRED';
  if(machine){
    assert.equal(stages.length,journeys[id].length);
    assert(Object.values(evidence).every(Boolean),'Machine-candidate media and logs missing');
  }
  return {journey:id,decision:machine?'REVIEW_REQUIRED':o?'FAIL_HARNESS_PENDING_TRIAGE':'NOT_RUN',
    first_failure:o?.firstFailure??null,stages:stages.length,required:journeys[id].length,evidence};
});
const result={run,case_count:cases.length,source:pin('local-admission.json'),
  cleanup:{decision:close.cleanup.settings_restored?'PASS':'NOT_VERIFIED',receipt:pin('batch-terminal.json')},
  observations:pin('observations.jsonl'),outcomes:pin('outcomes.jsonl'),cases,
  acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED'};
fs.writeFileSync(f('review-inputs.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({run,cases:cases.map(({evidence,...r})=>r)}));
