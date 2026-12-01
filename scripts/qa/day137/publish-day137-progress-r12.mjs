import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {validateProgressR12} from './day137-progress-r12-contract.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const ref=p=>{const b=fs.readFileSync(p);return {path:p,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')};};
const verify=f=>assert.deepEqual(ref(f.path),f);
const previous='docs/management/gates/D137-SECURITY-PROGRESS-20261005-R11.json';
assert.equal(ref(previous).sha256,'3f977a37151f08876300dffbf87f2742b1dc1a60f730ecb4aa1366988ca7e31a');
const old=read(previous),control='output-evidence/security/day137/d137-vet-decimal-20261005-r12';
const source=read(control+'/source-manifest.json');source.files.forEach(verify);
read(control+'/evidence-manifest.json').files.forEach(verify);
assert.equal(read(control+'/acceptance-validation.json').verdict,'FAIL_PRODUCT_DEFECT');
assert.equal(read(control+'/cleanup-provenance-validation.json').verdict,'PASS_CLEANUP_PROVENANCE_ONLY');
assert.equal(read(control+'/quality-validation.json').verdict,'PARTIAL_SECURITY_AUDIT_FAIL');
const checkpoint='Knowledge log/knowledge_10-17_05-10-2026.md';
const next={...old,
  scope:'Full D137 incomplete; R12 approved Nearby Decimal fix verified; new Review Decimal product defect and dependency audit open',
  decision:'BLOCKED',execution_status:'IN_PROGRESS',exit_gate_passed:false,
  previous_progress_gate:ref(previous),source_fingerprint:source.sourceFingerprint,
  accepted_historical_source_fingerprint:old.source_fingerprint,
  source_manifest:ref(control+'/source-manifest.json'),
  report:ref('docs/qa/security/day137/DAY137_CONTINUATION_20261005_R12.md'),
  manifest:ref(control+'/evidence-manifest.json'),
  acceptance_validation:ref(control+'/acceptance-validation.json'),
  cleanup_validation:ref(control+'/cleanup-provenance-validation.json'),
  integrity_validation:ref(control+'/freeze-validation.json'),
  quality_validation:ref(control+'/quality-validation.json'),
  current_results:{...old.current_results,vetlocal:{required:125,executed:46,passed:45,failed:1,not_run:79,new_bindings:0,api_exit:1},decimal_fix_focused_tests_pass:31,decimal_fix_focused_skip:0},
  blockers:old.blockers.map(b=>b.id==='D137-VET-DECIMAL-01'?{...b,status:'RESOLVED_NARROW_FIX_VERIFIED',resolution_scope:'Approved ONE Nearby adapter delta; actual Decimal red/green + ten real-SQL Nearby recipes PASS. Full Vet matrix remains incomplete.',resolution_evidence:ref(control+'/red-green-validation.json')}:b).concat([
    {id:'D137-REVIEW-DECIMAL-02',status:'OPEN',classification:'PRODUCT_DEFECT',evidence:ref(control+'/product-defect.json'),resolution_scope:'Proposed review adapter + new regression extension; approval requested, not yet received at publication'},
    {id:'D137-DEPENDENCY-AUDIT-R12',status:'OPEN',classification:'HIGH_DEVELOPMENT_DEPENDENCY_AUDIT_FINDINGS',evidence:ref(control+'/dependency-audit.json'),resolution_scope:'Separate dependency deviation required before any lockfile/install change; no runtime risk dismissal'},
  ]),
  failed_slice_artifacts:[...old.failed_slice_artifacts,{manifest:ref(control+'/evidence-manifest.json'),acceptance:ref(control+'/acceptance-validation.json'),defect:ref(control+'/product-defect.json'),cleanup:ref(control+'/cleanup-provenance-validation.json'),envelope:ref(control+'/envelope-closure.json')}],
  scope_budget:{...old.scope_budget,additional_slices:[...old.scope_budget.additional_slices,read(control+'/envelope-closure.json')]},
  protected_changes:{production:true,production_allowlist:['backend/src/repositories/prisma-vet-nearby-store.ts'],new_test_allowlist:['backend/tests/prisma-vet-nearby-store.decimal.test.ts'],other_original_production_unchanged:true,old_gates:false,protected_files:1106,historical_verified_files:3306,rollback:read(control+'/pre-edit-baseline.json').rollback},
  quality:{build_exit:0,lint_exit:0,full_regression_passed:455,full_regression_skipped:10,full_regression_failed:0,db4_passed:10,db4_skipped:0,same_skipped_names_covered:true,focused_passed:31,focused_skipped:0,audit_high:10,audit_low:1,audit_critical:0,audit_exit:1,whole_backend_coverage_passed:false,scoped_adapter_coverage:{lines:95.83,statements:92.59,branches:76.47,functions:87.5}},
  knowledge_checkpoint:ref(checkpoint),
};
const contract=validateProgressR12(next);assert.equal(contract.verdict,'PASS_HANDOFF_STATUS_ONLY',JSON.stringify(contract.errors));
const walk=v=>{if(!v||typeof v!=='object')return;if(typeof v.path==='string'&&typeof v.sha256==='string')verify(v);else Object.values(v).forEach(walk);};walk(next);
const target='docs/management/gates/D137-SECURITY-PROGRESS-20261005-R12.json';
fs.writeFileSync(target,JSON.stringify(next,null,2)+'\n',{flag:'wx'});
fs.copyFileSync(checkpoint,'D:/My Playground/Knowledge log/'+checkpoint.split('/').at(-1),fs.constants.COPYFILE_EXCL);
const out='output-evidence/security/day137/d137-progress-r12-handoff-validation.json';
fs.writeFileSync(out,JSON.stringify({...contract,verdict:'PASS_HANDOFF_STATUS_AND_REFERENCES_ONLY',gate:ref(target),publisher:ref('scripts/qa/day137/publish-day137-progress-r12.mjs'),checkedAt:new Date().toISOString()},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(read(out)));
