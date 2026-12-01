import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateDelta,validateHostCleanup} from './validate-day136-final.mjs';

const root = new URL('../../../',import.meta.url);
const load = relative => JSON.parse(fs.readFileSync(new URL(relative,root),'utf8'));
const fixture = () => {
  const before=load('output-evidence/security/day136/cloud-closure-20261001-r1/final-readback-v2.json');
  const after=structuredClone(before);after.future_function_defaults[0].global_public_execute=false;
  after.captured_at='2026-10-01T11:00:03Z';
  const contract=load('output-evidence/security/day136/cloud-final-20261001-r2/contract.json');
  const defaults={marker:'DAY136_FUTURE_DEFAULT_PREFLIGHT',current_user:'postgres',status:'SAFE_DEFAULT',
    captured_at:'2026-10-01T11:00:04Z',application_rows_exported:0,cloud_mutations:0,
    baseline:[{owner_name:'postgres',explicit_global_acl:true,grants:[{grantee:'postgres',grantable:false,privilege:'EXECUTE'}]}]};
  const patch={runId:contract.runId,projectRef:contract.projectRef,executions:1,status:'DAY136_FUTURE_FUNCTION_DEFAULT_PATCH_PASS',
    editorExact:true,sourceSha256:contract.patch.sha256,existingDataMutation:false,completedAt:'2026-10-01T11:00:02Z'};
  const capture={runId:contract.runId,projectRef:contract.projectRef,editorExact:true,deviceCapturedAt:after.captured_at,metadataDrift:[]};
  return {before,after,defaults,patch,capture,contract};
};
const pass = f => validateDelta(f.before,f.after,f.defaults,f.patch,f.capture,f.contract).every(row => row.pass);
test('complete positive fixture is accepted',()=>assert.equal(pass(fixture()),true));
test('counterfactual PUBLIC default leak is rejected',()=>{const f=fixture();f.after.future_function_defaults[0].global_public_execute=true;assert.equal(pass(f),false);});
test('wrong future owner is rejected',()=>{const f=fixture();f.after.future_function_defaults[0].owner_name='other_owner';assert.equal(pass(f),false);});
test('existing function change is rejected',()=>{const f=fixture();f.after.function_inventory.pop();assert.equal(pass(f),false);});
test('existing bucket change is rejected',()=>{const f=fixture();f.after.storage_buckets[0].public=!f.after.storage_buckets[0].public;assert.equal(pass(f),false);});
test('wrong patch identity is rejected',()=>{const f=fixture();f.patch.sourceSha256='bad';assert.equal(pass(f),false);});
test('second patch execution is rejected',()=>{const f=fixture();f.patch.executions=2;assert.equal(pass(f),false);});
test('stale readback is rejected',()=>{const f=fixture();f.after.captured_at='2026-09-01T00:00:00Z';assert.equal(pass(f),false);});
test('GLOBAL ACL still exposes PUBLIC is rejected',()=>{const f=fixture();f.defaults.baseline[0].grants.unshift({grantee:'PUBLIC',grantable:false,privilege:'EXECUTE'});assert.equal(pass(f),false);});
test('missing independent GLOBAL ACL row is rejected',()=>{const f=fixture();f.defaults.baseline=[];assert.equal(pass(f),false);});
test('live host cleanup requires actual empty process/port readbacks',()=>{
  const f={verdict:'PASS',ports:[55445,55439,56386],listeners:[],runOwnedPostgres:[],
    noProcessesStoppedByThisContinuation:true,capturedAt:'2026-10-01T11:00:00Z'};
  assert.equal(validateHostCleanup(f),true);
  assert.equal(validateHostCleanup({...f,listeners:[{LocalPort:55445}]}),false);
  assert.equal(validateHostCleanup({...f,runOwnedPostgres:[{ProcessId:123}]}),false);
  assert.equal(validateHostCleanup({verdict:'PASS'}),false);
});
