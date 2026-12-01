import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const root=process.cwd(), control='output-evidence/security/day137/d137-persistence-20261002-r6';
const read=p=>JSON.parse(fs.readFileSync(path.resolve(root,p),'utf8'));
const ref=p=>{const b=fs.readFileSync(path.resolve(root,p));return {path:p.replaceAll('\\','/'),bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')};};
const proof=read(control+'/campaign-validation.json'),freeze=read(control+'/freeze-validation.json'),budget=read(control+'/request-budget.json');
assert.equal(proof.verdict,'PASS_PERSISTENCE_CAMPAIGN');assert.equal(freeze.verdict,'PASS_STABLE_HASH_SECOND_READ');
const manifest=read(control+'/evidence-manifest.json');
for(const r of manifest.files)assert.deepEqual(ref(r.path),r);
assert.equal(budget.total,699);assert.equal(budget.cloud,0);
const gate={
  schema_version:1,day:137,scope:'Full D137-T01..T05/V01..V04 incomplete; R6 persisted Pet/Health/Reminder slice',
  decision:'PARTIAL',execution_status:'IN_PROGRESS',exit_gate_passed:false,
  source_fingerprint:manifest.sourceFingerprint,
  previous_progress_gate:ref('docs/management/gates/D137-SECURITY-PROGRESS-20261002-R5.json'),
  dependency_gate:ref('docs/management/gates/D136-SECURITY-EXIT-20261001.json'),
  report:ref('docs/qa/security/day137/DAY137_CONTINUATION_20261002_R6.md'),
  manifest:ref(control+'/evidence-manifest.json'),acceptance_validation:ref(control+'/campaign-validation.json'),
  cleanup_validation:ref(control+'/cleanup-provenance-validation.json'),integrity_validation:ref(control+'/freeze-validation.json'),
  independent_review:ref('docs/qa/security/day137/DAY137_PERSISTENCE_R6_FOCUSED_REREVIEW.md'),
  current_results:{persistence_slice:'PASS_PERSISTENCE_CAMPAIGN',base_executions:335,supplement_executions:17,field_assertions:1409,explicit_baseline_slice_bound:65,baseline_required:325,other_baseline_bindings_remaining:260,full_state_contract_complete:false,local_tests_pass:43,local_tests_skip:0,db_suites_pass:4,db_tests_pass:10,db_tests_skip:0,full_day_acceptance:false},
  blockers:[{id:'D137-B02',status:'OPEN',classification:'FULL_APPLICABLE_STATE_FIELD_EFFECT_CONTRACT_BINDINGS'},{id:'R6-FINAL-VALIDATOR-REVIEW',status:'OPEN_INCONCLUSIVE',classification:'INDEPENDENT_NEGATIVE_CONTROL_CERTIFICATION_NOT_COMPLETED'},{id:'D137-SIGNOFF-DELTA',status:'OPEN',classification:'EARLY_SECURITY_SIGNOFF_AND_D113_D126_DELTA'}],
  next_day:{D113:'NOT_STARTED_ENTRY_NOT_SATISFIED',D138:'NOT_STARTED_REQUIRES_D137_AND_D126_PASS',D139:'NOT_STARTED'},
  scope_budget:{status:'CLOSED_FROZEN',requests_used:699,requests_max:800,cloud_calls:0,original_deadline_ms:budget.deadlineMs,reset:false},
  protected_changes:{production:false,old_gates:false,protected_files:1105,historical_verified_files:736},
  knowledge_checkpoint:ref('Knowledge log/knowledge_18-53_02-10-2026.md')
};
const schema={schema_version:'number',day:'number',scope:'string',decision:'string',execution_status:'string',exit_gate_passed:'boolean',source_fingerprint:'string',previous_progress_gate:'object',dependency_gate:'object',report:'object',manifest:'object',acceptance_validation:'object',cleanup_validation:'object',integrity_validation:'object',independent_review:'object',current_results:'object',blockers:'array',next_day:'object',scope_budget:'object',protected_changes:'object',knowledge_checkpoint:'object'};
assert.deepEqual(Object.keys(gate).sort(),Object.keys(schema).sort());
for(const [key,type] of Object.entries(schema))assert.equal(Array.isArray(gate[key])?'array':typeof gate[key],type,key);
assert.equal(gate.decision,'PARTIAL');assert.equal(gate.exit_gate_passed,false);
const file='docs/management/gates/D137-SECURITY-PROGRESS-20261002-R6.json';
fs.writeFileSync(path.resolve(root,file),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
const validation={verdict:'PASS_PROGRESS_SCHEMA_AND_LINKS_ONLY',gate:ref(file),expectedKeyTypes:schema,fullDay137Acceptance:false,checkedAt:new Date().toISOString()};
const out='output-evidence/security/day137/d137-persistence-handoff-20261002-r6';
fs.mkdirSync(path.resolve(root,out));
fs.writeFileSync(path.resolve(root,out,'schema-validation.json'),JSON.stringify(validation,null,2)+'\n',{flag:'wx'});
fs.writeFileSync(path.resolve(root,out,'envelope-closure.json'),JSON.stringify({status:'CLOSED_FROZEN',closedAt:new Date().toISOString(),requestBudget:ref(control+'/request-budget.json'),remainingRequestsNotAuthorizedForReuse:101,originalDeadlineMs:budget.deadlineMs,cleanup:'all owned runs stopped/readback zero',proofManifest:ref(control+'/evidence-manifest.json')},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({schema:validation.verdict,gate:validation.gate,decision:gate.decision,exit:false}));
