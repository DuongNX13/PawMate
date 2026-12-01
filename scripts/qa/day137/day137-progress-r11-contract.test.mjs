import test from 'node:test';
import assert from 'node:assert/strict';
import {validateProgressR11} from './day137-progress-r11-contract.mjs';
const positive=()=>({day:137,decision:'BLOCKED',execution_status:'IN_PROGRESS',exit_gate_passed:false,current_results:{full_day_acceptance:false,explicit_baseline_slice_bound:150,other_baseline_bindings_remaining:175,baseline_required:325,vetlocal:{required:125,executed:26,passed:25,failed:1,not_run:99,new_bindings:0,api_exit:1}},blockers:[{id:'D137-VET-DECIMAL-01',status:'OPEN',classification:'PRODUCT_DEFECT'}],next_day:{D113:'NOT_STARTED_ENTRY_NOT_SATISFIED',D138:'NOT_STARTED_REQUIRES_D137_AND_D126_PASS'},protected_changes:{production:false}});
test('faithful blocked handoff accepted, not whole-Day acceptance',()=>assert.equal(validateProgressR11(positive()).verdict,'PASS_HANDOFF_STATUS_ONLY'));
test('false PASS, altered denominator, partial Vet binding and next-Day opening rejected',()=>{
 for(const mutate of [g=>g.decision='PASS',g=>g.exit_gate_passed=true,g=>g.current_results.other_baseline_bindings_remaining=135,g=>g.current_results.vetlocal.new_bindings=40,g=>g.current_results.vetlocal.api_exit=0,g=>g.blockers[0].status='CLOSED',g=>g.next_day.D113='READY',g=>g.protected_changes.production=true]){
  const g=positive();mutate(g);assert.equal(validateProgressR11(g).verdict,'REJECT');
 }
});
