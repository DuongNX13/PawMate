import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {isDeepStrictEqual as eq} from 'node:util';
import {buildPublicPlan} from './day137-public-plan-r8.mjs';
export function validatePublicCase({planned:p,actual:c,loadReference,runId,sourceFingerprint,producerHash}){
  const errors=[];let assertions=0;const check=(v,n)=>{assertions++;if(!v)errors.push(n);};
  check(c.id===p.id&&c.runId===runId&&c.sourceFingerprint===sourceFingerprint&&c.role===p.role&&c.method===p.method&&c.url===p.url&&c.state===p.state,'CASE_IDENTITY');
  try{
    const r=loadReference(c.responseRef),s=loadReference(c.sqlRef);
    for(const d of [r,s])check(d.runId===runId&&d.caseId===p.id&&d.sourceFingerprint===sourceFingerprint&&d.producerHash===producerHash&&d.role===p.role&&d.method===p.method&&d.url===p.url&&d.state===p.state,'RAW_IDENTITY');
    check(r.status===p.expectedStatus&&r.status===200,'STATUS');
    check(typeof s.query==='string'&&s.query.startsWith('SELECT jsonb_object_agg')&&s.command?.at(-1)===s.query,'INDEPENDENT_SQL_QUERY');
    check(eq(s.before,s.after),'ZERO_DB_EFFECT');check(Object.keys(s.before).length>20,'WHOLE_TABLE_SNAPSHOT');
    check(s.before.outbox_events.count===s.after.outbox_events.count,'ZERO_OUTBOX');check(Date.parse(s.endedDb)>=Date.parse(s.startedDb),'DB_WINDOW');
    if(['/health','/ready'].includes(p.url)){
      check(r.contentType?.startsWith('application/json'),'JSON_TYPE');check(eq(JSON.parse(r.body),{status:p.url==='/health'?'ok':'ready'}),'OPERATIONAL_FIELDS');
    }else{
      check(r.contentType==='text/html; charset=utf-8','HTML_TYPE');
      check(typeof r.body==='string'&&r.body.startsWith('<!doctype html>')&&r.body.includes('<html lang="vi">')&&r.body.includes('PawMate Auth')&&r.body.includes('href="pawmate://auth/callback"'),'CALLBACK_GENERIC_SHAPE');
      check(!r.body.includes('<img src=x onerror=fixture>')&&!r.body.includes('&lt;img src=x onerror=fixture&gt;'),'QUERY_NOT_REFLECTED');
      check(!/\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b/.test(r.body),'NO_RAW_CREDENTIALS');
    }
  }catch(e){errors.push(`BAD_REFERENCE_OR_BODY:${e.message}`);}
  return {verdict:errors.length?'PARTIAL':'PASS',errors,assertions};
}
export function loadPublicPack(root,relative){
  const dir=path.resolve(root,relative);assert(dir.startsWith(path.join(root,'output-evidence/security/day137')+path.sep));const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
  const loadReference=ref=>{const absolute=path.resolve(root,ref.path);assert(absolute.startsWith(dir+path.sep),'OUTSIDE_RUN_REFERENCE');const b=fs.readFileSync(absolute);assert.equal(b.length,ref.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),ref.sha256);return JSON.parse(b.toString('utf8'));};
  const pre=read('preflight-references.json');return {results:read('cross-role-results.json'),plan:loadReference(pre.plan),fixture:loadReference(pre.fixture),db4:read('db4-jest.json'),summary:read('db4-summary.json'),cleanup:read('cleanup.json'),fixtureCleanup:read('fixture-cleanup.json'),loadReference};
}
export function validatePublicPack(s){
  const errors=[];let assertions=0;const check=(v,n)=>{if(!v)errors.push(n);};const {results:r,plan,fixture,db4,summary,cleanup,fixtureCleanup}=s;
  check(r.schemaVersion===1&&r.runId===plan.runId&&r.runId===fixture.runId&&r.sourceFingerprint===plan.sourceFingerprint&&r.sourceFingerprint===fixture.sourceFingerprint,'PACK_IDENTITY');
  check(eq(plan.cases,buildPublicPlan()),'REBUILT_PLAN');check(r.cases.length===30&&new Set(r.cases.map(c=>c.id)).size===30,'DENOMINATOR');
  check(r.verdict==='PASS_PUBLIC_SLICE'&&r.cloudCalls===0&&r.requestCount===34,'VERDICT_REQUESTS');
  check(summary.runId===r.runId&&summary.testExit===0&&summary.apiExit===0&&summary.verdict==='PASS','NATIVE_EXITS');
  check(db4.success&&db4.numPassedTests===10&&db4.numPassedTestSuites===4&&db4.numFailedTests===0&&db4.numPendingTests===0,'DB4_NO_SKIP');
  check(Object.keys(cleanup).length===6&&Object.values(cleanup).every(v=>v===true),'OWNED_CLEANUP');check(fixtureCleanup.runId===r.runId&&fixtureCleanup.sourceFingerprint===r.sourceFingerprint&&fixtureCleanup.fixtureOnlyDisposable&&fixtureCleanup.cloudCalls===0&&fixtureCleanup.remainingRows===0&&fixtureCleanup.redisRemaining===0,'FIXTURE_READBACK');
  for(const p of plan.cases){const c=r.cases.find(c=>c.id===p.id);if(!c){errors.push(`MISSING:${p.id}`);continue;}check(c.verdict==='PASS'&&Date.parse(c.endedAt)>=Date.parse(c.startedAt)&&!!c.reviewer&&Array.isArray(c.command),`CASE_OUTCOME:${p.id}`);const proof=validatePublicCase({planned:p,actual:c,loadReference:s.loadReference,runId:r.runId,sourceFingerprint:r.sourceFingerprint,producerHash:plan.producerHash});assertions+=proof.assertions;errors.push(...proof.errors.map(e=>`${p.id}:${e}`));}
  return {verdict:errors.length?'PARTIAL':'PASS_PUBLIC_SLICE',errors,selected:30,baseline:20,assertions,fullDay137Acceptance:false};
}
