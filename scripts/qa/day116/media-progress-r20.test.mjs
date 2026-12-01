import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {read} from '../day113/reconcile.mjs';
import {PROD,TEST,names,validate} from './media-progress-r20.mjs';
function fixture(){
  const rows=structuredClone(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r19/state-application-matrix.json').rows),original_identity=rows.map(r=>`${r.state_id}/${r.family_id}/${r.phase}`),source_fingerprint='a'.repeat(64);
  const binding={state_id:'ST-16',family_id:'P1-06',execution:'PASS',basis_verified:true,source_fingerprint,test_names:names,capture_count:15};
  Object.assign(rows.find(r=>r.state_id==='ST-16'&&r.family_id==='P1-06'),{status:'TESTED',proof:binding});
  const passed=[...names,'R13a','R13b','R13c'];
  return{day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,delta:[PROD,TEST].sort(),production_delta:[PROD],rows,original_identity,binding,open:22,focused:{passed:[...passed],skipped:[]},affected:{passed:[...passed]},full:{passed:[...passed,...Array.from({length:1222},(_,i)=>`other ${i}`)],skipped:['production logout revokes refresh and access tokens across sessions'],skip_reasons:['Requires the local PawMate backend and seeded mobile E2E account.']},full_exit:0,analyze_exit:0,build_exit:0,validator_exit:0,build_reuse:false,capture_triplets:24,red_failed:6,red_passed:3,defects:[{id:'D116-P10',status:'CLOSED_WIDGET_SCOPE'}],cleanup:'PASS',provenance:'PASS',historical_receipts_require_final_equivalence:true,final_visual_equivalence:'PENDING'};
}
test('positive R20 closes one binding but not full Day116',()=>assert.equal(validate(fixture()).day_acceptance,'BLOCKED'));
test('import with publish argument is read only',()=>{const p=spawnSync(process.execPath,['--input-type=module','-e',"process.argv[2]='publish';await import('./scripts/qa/day116/media-progress-r20.mjs');console.log('IMPORT_ONLY');"],{encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'IMPORT_ONLY')});
for(const [label,mutate]of Object.entries({
  'whole Day PASS':d=>d.decision='PASS','next Day':d=>d.next_day_started=true,'native inflation':d=>d.native='PASS',
  'wrong delta':d=>d.delta.push('mobile/lib/main.dart'),'wrong prod':d=>d.production_delta=[],
  'missing row':d=>d.rows.pop(),'duplicate row':d=>d.rows[0]=d.rows[1],'unverified basis':d=>d.binding.basis_verified=false,
  'stale source':d=>d.binding.source_fingerprint='b'.repeat(64),'wrong owner':d=>d.binding.family_id='P1-05','wrong captures':d=>d.binding.capture_count=0,
  'missing action':d=>d.focused.passed.shift(),'missing affected':d=>d.affected.passed.shift(),'missing full':d=>d.full.passed.shift(),
  'new skip':d=>d.full.skipped.push('new skip'),'wrong open count':d=>d.open=0,'wrong RED':d=>d.red_failed=0,
  'missing old regression':d=>d.red_passed=0,'failed full':d=>d.full_exit=1,'failed build':d=>d.build_exit=1,
  'failed analyze':d=>d.analyze_exit=1,'failed validator':d=>d.validator_exit=1,'stale APK':d=>d.build_reuse=true,
  'capture total':d=>d.capture_triplets=15,'cleanup gap':d=>d.cleanup='INCONCLUSIVE','provenance gap':d=>d.provenance='INCONCLUSIVE',
  'false visual PASS':d=>d.final_visual_equivalence='PASS','false equivalence':d=>d.historical_receipts_require_final_equivalence=false,
}))test(`reject ${label}`,()=>{const d=fixture();mutate(d);assert.throws(()=>validate(d))});
