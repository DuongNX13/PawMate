import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {read} from '../day113/reconcile.mjs';
import {PROD,TEST,SPECS,names,validate} from './map-progress-r19.mjs';
function fixture(){
  const rows=structuredClone(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r18/state-application-matrix.json').rows),original_identity=rows.map(r=>`${r.state_id}/${r.family_id}/${r.phase}`),source_fingerprint='a'.repeat(64);
  const new_bindings=SPECS.map(s=>({state_id:s[0],family_id:'P2-05',execution:'PASS',basis_verified:true,source_fingerprint,test_names:names(s),capture_count:s[1],outcome:s[2]}));
  for(const b of new_bindings)Object.assign(rows.find(r=>r.state_id===b.state_id&&r.family_id===b.family_id),{status:'TESTED',proof:b});
  const passed=[...SPECS.flatMap(names),...[1,1.3,2].map(x=>`D116 R19 filtered-empty P2-05 recovery text${x.toFixed(1)}`)];
  return{day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,delta:[PROD,TEST].sort(),production_delta:[PROD],rows,original_identity,new_bindings,open:23,focused:{passed:[...passed],skipped:[]},affected:{passed:[...passed]},full:{passed:[...passed,...Array.from({length:1213},(_,i)=>`other ${i}`)],skipped:['production logout revokes refresh and access tokens across sessions'],skip_reasons:['Requires the local PawMate backend and seeded mobile E2E account.']},full_exit:0,analyze_exit:0,build_exit:0,validator_exit:0,build_reuse:false,capture_triplets:27,red_failed:3,counterfactual_failed:3,defects:[{id:'D116-P09',status:'CLOSED_WIDGET_SCOPE'}],cleanup:'PASS',provenance:'PASS',historical_receipts_require_final_equivalence:true,final_visual_equivalence:'PENDING'};
}
test('positive R19 progress leaves full Day116 blocked',()=>assert.equal(validate(fixture()).day_acceptance,'BLOCKED'));
test('import with publish argv never writes',()=>{const p=spawnSync(process.execPath,['--input-type=module','-e',"process.argv[2]='publish';await import('./scripts/qa/day116/map-progress-r19.mjs');console.log('IMPORT_ONLY');"],{encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'IMPORT_ONLY')});
for(const [label,mutate]of Object.entries({
  'premature PASS':d=>d.decision='PASS','next Day':d=>d.next_day_started=true,'native inflation':d=>d.native='PASS',
  'wrong delta':d=>d.delta.push('mobile/lib/main.dart'),'wrong production delta':d=>d.production_delta=[],
  'missing row':d=>d.rows.pop(),'duplicate row':d=>d.rows[0]=d.rows[1],'missing binding':d=>d.new_bindings.pop(),
  'stale source':d=>d.new_bindings[0].source_fingerprint='b'.repeat(64),'unverified requirement':d=>d.new_bindings[0].basis_verified=false,
  'wrong outcome':d=>d.new_bindings[0].outcome='','missing captures':d=>d.new_bindings[0].capture_count=0,'wrong capture total':d=>d.capture_triplets=21,
  'wrong remaining':d=>d.open=0,'missing focused action':d=>d.focused.passed.pop(),'missing affected action':d=>d.affected.passed.pop(),
  'missing full action':d=>d.full.passed[0]='missing','new skip':d=>d.full.skipped.push('new skip'),
  'analyze failed':d=>d.analyze_exit=1,'build failed':d=>d.build_exit=1,'full failed':d=>d.full_exit=1,'validator failed':d=>d.validator_exit=1,
  'stale build reused':d=>d.build_reuse=true,'missing original RED':d=>d.red_failed=0,'missing counterfactual':d=>d.counterfactual_failed=0,
  'defect not closed':d=>d.defects[0].status='OPEN','cleanup gap':d=>d.cleanup='INCONCLUSIVE','provenance gap':d=>d.provenance='INCONCLUSIVE',
  'false visual PASS':d=>d.final_visual_equivalence='PASS','false historical equivalence':d=>d.historical_receipts_require_final_equivalence=false,
}))test(`reject ${label}`,()=>{const d=fixture();mutate(d);assert.throws(()=>validate(d))});
