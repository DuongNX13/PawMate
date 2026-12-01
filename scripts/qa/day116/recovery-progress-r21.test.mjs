import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {read} from '../day113/reconcile.mjs';
import {PROD,ENTRY,MEDIA,SPECS,names,validate} from './recovery-progress-r21.mjs';
export function fixture(){
  const rows=structuredClone(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r20/state-application-matrix.json').rows),original_identity=rows.map(r=>`${r.state_id}/${r.family_id}/${r.phase}`),source_fingerprint='a'.repeat(64);
  const bindings=SPECS.map(s=>{const b={state_id:s[0],family_id:s[1],execution:'PASS',basis_verified:true,source_fingerprint,test_names:names(s),capture_count:s[2],outcome:'A declared fixture exercises the actual owning widget and recovery action.'};Object.assign(rows.find(r=>r.state_id===s[0]&&r.family_id===s[1]),{status:'TESTED',proof:b});return b;});
  const passed=SPECS.flatMap(names),suite=n=>({passed:[...passed,...Array.from({length:n-passed.length},(_,i)=>`other ${i}`)],skipped:[]});
  return {day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,delta:[PROD,ENTRY,MEDIA].sort(),production_delta:[PROD],rows,original_identity,bindings,open:18,focused:suite(36),affected:suite(227),full:{...suite(1267),skipped:['production logout revokes refresh and access tokens across sessions'],skip_reasons:['Requires the local PawMate backend and seeded mobile E2E account.']},full_exit:0,analyze_exit:0,build_exit:0,validator_exit:0,build_reuse:false,capture_triplets:99,red_failures:{missing_remove:24,wrong_retry:24},defects:[{id:'D116-P11',status:'CLOSED_WIDGET_SCOPE'}],cleanup:'PASS',provenance:'PASS',historical_receipts_require_final_equivalence:true,final_visual_equivalence:'PENDING'};
}
test('valid four-binding progress is not whole Day116 PASS',()=>assert.equal(validate(fixture()).day_acceptance,'BLOCKED'));
test('import with publish argument is read only',()=>{const p=spawnSync(process.execPath,['--input-type=module','-e',"process.argv[2]='publish';await import('./scripts/qa/day116/recovery-progress-r21.mjs');console.log('IMPORT_ONLY');"],{encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'IMPORT_ONLY')});
for(const [label,mutate]of Object.entries({
  'whole PASS':d=>d.decision='PASS','advance Day':d=>d.next_day_started=true,'native inflation':d=>d.native='PASS','independent inflation':d=>d.review='INDEPENDENT',
  'wrong delta':d=>d.delta.push('mobile/lib/main.dart'),'wrong production':d=>d.production_delta=[],
  'missing row':d=>d.rows.pop(),'duplicate identity':d=>d.rows[0]=d.rows[1],'missing binding':d=>d.bindings.pop(),'wrong owner':d=>d.bindings[0].family_id='P1-05',
  'missing basis':d=>d.bindings[0].basis_verified=false,'stale source':d=>d.bindings[0].source_fingerprint='b'.repeat(64),'missing capture':d=>d.bindings[0].capture_count--,
  'missing focused action':d=>d.focused.passed.shift(),'missing affected':d=>d.affected.passed.shift(),'missing full':d=>d.full.passed.shift(),'unexpected skip':d=>d.full.skipped.push('skip'),
  'wrong denominator':d=>d.open=0,'missing RED':d=>d.red_failures.missing_remove=0,'missing CTA RED':d=>d.red_failures.wrong_retry=0,
  'failed full':d=>d.full_exit=1,'failed analyze':d=>d.analyze_exit=1,'failed build':d=>d.build_exit=1,'failed validator':d=>d.validator_exit=1,
  'stale APK':d=>d.build_reuse=true,'wrong captures':d=>d.capture_triplets=72,'cleanup missing':d=>d.cleanup='INCONCLUSIVE','provenance missing':d=>d.provenance='INCONCLUSIVE',
  'false visual PASS':d=>d.final_visual_equivalence='PASS','erase historical equivalence':d=>d.historical_receipts_require_final_equivalence=false,
}))test(`reject ${label}`,()=>{const d=fixture();mutate(d);assert.throws(()=>validate(d))});
