import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {isDeepStrictEqual as eq} from 'node:util';
import {buildChatLocalPlan} from './day137-chatlocal-plan-r16d.mjs';import {buildChatLocalPlan as original} from './day137-chatlocal-plan-r16.mjs';import {validateChatLocalCase} from './day137-chatlocal-oracle-r16.mjs';
export function loadChatResumedPack(root){
  const load=relative=>{const dir=path.resolve(root,relative),read=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8')),loadReference=ref=>{const p=path.resolve(root,ref.path);assert(p.startsWith(dir+path.sep));const b=fs.readFileSync(p);assert.equal(b.length,ref.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),ref.sha256);return JSON.parse(b.toString());};const pre=read('preflight-references.json');return {relative,results:read('cross-role-results.json'),plan:loadReference(pre.plan),fixture:loadReference(pre.fixture),db4:read('db4-jest.json'),cleanup:read('cleanup.json'),fixtureCleanup:read('fixture-cleanup.json'),loadReference,summary:fs.existsSync(path.join(dir,'db4-summary.json'))?read('db4-summary.json'):null,firstFailure:fs.existsSync(path.join(dir,'runner-first-failure.json'))?read('runner-first-failure.json'):null};};
  return {first:load('output-evidence/security/day137/d137-local-chatlocal-20261005-r16'),suffix:load('output-evidence/security/day137/d137-local-chatlocal-20261005-r16d'),schema:fs.readFileSync(path.join(root,'backend/prisma/schema.prisma'),'utf8'),budget:JSON.parse(fs.readFileSync(path.join(root,'output-evidence/security/day137/d137-chatlocal-20261005-r16/request-budget.json'),'utf8'))};
}
export function validateChatResumedPack(s){
  const errors=[];let assertions=0;const check=(v,n)=>{assertions++;if(!v)errors.push(n);};const a=s.first,b=s.suffix,f=a.fixture.values,plan=buildChatLocalPlan(f);
  check(eq(a.fixture.values,b.fixture.values),'SAME_FIXTURE_IDENTITIES');check(eq(a.plan.cases,original(f))&&eq(a.plan.cases.slice(0,67),plan.slice(0,67))&&eq(b.plan.cases,plan.slice(67)),'EXACT_PREFIX_AND_SUFFIX_PLANS');
  check(a.results.cases.length===68&&a.results.cases.slice(0,67).every(c=>c.verdict==='PASS')&&a.results.cases.at(-1).id===plan[67].id&&a.results.cases.at(-1).verdict==='FAIL'&&a.firstFailure?.error==='Cross-role proof exit 1','FIRST_FAILURE_PRESERVED');
  check(b.results.resumedAfterAcceptedPrefix===67&&b.results.cases.length===58&&b.results.verdict==='PASS_CHATLOCAL_SLICE','SUFFIX_VERDICT_DENOMINATOR');
  check(a.results.requestCount===87&&b.results.requestCount===84&&s.budget.total===171&&s.budget.cloud===0,'ONE_BUDGET_NO_RESET');
  const chosen=[...a.results.cases.slice(0,67),...b.results.cases];check(chosen.length===125&&new Set(chosen.map(c=>c.id)).size===125,'DENOMINATOR');
  for(const part of [a,b]){
    const r=part.results;check(r.schemaVersion===1&&r.runId===part.plan.runId&&r.runId===part.fixture.runId&&r.sourceFingerprint===part.plan.sourceFingerprint&&r.sourceFingerprint===part.fixture.sourceFingerprint&&r.sourceFingerprint===a.results.sourceFingerprint&&r.cloudCalls===0,'PACK_IDENTITY');
    check(part.db4.success&&part.db4.numPassedTests===10&&part.db4.numPassedTestSuites===4&&part.db4.numFailedTests===0&&part.db4.numPendingTests===0,'DB4_NO_SKIP');
    check(Object.keys(part.cleanup).length===6&&Object.values(part.cleanup).every(v=>v===true),'OWNED_CLEANUP');
    check(part.fixtureCleanup.runId===r.runId&&part.fixtureCleanup.sourceFingerprint===r.sourceFingerprint&&part.fixtureCleanup.fixtureOnlyDisposable&&part.fixtureCleanup.cloudCalls===0&&part.fixtureCleanup.remainingRows===0&&part.fixtureCleanup.redisRemaining===0&&Object.values(part.fixtureCleanup.sqlAfter).every(t=>t.count===0),'FIXTURE_READBACK');
  }
  check(b.summary?.runId===b.results.runId&&b.summary.testExit===0&&b.summary.apiExit===0&&b.summary.verdict==='PASS','SUFFIX_NATIVE_EXIT');
  for(let i=0;i<plan.length;i++){
    const p=plan[i],part=i<67?a:b,c=chosen.find(c=>c.id===p.id);if(!c){errors.push('MISSING:'+p.id);continue;}
    check(c.verdict==='PASS'&&Date.parse(c.endedAt)>=Date.parse(c.startedAt)&&!!c.reviewer&&Array.isArray(c.command)&&Date.parse(c.endedAt)<s.budget.deadlineMs-300000,'CASE_OUTCOME:'+p.id);
    const auth=c.precondition.auth;check(p.role==='anonymous'?auth===null:auth?.boundary==='independent redis-cli session and user-index readback'&&auth.session.userId===f.users[p.role]&&auth.key===`auth:session:${auth.session.id}`&&eq(auth.index,[auth.session.id])&&Boolean(auth.session.revokedAt)===(p.state==='revoked'),'AUTH_PRECONDITION:'+p.id);
    try{const proof=validateChatLocalCase({planned:p,actual:c,raw:part.loadReference(c.responseRef),sql:part.loadReference(c.sqlRef),fixture:f,runId:part.results.runId,sourceFingerprint:part.results.sourceFingerprint,producerHash:part.plan.producerHash,schema:s.schema});assertions+=proof.assertions;errors.push(...proof.errors.map(e=>p.id+':'+e));}catch(e){errors.push(p.id+':REFERENCE:'+e.message);}
  }
  return {verdict:errors.length?'PARTIAL':'PASS_CHATLOCAL_SLICE',errors,selected:125,baseline:15,assertions,acceptedPrefix:67,acceptedSuffix:58,totalRequests:171,providerMediaBytesProven:false,fullDay137Acceptance:false};
}
