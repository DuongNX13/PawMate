import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { executeCampaign, validateCampaignPlan } from './day137-twenty-campaign.mjs';
import { validateCoverageScope } from './day137-local-command.mjs';

const plan=()=>({deadlineMs:2000000,lanes:[{kind:'provider'},{kind:'photo'}]});
test('one campaign calls both lanes, both oracles, binding and finalizer in exact order',async()=>{
  const calls=[];
  const result=await executeCampaign(plan(),{
    clock:()=>0,runLane:async l=>{calls.push('run:'+l.kind);return{exitCode:0};},
    verifyLane:async l=>{calls.push('oracle:'+l.kind);},
    bind:async()=>{calls.push('bind');return{verdict:'PASS_EXACT_TWENTY_CANONICAL_BINDINGS_ONLY',newBindings:20,fullDay137Acceptance:false};},
    finish:async x=>{calls.push('finish');assert.equal(x.verdict,'PASS_EXACT_TWENTY_ONLY');},
  });
  assert.deepEqual(calls,['run:provider','oracle:provider','run:photo','oracle:photo','bind','finish']);
  assert.equal(result.fullDay137Acceptance,false);
});
test('coverage validator refuses omitted executable entrypoints even with green aggregate metrics',()=>{
  const metrics=Object.fromEntries(['lines','statements','functions','branches'].map(k=>[k,{pct:90}]));
  const paths=['D:/fixture/src/index.ts','D:/fixture/src/service.ts'];
  const summary={total:metrics,[paths[1]]:{lines:{pct:90}}};
  assert.throws(()=>validateCoverageScope(paths,summary),/COVERAGE_SCOPE_GAP/);
  summary[paths[0]]={lines:{pct:90}};
  assert.equal(validateCoverageScope(paths,summary).sourceFiles,2);
  summary.total.branches.pct=79.99;assert.throws(()=>validateCoverageScope(paths,summary),/COVERAGE_THRESHOLD/);
});
for(const failure of ['native nonzero','oracle rejects','deadline','binder missing','finalizer fails'])test('campaign stops and retains '+failure,async()=>{
  const calls=[];let disposition;
  await assert.rejects(executeCampaign(plan(),{
    clock:()=>failure==='deadline'?plan().deadlineMs:0,
    runLane:async l=>{calls.push(l.kind);return{exitCode:failure==='native nonzero'?1:0};},
    verifyLane:async()=>{if(failure==='oracle rejects')throw Error('missing cleanup');},
    bind:async()=>({verdict:'PASS_EXACT_TWENTY_CANONICAL_BINDINGS_ONLY',newBindings:failure==='binder missing'?19:20,fullDay137Acceptance:false}),
    finish:async x=>{disposition=x;if(failure==='finalizer fails')throw Error('disk full');},
  }));
  assert(disposition);
  if(['native nonzero','oracle rejects'].includes(failure)){assert.deepEqual(calls,['provider']);assert(disposition.failure);}
  if(failure==='deadline')assert.deepEqual(calls,[]);
  assert.equal(disposition.fullDay137Acceptance,false);
});
test('pending authority preflight performs no filesystem/runtime/provider mutation',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'d137-campaign-pending-'));
  try{
    const dir=path.join(root,'output-evidence/security/day137/pending');fs.mkdirSync(dir,{recursive:true});
    const envelope=path.join(dir,'envelope.json');fs.writeFileSync(envelope,JSON.stringify({authorityStatus:'PENDING'}));
    const out='output-evidence/security/day137/new-run';
    assert.throws(()=>validateCampaignPlan({root,providerEnvelope:envelope,photoEnvelope:envelope,out}),/AssertionError/);
    assert(!fs.existsSync(path.join(root,out)));assert(!fs.existsSync(path.join(dir,'request-budget.json')));
  }finally{fs.rmSync(root,{recursive:true,force:true});}
});
