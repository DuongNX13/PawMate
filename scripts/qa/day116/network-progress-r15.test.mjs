import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {read} from '../day113/reconcile.mjs';
import {SPECS,TEST,PROD,names,actionNames,validate} from './network-progress-r15.mjs';
test('import under publish argv has no historical or current publication side effect',()=>{
  const p=spawnSync(process.execPath,['--input-type=module','-e',"process.argv[2]='publish'; await import('./scripts/qa/day116/network-progress-r15.mjs'); console.log('IMPORT_ONLY');"],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'IMPORT_ONLY');
});
function fixture(){
  const rows=structuredClone(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r14/state-application-matrix.json').rows),original_identity=rows.map(r=>`${r.state_id}/${r.family_id}/${r.phase}`),source_fingerprint='a'.repeat(64);
  const new_bindings=SPECS.map(s=>({state_id:s.state,family_id:s.family,execution:'PASS',basis_verified:true,source_fingerprint,test_names:names(s),text_scales:[1,1.3,2],outcome:s.outcome,media_count:6}));
  for(const b of new_bindings)Object.assign(rows.find(r=>r.state_id===b.state_id&&r.family_id===b.family_id),{status:'TESTED',proof:b});
  const passed=[...SPECS.flatMap(names),...actionNames];
  return{day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,production_delta:[PROD],source_delta:[PROD,TEST].sort(),rows,original_identity,counts:{total:150,tested:104,not_applicable_verified:5,review_required:40,reconciliation_required:1},open_binding_count:41,new_bindings,focused:{passed:[...passed],skipped:[]},affected:{passed:[...passed],skipped:[]},full:{passed:[...passed,...Array.from({length:1150},(_,i)=>`other ${i}`)],skipped:['production logout revokes refresh and access tokens across sessions'],skip_reasons:['Requires the local PawMate backend and seeded mobile E2E account.']},analyze_exit:0,build_exit:0,capture_triplets:39,cleanup:'PASS',provenance:'PASS',st16_closed:false,historical_receipts_require_final_equivalence:true,defects:['D116-P04','D116-P05','D116-P06'].map(id=>({id,status:'CLOSED_WIDGET_SCOPE'})),red_evidence:{p04_failed:9,p05_layout_failed:1,p06_sheet_failed:1}};
}
test('valid five bindings and three widget fixes do not imply whole Day PASS',()=>assert.equal(validate(fixture()).day_acceptance,'BLOCKED'));
for(const [name,mutate]of Object.entries({
  'premature PASS':d=>d.decision='PASS','next Day':d=>d.next_day_started=true,'native inflation':d=>d.native='PASS',
  'unapproved production':d=>d.production_delta.push('mobile/lib/main.dart'),'wrong source delta':d=>d.source_delta.pop(),
  'missing row':d=>d.rows.pop(),'duplicate identity':d=>d.rows[0]=d.rows[1],'wrong count':d=>d.counts.tested++,
  'missing binding':d=>d.new_bindings.pop(),'duplicate binding':d=>d.new_bindings[0]=d.new_bindings[1],
  'stale proof':d=>d.new_bindings[0].source_fingerprint='b'.repeat(64),'unverified requirement':d=>d.new_bindings[0].basis_verified=false,
  'no outcome':d=>d.new_bindings[0].outcome='','missing media':d=>d.new_bindings[0].media_count=0,
  'focused skip':d=>d.focused.skipped.push('skip'),'missing action test':d=>d.focused.passed.pop(),
  'missing full name':d=>d.full.passed[0]='other fixture','affected omission':d=>d.affected.passed.pop(),
  'new skip':d=>d.full.skipped.push('new skip'),'bad analyze':d=>d.analyze_exit=1,'bad build':d=>d.build_exit=1,
  'no red':d=>d.red_evidence.p04_failed=0,'no layout red':d=>d.red_evidence.p05_layout_failed=0,
  'missing defect':d=>d.defects.pop(),'unresolved defect':d=>d.defects[0].status='OPEN',
  'bad cleanup':d=>d.cleanup='INCONCLUSIVE','bad provenance':d=>d.provenance='INCONCLUSIVE',
  'bad capture denominator':d=>d.capture_triplets--,'false ST16 closure':d=>d.st16_closed=true,
  'false equivalence':d=>d.historical_receipts_require_final_equivalence=false,
}))test(`reject ${name}`,()=>{const d=fixture();mutate(d);assert.throws(()=>validate(d));});
