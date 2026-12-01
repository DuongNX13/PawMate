export function validateProgressR11(gate) {
 const errors=[];
 const check=(condition,name)=>{if(!condition)errors.push(name);};
 check(gate.day===137&&gate.decision==='BLOCKED'&&gate.execution_status==='IN_PROGRESS','DAY_STATE');
 check(gate.exit_gate_passed===false&&gate.current_results.full_day_acceptance===false,'NO_FALSE_PASS');
 check(gate.current_results.explicit_baseline_slice_bound===150&&gate.current_results.other_baseline_bindings_remaining===175&&gate.current_results.baseline_required===325,'CANONICAL_DENOMINATOR');
 const v=gate.current_results.vetlocal;
 check(v?.executed===26&&v.passed===25&&v.failed===1&&v.not_run===99&&v.required===125&&v.new_bindings===0&&v.api_exit===1,'FAILED_MATRIX');
 check(gate.blockers.some(b=>b.id==='D137-VET-DECIMAL-01'&&b.status==='OPEN'&&b.classification==='PRODUCT_DEFECT'),'PRODUCT_DEFECT_OPEN');
 check(gate.next_day.D113==='NOT_STARTED_ENTRY_NOT_SATISFIED'&&gate.next_day.D138==='NOT_STARTED_REQUIRES_D137_AND_D126_PASS','NEXT_DAY_NOT_OPEN');
 check(gate.protected_changes.production===false,'NO_PRODUCTION_CHANGE');
 return {verdict:errors.length?'REJECT':'PASS_HANDOFF_STATUS_ONLY',errors,day137Acceptance:false};
}
