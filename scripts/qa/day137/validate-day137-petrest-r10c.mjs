import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {isDeepStrictEqual as eq} from 'node:util';
import {buildPetRestPlan} from './day137-petrest-plan-r10.mjs';import {validatePetRestCase} from './day137-petrest-oracle-r10.mjs';
export function loadPetRestPack(root,relative){
  const dir=path.resolve(root,relative);assert(dir.startsWith(path.join(root,'output-evidence/security/day137')+path.sep));const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'));
  const loadReference=ref=>{const absolute=path.resolve(root,ref.path);assert(absolute.startsWith(dir+path.sep));const b=fs.readFileSync(absolute);assert.equal(b.length,ref.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),ref.sha256);return JSON.parse(b.toString('utf8'));};
  const pre=read('preflight-references.json');return {results:read('cross-role-results.json'),plan:loadReference(pre.plan),fixture:loadReference(pre.fixture),schema:fs.readFileSync(path.join(root,'backend/prisma/schema.prisma'),'utf8'),db4:read('db4-jest.json'),summary:read('db4-summary.json'),cleanup:read('cleanup.json'),fixtureCleanup:read('fixture-cleanup.json'),loadReference};
}
export function validatePetRestPack(s){
  const errors=[];let assertions=0;const check=(v,n)=>{if(!v)errors.push(n);};const {results:r,plan,fixture,db4,summary,cleanup,fixtureCleanup}=s;
  check(r.schemaVersion===1&&r.runId===plan.runId&&r.runId===fixture.runId&&r.sourceFingerprint===plan.sourceFingerprint&&r.sourceFingerprint===fixture.sourceFingerprint,'PACK_IDENTITY');
  check(eq(plan.cases,JSON.parse(JSON.stringify(buildPetRestPlan(fixture.values)))),'FIXTURE_REBUILT_PLAN');check(r.cases.length===65&&new Set(r.cases.map(c=>c.id)).size===65,'DENOMINATOR');
  check(r.verdict==='PASS_PETREST_SLICE'&&r.cloudCalls===0&&r.requestCount===69,'VERDICT_REQUESTS');
  check(summary.runId===r.runId&&summary.testExit===0&&summary.apiExit===0&&summary.verdict==='PASS','NATIVE_EXITS');
  check(db4.success&&db4.numPassedTests===10&&db4.numPassedTestSuites===4&&db4.numFailedTests===0&&db4.numPendingTests===0,'DB4_NO_SKIP');
  check(Object.keys(cleanup).length===6&&Object.values(cleanup).every(v=>v===true),'OWNED_CLEANUP');check(fixtureCleanup.runId===r.runId&&fixtureCleanup.sourceFingerprint===r.sourceFingerprint&&fixtureCleanup.fixtureOnlyDisposable&&fixtureCleanup.cloudCalls===0&&fixtureCleanup.remainingRows===0&&fixtureCleanup.redisRemaining===0&&fixtureCleanup.storageRemoved===true,'FIXTURE_READBACK');
  for(const p of plan.cases){const c=r.cases.find(c=>c.id===p.id);if(!c){errors.push('MISSING:'+p.id);continue;}check(c.verdict==='PASS'&&Date.parse(c.endedAt)>=Date.parse(c.startedAt)&&!!c.reviewer&&Array.isArray(c.command),'CASE_OUTCOME:'+p.id);try{const proof=validatePetRestCase({planned:p,actual:c,raw:s.loadReference(c.responseRef),sql:s.loadReference(c.sqlRef),fixture:fixture.values,runId:r.runId,sourceFingerprint:r.sourceFingerprint,producerHash:plan.producerHash,schema:s.schema});assertions+=proof.assertions;errors.push(...proof.errors.map(e=>p.id+':'+e));}catch(e){errors.push(p.id+':REFERENCE:'+e.message);}}
  return {verdict:errors.length?'PARTIAL':'PASS_PETREST_SLICE',errors,selected:65,baseline:20,assertions,fullDay137Acceptance:false};
}
