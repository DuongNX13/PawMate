import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,jsonResults} from './gallery-progress-r12.mjs';
const good=()=>({day:116,decision:'BLOCKED',next_day_started:false,defect:'D116-P03',defect_verdict:'CLOSED_WIDGET_SCOPE',
  production_delta:['mobile/lib/features/pets/presentation/create_pet_screen.dart','mobile/lib/features/rescue/application/rescue_create_provider.dart'],native:'NOT_RUN',review:'SELF_CHECK',
  counts:{total:150,tested:93,not_applicable_verified:5,review_required:51,reconciliation_required:1},open_binding_count:52,st16_credit:0,
  focused:{passed:27,failed:[],skipped:[]},affected:{passed:200,failed:[],skipped:[]},full:{passed:1129,failed:[],skipped:['production logout revokes refresh and access tokens across sessions']},
  red:{exit_code:1,failed:6},guards_red:{exit_code:1,failed:8},analyze_exit:0,build_exit:0,source_fingerprint:'a'.repeat(64),candidate_fingerprint:'a'.repeat(64),capture_triplets:18,provenance:'PASS',cleanup:'PASS'});
test('valid progress remains Day BLOCKED',()=>assert.equal(validate(good()).day_acceptance,'BLOCKED'));
test('RED uses actual JSON test events, not expanded reporter text',()=>{
  const log=[{type:'testStart',test:{id:1,name:'gallery denied'}},{type:'testDone',testID:1,result:'error',skipped:false},{type:'done',success:false}].map(JSON.stringify).join('\n');
  assert.deepEqual(jsonResults(log).failed,['gallery denied']);
  assert.equal(jsonResults(log).passed,0);
  assert.throws(()=>jsonResults(log.replace('"done"','"other"')));
});
for(const [name,mutate] of Object.entries({
  'premature Day PASS':d=>d.decision='PASS', 'next Day':d=>d.next_day_started=true,
  'false ST16 credit':d=>d.st16_credit=1,'unauthorized source':d=>d.production_delta.push('mobile/lib/main.dart'),
  'missing focused case':d=>d.focused.passed=26,'failed test':d=>d.full.failed=['failure'],
  'new skip':d=>d.full.skipped.push('new skip'),'analyze failure':d=>d.analyze_exit=1,
  'build failure':d=>d.build_exit=1,'stale source':d=>d.candidate_fingerprint='b'.repeat(64),
  'missing captures':d=>d.capture_triplets=17,'cleanup missing':d=>d.cleanup='INCONCLUSIVE',
  'false native proof':d=>d.native='PASS','false independent review':d=>d.review='INDEPENDENT',
})) test(`reject ${name}`,()=>{const d=good();mutate(d);assert.throws(()=>validate(d));});
