import test from 'node:test';
import assert from 'node:assert/strict';
import {read} from '../day113/reconcile.mjs';
import {SPECS,TEST,names,parseTests,validateProgress} from './collection-progress-r14.mjs';
function fixture() {
  const rows=structuredClone(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r13/state-application-matrix.json').rows),original_identity=rows.map(r=>`${r.state_id}/${r.family_id}/${r.phase}`),source_fingerprint='a'.repeat(64);
  const new_bindings=SPECS.map(s=>({state_id:s.state,family_id:s.family,execution:'PASS',source_fingerprint,test_names:names(s),text_scales:[1,1.3,2],outcome:s.outcome,basis_verified:true,media_count:6}));
  for(const b of new_bindings)Object.assign(rows.find(r=>r.state_id===b.state_id&&r.family_id===b.family_id),{status:'TESTED',proof:b});
  const passed=new_bindings.flatMap(b=>b.test_names);
  return {day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,source_delta:[TEST],production_delta:[],rows,original_identity,new_bindings,counts:{total:150,tested:99,not_applicable_verified:5,review_required:45,reconciliation_required:1},open_binding_count:46,focused:{passed:[...passed],skipped:[]},full:{passed:[...passed,...Array.from({length:1132},(_,i)=>`other ${i}`)],skipped:['production logout revokes refresh and access tokens across sessions'],skip_reasons:['Requires the local PawMate backend and seeded mobile E2E account.']},analyze_exit:0,capture_triplets:42,cleanup:'PASS',provenance:'PASS',build:{decision:'REUSED_PRODUCTION_UNCHANGED'},st16_closed:false,historical_receipts_require_final_equivalence:true};
}
test('positive progress validates six unique bindings without Day PASS',()=>assert.equal(validateProgress(fixture()).day_acceptance,'BLOCKED'));
for(const [name,change] of Object.entries({
  'premature PASS':d=>d.decision='PASS','next Day':d=>d.next_day_started=true,
  'production change':d=>d.production_delta=['mobile/lib/main.dart'],'wrong delta':d=>d.source_delta=[],
  'missing row':d=>d.rows.pop(),'duplicate row':d=>d.rows[0]=d.rows[1],
  'invented identity':d=>d.rows[0].family_id='INVENTED','wrong counts':d=>d.counts.tested++,
  'missing binding':d=>d.new_bindings.pop(),'stale source':d=>d.new_bindings[0].source_fingerprint='b'.repeat(64),
  'missing full named proof':d=>d.full.passed[0]='missing','focused skip':d=>d.focused.skipped=['new skip'],
  'new full skip':d=>d.full.skipped.push('new skip'),'missing basis':d=>d.new_bindings[0].basis_verified=false,
  'missing media':d=>d.new_bindings[0].media_count=0,'missing outcome':d=>d.new_bindings[0].outcome='',
  'analyze nonzero':d=>d.analyze_exit=1,'incomplete captures':d=>d.capture_triplets=41,
  'bad cleanup':d=>d.cleanup='INCONCLUSIVE','false ST16 closure':d=>d.st16_closed=true,
  'false visual equivalence':d=>d.historical_receipts_require_final_equivalence=false,
}))test(`reject ${name}`,()=>{const d=fixture();change(d);assert.throws(()=>validateProgress(d));});
test('JSON parser accepts completed named positive',()=>{const e=[{type:'testStart',test:{id:1,name:'actual case'}},{type:'testDone',testID:1,result:'success',skipped:false},{type:'done',success:true}];assert.deepEqual(parseTests(e.map(JSON.stringify).join('\n'),0).passed,['actual case']);});
test('JSON parser rejects nonzero, no terminal, missing test completion and failed case',()=>{
  const e=[{type:'testStart',test:{id:1,name:'actual case'}},{type:'testDone',testID:1,result:'success',skipped:false},{type:'done',success:true}];
  assert.throws(()=>parseTests(e.map(JSON.stringify).join('\n'),1));
  for(const bad of [e.slice(0,2),[e[0],e[2]],[e[0],{...e[1],result:'error'},e[2]]])assert.throws(()=>parseTests(bad.map(JSON.stringify).join('\n'),0));
});
