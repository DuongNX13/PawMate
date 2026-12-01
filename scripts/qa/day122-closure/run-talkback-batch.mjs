import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {admission, androidDevice} from './talkback-device.mjs';
import {remainingTalkBack, runTalkBackBatch, runTalkBackJourney, validateRecipe} from './talkback-journey-runner.mjs';
import {talkBackRecipes} from './talkback-journey-recipes.mjs';

const [mode, run, output, build, correction, selection] = process.argv.slice(2);
assert(['--check','--run-owned'].includes(mode) && /^closure-e3-\d{8}-[a-z0-9]+$/.test(run??''));
const artifact = admission(output,build);
const rescueId = '11111111-1111-4111-8111-111111111111';
let ids=remainingTalkBack;
if(correction || selection) {
  assert(/^closure-e3-\d{8}-[a-z0-9]+$/.test(correction??'') && correction!==run && selection);
  const prior=path.join(path.dirname(output),correction);
  const close=JSON.parse(fs.readFileSync(path.join(prior,'batch-terminal.json'),'utf8'));
  assert(close.cleanup.settings_restored && close.cleanup.owned_stop.decision==='PASS');
  const outcomes=fs.readFileSync(path.join(prior,'outcomes.jsonl'),'utf8').trim().split(/\r?\n/).map(s=>JSON.parse(s));
  const requested=selection.split(',');
  assert(new Set(requested).size===requested.length &&
    requested.every(id=>outcomes.some(row=>row.journey===id&&row.decision==='FAIL_HARNESS_PENDING_TRIAGE'&&row.firstFailure)),
    'Only cases with documented first harness failure can be corrected');
  ids=remainingTalkBack.filter(id=>requested.includes(id));
  assert.equal(ids.length,requested.length);
}
if (artifact.deviation) {
  assert.equal(artifact.deviation.id, 'D122-TB-RESCUE-001');
  assert.deepEqual(ids, ['TB-RESCUE'], 'Q6 APK is admitted for the single affected case only');
  assert.equal(correction, 'closure-e3-20261120-replay');
}
const plan = Object.fromEntries(ids.map(id=>[id, validateRecipe(id,rescueId,talkBackRecipes[id])]));
if(mode==='--check') console.log(JSON.stringify({decision:'LOCAL_ADMISSION_ONLY', cases:Object.keys(plan),
  stageCount:Object.values(plan).flat().length, apk:artifact.builds.apk.sha256}));
else {
  const owner=JSON.parse(fs.readFileSync(path.join(output,'owner.json'),'utf8').replace(/^\uFEFF/,''));
  assert.equal(owner.serial,'emulator-5556');
  assert(owner.args.includes('-read-only') && owner.args.includes('-no-snapshot-save') &&
    owner.args.includes('-no-snapshot-load') && owner.args.some(a=>a.includes(run)));
  const offline=JSON.parse(fs.readFileSync(path.join(output,'offline.json'),'utf8'));
  assert(offline.accepted && offline.consecutive_ready===2);
  const append=(file,v)=>fs.appendFileSync(path.join(output,file),JSON.stringify(v)+'\n');
  const device=androidDevice(artifact);
  const outcomes=await runTalkBackBatch({boot:()=>device,stop:()=>{},ids,runOne:async(d,journey)=>{
    const identity={run:run+'-'+journey.toLowerCase(), journey, rescueId};
    const result=await runTalkBackJourney({device:d,identity,recipe:talkBackRecipes[journey],rescueId,
      record:entry=>append('observations.jsonl',{...identity,...entry})});
    append('outcomes.jsonl',result);console.log(JSON.stringify(result));
    return result;
  }});
  fs.writeFileSync(path.join(output,'batch-result.json'),JSON.stringify({outcomes,
    talkback_acceptance:false,scope:'Native capture requires evidence/visual review'},null,2)+'\n',{flag:'wx'});
}
