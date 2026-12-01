import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {read} from '../day113/reconcile.mjs';
import {TESTS,SPECS,names,validate} from './journey-progress-r17.mjs';
function fixture(){
  const rows=structuredClone(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r16/state-application-matrix.json').rows),original_identity=rows.map(r=>`${r.state_id}/${r.family_id}/${r.phase}`),source_fingerprint='a'.repeat(64);
  const new_bindings=SPECS.map(s=>({state_id:s[0],family_id:s[1],execution:'PASS',basis_verified:true,source_fingerprint,test_names:names(s),capture_count:s[3],outcome:s[4]}));
  for(const b of new_bindings)Object.assign(rows.find(r=>r.state_id===b.state_id&&r.family_id===b.family_id),{status:'TESTED',proof:b});
  const passed=[...new Set(SPECS.flatMap(names))];
  return{day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,delta:TESTS.slice(),production_delta:[],rows,original_identity,new_bindings,open:30,focused:{passed:[...passed],skipped:[]},affected:{passed:[...passed]},full:{passed:[...passed,...Array.from({length:1183},(_,i)=>`other ${i}`)],skipped:['production logout revokes refresh and access tokens across sessions'],skip_reasons:['Requires the local PawMate backend and seeded mobile E2E account.']},full_exit:0,analyze_exit:0,build_exit:0,build_reuse:{production_and_inputs_unchanged:true,apk:{sha256:'042d1e3a445b13af56da0c88729da51dfe3ce296267955ee25ea1130903367ca'}},capture_triplets:39,cleanup:'PASS',provenance:'PASS',login_branch:'STOPPED_TEST_DEFECT_NOT_ACCEPTED',historical_receipts_require_final_equivalence:true,final_visual_equivalence:'PENDING'};
}
test('valid R17 seven bindings still leave Day116 BLOCKED',()=>assert.equal(validate(fixture()).day_acceptance,'BLOCKED'));
test('publish argv import does not run publication',()=>{const p=spawnSync(process.execPath,['--input-type=module','-e',"process.argv[2]='publish';await import('./scripts/qa/day116/journey-progress-r17.mjs');console.log('IMPORT_ONLY');"],{encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'IMPORT_ONLY')});
for(const [label,mutate]of Object.entries({
  'premature PASS':d=>d.decision='PASS','next Day':d=>d.next_day_started=true,'native inflation':d=>d.native='PASS',
  'production change':d=>d.production_delta.push('mobile/lib/main.dart'),'wrong delta':d=>d.delta.pop(),
  'missing row':d=>d.rows.pop(),'duplicate row':d=>d.rows[0]=d.rows[1],'missing binding':d=>d.new_bindings.pop(),
  'unverified basis':d=>d.new_bindings[0].basis_verified=false,'stale source':d=>d.new_bindings[0].source_fingerprint='b'.repeat(64),
  'wrong open count':d=>d.open=29,'wrong outcome':d=>d.new_bindings[0].outcome='',
  'missing captures':d=>d.new_bindings[0].capture_count=0,'incorrect total captures':d=>d.capture_triplets=45,
  'missing focused test':d=>d.focused.passed[0]='different','new skip':d=>d.full.skipped.push('new skip'),
  'missing full proof':d=>d.full.passed[0]='different','missing affected proof':d=>d.affected.passed.pop(),
  'nonzero full':d=>d.full_exit=1,'nonzero analyze':d=>d.analyze_exit=1,'nonzero build':d=>d.build_exit=1,
  'stale build':d=>d.build_reuse.production_and_inputs_unchanged=false,'wrong APK':d=>d.build_reuse.apk.sha256='b'.repeat(64),
  'cleanup gap':d=>d.cleanup='INCONCLUSIVE','provenance gap':d=>d.provenance='INCONCLUSIVE',
  'stopped branch counted':d=>d.login_branch='PASS','false visual acceptance':d=>d.final_visual_equivalence='PASS',
  'false source equivalence':d=>d.historical_receipts_require_final_equivalence=false,
}))test(`reject ${label}`,()=>{const d=fixture();mutate(d);assert.throws(()=>validate(d))});
