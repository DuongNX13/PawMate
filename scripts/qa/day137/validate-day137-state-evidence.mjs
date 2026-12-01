// Validates only explicit revoked-state bindings; never promotes baseline/family coverage.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const digest=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
export function validateRevokedStates(contract,results,loadOracle){
 assert.equal(results.sourceFingerprint,contract.sourceFingerprint,'SOURCE_IDENTITY');
 const accepted=[],rejected=[];
 for(const c of results.cases.filter(c=>c.requirementId)){
  try{
   const r=contract.requirements.find(r=>r.id===c.requirementId);
   assert(r&&r.state==='revoked_bearer','DECLARED_STATE');
   assert.equal(c.runId,results.runId,'RUN_IDENTITY');assert.equal(c.sourceFingerprint,contract.sourceFingerprint,'CASE_SOURCE_IDENTITY');
   assert.equal(c.role,r.role);assert.equal(c.state,r.state);assert.equal(c.verdict,'PASS');assert.equal(c.expected,401);assert.equal(c.actual.status,401);
   const url=c.url.split('?')[0];const pattern=r.path.split('/').map(p=>p.startsWith(':')?'[^/]+':p.replace(/[.*+?^\$\{\}()|[\]\\]/g,'\\$&')).join('/');
   assert.equal(c.method,r.method);assert(new RegExp('^'+pattern+'$').test(url),'ROUTE_IDENTITY');
   assert(Number.isFinite(Date.parse(c.startedAt))&&Date.parse(c.endedAt)>=Date.parse(c.startedAt),'TIME');
   const o=loadOracle(c.sqlOracle);assert.equal(o.runId,c.runId);assert.equal(o.id,c.id);assert.equal(digest(o.before),c.precondition.beforeSqlHash);assert.deepEqual(o.after,o.before);
   const expected={http_status:401,fresh_independent_sql:digest(o.before),rejected_no_db_outbox_effect:digest(o.before)};
   assert.deepEqual(r.assertionIds,Object.keys(expected),'ASSERTION_CONTRACT');
   for(const [id,value] of Object.entries(expected)){const f=c.fieldChecks?.filter(f=>f.id===id);assert.equal(f?.length,1,'EXPLICIT_UNIQUE_FIELD:'+id);assert.deepEqual(f[0].expected,value,'FIELD_EXPECTED:'+id);assert.deepEqual(f[0].actual,value,'FIELD_ACTUAL:'+id);}
   assert(!accepted.includes(r.id),'DUPLICATE_REQUIREMENT');accepted.push(r.id);
  }catch(error){rejected.push({caseId:c.id,error:String(error)});}
 }
 return {kind:'DAY137_REVOKED_STATE_BINDING',verdict:accepted.length>0&&rejected.length===0?'PASS_SUBSET':'FAIL',acceptedRequirementIds:accepted,rejected,requiredRevokedRows:contract.requirements.filter(r=>r.state==='revoked_bearer').length,dayAcceptance:'PARTIAL'};
}

