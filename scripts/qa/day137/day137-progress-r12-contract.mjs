export function validateProgressR12(gate) {
  const errors=[];
  const check=(condition,name)=>{if(!condition)errors.push(name);};
  check(gate.day===137&&gate.decision==='BLOCKED'&&gate.execution_status==='IN_PROGRESS','DAY_STATE');
  check(gate.exit_gate_passed===false&&gate.current_results.full_day_acceptance===false,'NO_FALSE_PASS');
  check(gate.current_results.explicit_baseline_slice_bound===150&&gate.current_results.other_baseline_bindings_remaining===175&&gate.current_results.baseline_required===325,'CANONICAL_DENOMINATOR');
  const v=gate.current_results.vetlocal;
  check(v?.required===125&&v.executed===46&&v.passed===45&&v.failed===1&&v.not_run===79&&v.new_bindings===0&&v.api_exit===1,'FAILED_MATRIX');
  check(gate.blockers.some(b=>b.id==='D137-VET-DECIMAL-01'&&b.status==='RESOLVED_NARROW_FIX_VERIFIED'),'NEARBY_RESOLUTION');
  check(gate.blockers.some(b=>b.id==='D137-REVIEW-DECIMAL-02'&&b.status==='OPEN'&&b.classification==='PRODUCT_DEFECT'),'REVIEW_DEFECT_OPEN');
  check(gate.blockers.some(b=>b.id==='D137-DEPENDENCY-AUDIT-R12'&&b.status==='OPEN'),'AUDIT_OPEN');
  check(gate.next_day.D113==='NOT_STARTED_ENTRY_NOT_SATISFIED'&&gate.next_day.D138==='NOT_STARTED_REQUIRES_D137_AND_D126_PASS','NEXT_DAY_NOT_OPEN');
  check(gate.protected_changes.production===true&&gate.protected_changes.production_allowlist?.length===1&&gate.protected_changes.production_allowlist[0]==='backend/src/repositories/prisma-vet-nearby-store.ts'&&gate.protected_changes.old_gates===false,'APPROVED_SOURCE_DELTA');
  check(gate.quality.full_regression_passed===455&&gate.quality.full_regression_skipped===10&&gate.quality.db4_passed===10&&gate.quality.db4_skipped===0&&gate.quality.same_skipped_names_covered===true,'TEST_AND_SKIP_DISPOSITION');
  check(gate.quality.audit_high===10&&gate.quality.audit_low===1&&gate.quality.audit_critical===0&&gate.quality.whole_backend_coverage_passed===false,'NO_FALSE_QUALITY_PASS');
  return {verdict:errors.length?'REJECT':'PASS_HANDOFF_STATUS_ONLY',errors,day137Acceptance:false};
}
