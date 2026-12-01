import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBoundedClosure} from './closure-validation.mjs';
const h='a'.repeat(64),p='mobile/lib/features/rescue/presentation/rescue_map_screen.dart';
const pin={path:'fixture',bytes:1,sha256:h};
const rows=Array.from({length:150},(_,i)=>({state_id:`ST-${i}`,family_id:'P1-05',phase:'phase1',status:'TESTED',evidence:[pin],proof:{execution:'PASS',test_name:`case${i}`,outcome:'request retry renders new data',source_fingerprint:h,command_exit:0,test_done_result:'success',skipped:false,capture:[{test_name:`case${i}`,source_fingerprint:h,artifacts:[pin]}]}}));
const baseline={rows};
const make=()=>structuredClone({day:116,contract_revision:'R9_BOUNDED_RECOVERY',source_fingerprint:h,rows,reference_count:36,flag_off_count:8,open_product_defects:0,next_day_started:false,
  deviation:{allowed_production_paths:[p],production_changes:[{path:p,before:{...pin,path:'run/before/'+p},after:{...pin,path:p,sha256:'b'.repeat(64)}}],diff:pin,authority:pin,red:{exit_code:1,oracle:'ACTUAL_RETRY_HIT_TEST',evidence:[pin]},green:{exit_code:0,oracle:'ACTUAL_RETRY_AND_LOCATION_QUERY',scales:[1,1.3,2],location_calls_after:2,api_calls_after:2,evidence:[pin]}},
  quality:{
    full:{decision:'PASS',exit_code:0,passed:100,failed:0,skips:['Requires the local PawMate backend and seeded mobile E2E account.'],evidence:[pin]},
    analyze:{decision:'PASS',exit_code:0,evidence:[pin]},
    build:{decision:'PASS',exit_code:0,evidence:[pin]},
    cleanup:{decision:'PASS',active_owned_processes:0,evidence:[pin]},
    provenance:{decision:'PASS',unauthorized_delta:0,evidence:[pin]},
  },
  obligations:Object.fromEntries(['C03','C04','C05','H05','H12','H16'].map(k=>[k,{decision:'PASS',evidence:[pin]}]))});
const verify=r=>{assert.equal(r.bytes,1);assert(/^[ab]{64}$/.test(r.sha256));};
test('valid 150-row bounded product closure accepted',()=>assert.equal(validateBoundedClosure(make(),baseline,verify).decision,'PASS'));
for(const [name,mutate] of [
  ['missing row',m=>m.rows.pop()],
  ['duplicate row',m=>m.rows[1]=m.rows[0]],
  ['TESTED but execution FAIL',m=>m.rows[0].proof.execution='FAIL'],
  ['screenshot another case',m=>m.rows[0].proof.capture[0].test_name='other'],
  ['stale source',m=>m.rows[0].proof.source_fingerprint='b'.repeat(64)],
  ['source-free N/A',m=>{m.rows[0].status='NOT_APPLICABLE_VERIFIED';m.rows[0].disposition={reason:'code currently lacks it'};}],
  ['unauthorized production file',m=>m.deviation.production_changes[0].path='mobile/lib/app.dart'],
  ['missing CTA outcome',m=>delete m.rows[0].proof.outcome],
  ['full suite nonzero',m=>m.quality.full.decision='FAIL'],
  ['full exit nonzero with PASS label',m=>m.quality.full.exit_code=1],
  ['no tests executed',m=>m.quality.full.passed=0],
  ['no build artifact',m=>m.quality.build.evidence=[]],
  ['unproven cleanup',m=>m.quality.cleanup.decision='INCONCLUSIVE'],
  ['bad hash',m=>m.rows[0].evidence[0].sha256='x'.repeat(64)],
  ['no behavioral RED',m=>m.deviation.red.oracle='COMPILE_FAILURE'],
  ['open new defect',m=>m.open_product_defects=1],
])test(`reject ${name}`,()=>{const m=make();mutate(m);assert.throws(()=>validateBoundedClosure(m,baseline,verify));});
