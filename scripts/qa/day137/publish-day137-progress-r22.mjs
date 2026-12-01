import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'../../..');
const control='output-evidence/security/day137/d137-local-state-controls-20261005-r22';
const priv='output-evidence/security/day137/d137-private-media-20261005-r20';
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const ref=p=>{const b=fs.readFileSync(path.join(root,p));return{path:p,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};};
const verify=r=>assert.deepEqual(ref(r.path),r);
const old=read('docs/management/gates/D137-SECURITY-PROGRESS-20261005-R19.json');
const native=read(control+'/acceptance-validation.json'),bindings=read(priv+'/canonical-bindings.json'),remaining=read(priv+'/remaining-queue.json');
assert.equal(native.nativeCases,9); assert.equal(native.fullDay137Acceptance,false);
assert.equal(bindings.explicitBaselineBound,305); assert.equal(remaining.rows.length,20);
for(const p of [priv,control]){const f=read(p+'/freeze-validation.json');verify(f.manifest);read(f.manifest.path).files.forEach(verify);}
old.dependency_gate && verify(old.dependency_gate);
const gate={...old,scope:'R20 private/native media plus R22 nine native state journeys; full Day incomplete',
  previous_progress_gate:ref('docs/management/gates/D137-SECURITY-PROGRESS-20261005-R19.json'),
  report:ref('docs/qa/security/day137/DAY137_CONTINUATION_20261005_R22.md'),
  canonical_bindings:ref(priv+'/canonical-bindings.json'),remaining_queue:ref(priv+'/remaining-queue.json'),
  generated_at:new Date().toISOString(),current_results:{...old.current_results,
    explicit_baseline_slice_bound:305,other_baseline_bindings_remaining:20,private_recipes:25,private_assertions:444,
    native_state_journeys:9,native_state_runtime_requests:91,native_state_cloud_requests:0,
    full_state_contract_complete:false,full_day_acceptance:false},
  blockers:['20 canonical provider bindings: verify-email5, upload-ticket5, complete5, review-photo5',
    'full state/field/effect/privacy acceptance and early-security signoff/delta checklist incomplete',
    'focused independent re-review not complete: worker capacity unavailable',
    'quality complexity proof and authoritative coverage-policy disposition incomplete'],
  new_scoped_proof:{private:ref(priv+'/acceptance-validation.json'),native:ref(control+'/acceptance-validation.json'),
    cleanup:ref(control+'/cleanup-provenance-validation.json'),freeze:ref(control+'/freeze-validation.json'),
    catalog:ref('output-evidence/security/day137/d137-contract-20261005-r22/validation.json'),
    independent_review:'PARTIAL_INITIAL_REVIEW_ONLY_FOCUSED_FOLLOWUP_PENDING'},
  runner_disposition:{r20:1,r22_prefix:1,r22_suffix:0,historicalFailuresPreserved:true},
  quality_interpretation:{coverageAuthority:'Vault generic>=80; CI example uses lines; no branch-specific D137 authority found',
    metrics:read(old.quality.path).coverage,complexity:'UNVERIFIED',lsp:'unavailable; not a mandatory D137 gate',allMandatoryQualityGatesPassed:false},
};
function validate(g){
  assert.equal(g.schema_version,1);assert.equal(g.day,137);assert.equal(g.decision,'BLOCKED');
  assert.equal(g.execution_status,'IN_PROGRESS');assert.equal(g.exit_gate_passed,false);
  assert.equal(g.next_day_started,false);assert.equal(g.history_overwritten,false);
  assert.equal(g.current_results.explicit_baseline_slice_bound,305);assert.equal(g.current_results.baseline_required,325);
  assert.equal(g.current_results.other_baseline_bindings_remaining,20);
  assert.equal(g.current_results.full_state_contract_complete,false);assert.equal(g.current_results.full_day_acceptance,false);
  assert.equal(g.current_results.native_state_journeys,9);assert.equal(g.current_results.native_state_cloud_requests,0);
  for(const r of [g.previous_progress_gate,g.dependency_gate,g.report,g.canonical_bindings,g.remaining_queue,
    ...Object.values(g.new_scoped_proof).filter(r=>typeof r==='object')])verify(r);
  assert.equal(g.runner_disposition.r22_prefix,1);assert.equal(g.runner_disposition.r22_suffix,0);
}
validate(gate);
const mutations=[g=>g.exit_gate_passed=true,g=>g.current_results.full_day_acceptance=true,
  g=>g.current_results.explicit_baseline_slice_bound=325,g=>g.current_results.native_state_journeys=59,
  g=>g.new_scoped_proof.cleanup.sha256='wrong',g=>g.next_day_started=true];
mutations.forEach(fn=>{const g=structuredClone(gate);fn(g);assert.throws(()=>validate(g));});
const out='docs/management/gates/D137-SECURITY-PROGRESS-20261005-R22.json';
fs.writeFileSync(path.join(root,out),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
const vr='output-evidence/security/day137/d137-progress-validation-20261005-r22.json';
fs.writeFileSync(path.join(root,vr),JSON.stringify({verdict:'PASS_PROGRESS_SCHEMA_REFS_NOT_DAY_ACCEPTANCE',
  gate:ref(out),positiveControls:1,negativeControls:mutations.length,canonical:305,pending:20,
  nativeStates:9,fullDay137Acceptance:false},null,2)+'\n',{flag:'wx'});
validate(read(out));console.log(JSON.stringify({gate:out,canonical:305,pending:20,nativeStates:9,decision:'BLOCKED'}));
