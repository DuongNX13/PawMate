import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {read} from '../day113/reconcile.mjs';
import {PROD,TEST,SPECS,names,validate} from './vet-progress-r16.mjs';
function fixture(){
  const rows=structuredClone(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r15/state-application-matrix.json').rows),original_identity=rows.map(r=>`${r.state_id}/${r.family_id}/${r.phase}`),source_fingerprint='a'.repeat(64);
  const new_bindings=SPECS.map(s=>({state_id:s[0],family_id:s[1],execution:'PASS',basis_verified:true,source_fingerprint,test_names:names(s),capture_count:6,outcome:'Actual retry or clear action changes expected query and restores the exact vet.'}));
  for(const b of new_bindings)Object.assign(rows.find(r=>r.state_id===b.state_id&&r.family_id===b.family_id),{status:'TESTED',proof:b});
  const passed=SPECS.flatMap(names);
  return{day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,delta:[PROD,TEST].sort(),production_delta:[PROD],rows,original_identity,new_bindings,open:37,focused:{passed:[...passed],skipped:[]},affected:{passed:[...passed]},full:{passed:[...passed,...Array.from({length:1171},(_,i)=>`other ${i}`)],skipped:['production logout revokes refresh and access tokens across sessions'],skip_reasons:['Requires the local PawMate backend and seeded mobile E2E account.']},analyze_exit:0,build_exit:0,capture_triplets:24,red_failed:7,counterfactual_failed:7,cleanup:'PASS',provenance:'PASS',historical_receipts_require_final_equivalence:true,defects:[{id:'D116-P07',status:'CLOSED_WIDGET_SCOPE'},{id:'D116-P08',status:'CLOSED_WIDGET_SCOPE'}]};
}
test('valid R16 local progress still leaves Day116 BLOCKED',()=>assert.equal(validate(fixture()).day_acceptance,'BLOCKED'));
test('publish argv import is read only',()=>{const p=spawnSync(process.execPath,['--input-type=module','-e',"process.argv[2]='publish';await import('./scripts/qa/day116/vet-progress-r16.mjs');console.log('IMPORT_ONLY');"],{encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'IMPORT_ONLY')});
for(const [label,mutate]of Object.entries({
  'premature PASS':d=>d.decision='PASS','next Day':d=>d.next_day_started=true,'native inflation':d=>d.native='PASS',
  'unauthorized production':d=>d.production_delta.push('mobile/lib/main.dart'),'wrong delta':d=>d.delta.pop(),
  'missing row':d=>d.rows.pop(),'duplicate row':d=>d.rows[0]=d.rows[1],'missing binding':d=>d.new_bindings.pop(),
  'unverified basis':d=>d.new_bindings[0].basis_verified=false,'stale source':d=>d.new_bindings[0].source_fingerprint='b'.repeat(64),
  'false open denominator':d=>d.open=36,'no outcome':d=>d.new_bindings[0].outcome='',
  'no captures':d=>d.new_bindings[0].capture_count=0,'bad captures':d=>d.capture_triplets=20,
  'missing named test':d=>d.focused.passed[0]='different','new skip':d=>d.full.skipped.push('new skip'),
  'missing full proof':d=>d.full.passed[0]='different','missing affected proof':d=>d.affected.passed.pop(),
  'nonzero analyze':d=>d.analyze_exit=1,'nonzero build':d=>d.build_exit=1,'no RED':d=>d.red_failed=0,
  'no counterfactual':d=>d.counterfactual_failed=0,'cleanup gap':d=>d.cleanup='INCONCLUSIVE',
  'provenance gap':d=>d.provenance='INCONCLUSIVE','missing defect':d=>d.defects.pop(),
  'false final equivalence':d=>d.historical_receipts_require_final_equivalence=false,
}))test(`reject ${label}`,()=>{const d=fixture();mutate(d);assert.throws(()=>validate(d))});
