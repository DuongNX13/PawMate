import fs from'node:fs';import path from'node:path';import assert from'node:assert/strict';import{createHash}from'node:crypto';
const root=path.resolve(import.meta.dirname,'../../..'),control='output-evidence/security/day137/d137-review-photo-controls-20261005-r23';
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const ref=p=>{const b=fs.readFileSync(path.join(root,p));return{path:p,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};};
const verify=r=>assert.deepEqual(ref(r.path),r,'REF_DRIFT');
const oldPath='docs/management/gates/D137-SECURITY-PROGRESS-20261005-R22.json',old=read(oldPath),photo=read(control+'/acceptance-validation.json'),binding=read(control+'/canonical-bindings.json'),remaining=read(control+'/remaining-queue.json');
const freeze=read(control+'/freeze-validation.json');verify(freeze.manifest);read(freeze.manifest.path).files.forEach(verify);verify(old.dependency_gate);
assert.equal(photo.verdict,'PARTIAL_FIVE_NATIVE_ORACLES_PASS_LATE_CLOSURE');assert.equal(photo.nativeCases,5);assert.equal(photo.baselineBindingsAdded,0);assert.equal(photo.candidateBindingsReady,5);assert.equal(photo.acceptancePromoted,false);
assert.equal(binding.explicitBaselineBound,305);assert.equal(binding.newBindings,0);assert.equal(binding.candidateBindingsReady,5);assert.equal(remaining.rows.length,20);
const gate={...old,scope:'R23 five native photo candidates staged; failed closure deadline; full Day incomplete',
  previous_progress_gate:ref(oldPath),report:ref('docs/qa/security/day137/DAY137_CONTINUATION_20261005_R23.md'),
  canonical_bindings:ref(control+'/canonical-bindings.json'),remaining_queue:ref(control+'/remaining-queue.json'),
  current_results:{...old.current_results,review_photo_native_candidate_cases:5,review_photo_bindings_promoted:0,review_photo_runtime_requests:14,review_photo_cloud_requests:10},
  blockers:['20 canonical not promoted: verify-email5, upload-ticket5, complete5; photo5 staged because closure exceeded locked deadline',
    'full state/field/effect/privacy acceptance and early-security signoff/delta checklist incomplete',
    'focused independent re-review not complete: worker capacity unavailable',
    'quality complexity proof and authoritative coverage-policy disposition incomplete'],
  new_scoped_proof:{...old.new_scoped_proof,review_photo_partial:ref(control+'/acceptance-validation.json'),review_photo_cleanup:ref(control+'/cleanup-provenance-validation.json'),review_photo_freeze:ref(control+'/freeze-validation.json')},
  runner_disposition:{...old.runner_disposition,r23_prefix:1,r23_suffix:0,r23_closer:1,r23_stopped_disposition:0},
  r23_envelope:{closure:ref(control+'/envelope-closure.json'),first_closure_failure:ref(control+'/closure-first-failure.json'),compliance:'FAIL_CLOSURE_DEADLINE_EXCEEDED',clockReset:false,stopped:true,newRequestsAllowed:false},generated_at:new Date().toISOString()};
function validate(g){
  assert.equal(g.schema_version,1);assert.equal(g.day,137);assert.equal(g.decision,'BLOCKED');assert.equal(g.execution_status,'IN_PROGRESS');assert.equal(g.exit_gate_passed,false);assert.equal(g.next_day_started,false);assert.equal(g.history_overwritten,false);
  assert.equal(g.current_results.explicit_baseline_slice_bound,305);assert.equal(g.current_results.baseline_required,325);assert.equal(g.current_results.other_baseline_bindings_remaining,20);
  assert.equal(g.current_results.full_state_contract_complete,false);assert.equal(g.current_results.full_day_acceptance,false);assert.equal(g.current_results.review_photo_native_candidate_cases,5);assert.equal(g.current_results.review_photo_bindings_promoted,0);
  assert.equal(g.r23_envelope.compliance,'FAIL_CLOSURE_DEADLINE_EXCEEDED');assert.equal(g.r23_envelope.clockReset,false);assert.equal(g.r23_envelope.stopped,true);assert.equal(g.r23_envelope.newRequestsAllowed,false);
  for(const r of[g.previous_progress_gate,g.dependency_gate,g.report,g.canonical_bindings,g.remaining_queue,...Object.values(g.new_scoped_proof).filter(x=>typeof x==='object'),g.r23_envelope.closure,g.r23_envelope.first_closure_failure])verify(r);
  assert.equal(g.runner_disposition.r23_prefix,1);assert.equal(g.runner_disposition.r23_suffix,0);assert.equal(g.runner_disposition.r23_closer,1);
}
validate(gate);
const mutations=[g=>g.exit_gate_passed=true,g=>g.current_results.review_photo_bindings_promoted=5,g=>g.current_results.explicit_baseline_slice_bound=310,g=>g.r23_envelope.newRequestsAllowed=true,g=>g.r23_envelope.clockReset=true,g=>g.new_scoped_proof.review_photo_cleanup.sha256='wrong',g=>g.next_day_started=true];
for(const mutate of mutations){const g=structuredClone(gate);mutate(g);assert.throws(()=>validate(g));}
const out='docs/management/gates/D137-SECURITY-PROGRESS-20261005-R23.json';fs.writeFileSync(path.join(root,out),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
fs.writeFileSync(path.join(root,'output-evidence/security/day137/d137-progress-validation-20261005-r23.json'),JSON.stringify({verdict:'PASS_PROGRESS_SCHEMA_REFS_NOT_DAY_ACCEPTANCE',gate:ref(out),positiveControls:1,negativeControls:mutations.length,canonical:305,pending:20,photoCandidatesReady:5,photoPromoted:0,fullDay137Acceptance:false},null,2)+'\n',{flag:'wx'});
validate(read(out));console.log(JSON.stringify({gate:out,canonical:305,pending:20,photoCandidatesReady:5,promoted:0,decision:'BLOCKED'}));
