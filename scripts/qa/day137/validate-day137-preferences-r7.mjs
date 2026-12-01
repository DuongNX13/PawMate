import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {isDeepStrictEqual as eq} from 'node:util';
import {buildPreferencesPlan,expectedPreferenceFields,sqlPreferenceFields,tableOf} from './day137-preferences-plan-r7.mjs';
import {exactOwnerEffect} from './day137-preferences-effects-r7.mjs';
export function validatePreferenceCase({planned:p,actual:c,fixture:f,loadReference,runId,sourceFingerprint,producerHash}) {
  const errors=[];let assertions=0;const check=(condition,name)=>{assertions++;if(!condition)errors.push(name);};
  check(c.id===p.id&&c.runId===runId&&c.sourceFingerprint===sourceFingerprint&&c.url===p.url&&c.method===p.method&&c.role===p.role&&c.state===p.state&&c.kind===p.kind,'CASE_IDENTITY');
  try {
    const r=loadReference(c.responseRef),s=loadReference(c.sqlRef),table=tableOf(p.kind),userId=f.users[p.role==='anonymous'?'owner_adopter':p.role];
    for(const doc of [r,s])check(doc.runId===runId&&doc.caseId===p.id&&doc.sourceFingerprint===sourceFingerprint&&doc.producerHash===producerHash&&doc.url===p.url&&doc.method===p.method&&doc.role===p.role&&doc.state===p.state&&doc.kind===p.kind,'RAW_IDENTITY');
    const rowQuery=`SELECT coalesce((SELECT to_jsonb(t) FROM ${table} t WHERE user_id='${userId}'::uuid),'null'::jsonb);`;
    const rowsQuery=`SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY user_id),'[]'::jsonb) FROM ${table} t;`;
    check(s.table===table&&s.userId===userId&&s.rowQuery===rowQuery&&s.command?.at(-1)===rowQuery&&s.rowsQuery===rowsQuery&&s.rowsCommand?.at(-1)===rowsQuery,'SQL_COMMAND_TARGET');
    check(Date.parse(s.endedDb)>=Date.parse(s.startedDb),'DB_REQUEST_WINDOW');
    const expectedStatuses=[...p.expectedStatuses].sort((a,b)=>a-b);
    check(Array.isArray(r.responses)&&eq(r.responses.map(x=>x.status).sort((a,b)=>a-b),expectedStatuses),'RESPONSE_STATUSES');
    const success=p.role!=='anonymous'&&['defaults','updated','existing','concurrent_CAS'].includes(p.state),updated=['updated','concurrent_CAS'].includes(p.state);
    for(const item of r.responses) {
      if(item.status===200){
        check(success,'UNEXPECTED_SUCCESS');check(item.cacheControl==='no-store','CACHE_PRIVACY');
        for(const [k,v]of Object.entries(expectedPreferenceFields(p.kind,updated)))check(eq(item.body?.data?.[k],v),`RESPONSE_FIELD:${k}`);
        check(item.body?.data?.userId===userId,'RESPONSE_CALLER');
        check(Number.isFinite(Date.parse(item.body?.data?.updatedAt)),'RESPONSE_UPDATED_AT');
      }else{const code=item.status===401?'AUTH_013':item.status===409?'PREFERENCE_004':'PREFERENCE_002';check(item.body?.error?.code===code,'DENIED_CODE');check(!Object.hasOwn(item.body??{},'data'),'DENIED_NO_DATA');}
    }
    const expectedDelta=success&&p.state==='defaults'?1:0;
    const effect=exactOwnerEffect({before:s.rowsBefore,after:s.rowsAfter,userId,expectedDelta});
    check(effect.valid,'EXCLUSIVE_OWNER_EFFECT');check(eq(effect.targetAfter,s.row),'ROW_ARRAY_ASSOCIATION');
    check(s.before[table].count===s.rowsBefore.length&&s.after[table].count===s.rowsAfter.length,'ROW_COUNT_ASSOCIATION');
    const changed=Object.keys(s.before).filter(t=>!eq(s.before[t],s.after[t]));
    const mutation=success&&['defaults','updated','concurrent_CAS'].includes(p.state);
    check(eq(changed,mutation?[table]:[]),'EXACT_TABLE_EFFECT');
    check(s.after.outbox_events.count-s.before.outbox_events.count===0,'ZERO_OUTBOX');
    if(!success)check(eq(s.rowsBefore,s.rowsAfter),'DENIAL_ZERO_ROW_EFFECT');
    if(success){
      check(s.row?.user_id===userId,'PERSISTED_OWNER');
      for(const [k,v]of Object.entries(sqlPreferenceFields(p.kind,updated)))check(eq(s.row?.[k],v),`SQL_FIELD:${k}`);
      if(updated)check(effect.targetBefore?.version===1&&effect.targetAfter?.version===2,'EXACT_CAS_INCREMENT');
      if(p.state==='defaults')check(effect.targetBefore===null&&effect.targetAfter!==null,'DEFAULT_CREATED_ONCE');
    }
  }catch(e){errors.push(`BAD_RAW_REFERENCE:${e.message}`);}
  return {verdict:errors.length?'PARTIAL':'PASS',errors,assertions};
}
export function loadPreferencesPack(root,relative) {
  const dir=path.resolve(root,relative);assert(dir.startsWith(path.join(root,'output-evidence/security/day137')+path.sep));
  const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
  const loadReference=ref=>{assert(ref&&typeof ref.path==='string');const absolute=path.resolve(root,ref.path);assert(absolute.startsWith(dir+path.sep),'OUTSIDE_RUN');const b=fs.readFileSync(absolute);assert.equal(b.length,ref.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),ref.sha256);return JSON.parse(b.toString('utf8'));};
  const preflight=read('preflight-references.json');return {results:read('cross-role-results.json'),plan:loadReference(preflight.plan),fixture:loadReference(preflight.fixture),summary:read('db4-summary.json'),db4:read('db4-jest.json'),cleanup:read('cleanup.json'),fixtureCleanup:read('fixture-cleanup.json'),loadReference};
}
export function validatePreferencesPack(s) {
  const errors=[];let assertions=0;const check=(v,n)=>{if(!v)errors.push(n);};
  const {results:r,plan,fixture,summary,db4,cleanup,fixtureCleanup}=s;
  check(r.schemaVersion===1&&r.runId===plan.runId&&r.runId===fixture.runId&&r.sourceFingerprint===plan.sourceFingerprint&&r.sourceFingerprint===fixture.sourceFingerprint,'PACK_IDENTITY');
  check(eq(plan.cases,JSON.parse(JSON.stringify(buildPreferencesPlan(fixture.values)))),'REBUILT_PLAN');
  check(r.cases.length===70&&new Set(r.cases.map(c=>c.id)).size===70,'CASE_DENOMINATOR');
  check(r.verdict==='PASS_PREFERENCES_SLICE'&&r.cloudCalls===0&&fixtureCleanup.cloudCalls===0,'RESULT_VERDICT_NO_CLOUD');
  check(r.requestCount===84,'EXACT_REQUEST_COUNT');
  check(summary.runId===r.runId&&summary.testExit===0&&summary.apiExit===0&&summary.verdict==='PASS','NATIVE_EXITS');
  check(db4.success&&db4.numPassedTests===10&&db4.numPassedTestSuites===4&&db4.numPendingTests===0&&db4.numFailedTests===0,'DB4_NO_SKIP');
  check(Object.keys(cleanup).length===6&&Object.values(cleanup).every(v=>v===true),'OWNED_CLEANUP');
  check(fixtureCleanup.runId===r.runId&&fixtureCleanup.sourceFingerprint===r.sourceFingerprint&&fixtureCleanup.remainingRows===0&&fixtureCleanup.redisRemaining===0&&fixtureCleanup.fixtureOnlyDisposable===true,'FIXTURE_READBACK');
  for(const p of plan.cases){const c=r.cases.find(c=>c.id===p.id);if(!c){errors.push(`MISSING:${p.id}`);continue;}
    check(c.verdict==='PASS'&&Date.parse(c.endedAt)>=Date.parse(c.startedAt)&&Array.isArray(c.command)&&!!c.reviewer,`CASE_OUTCOME:${p.id}`);
    const proof=validatePreferenceCase({planned:p,actual:c,fixture:fixture.values,loadReference:s.loadReference,runId:r.runId,sourceFingerprint:r.sourceFingerprint,producerHash:plan.producerHash});assertions+=proof.assertions;errors.push(...proof.errors.map(e=>`${p.id}:${e}`));
  }
  return {verdict:errors.length?'PARTIAL':'PASS_PREFERENCES_SLICE',errors,selected:70,baseline:20,assertions,fullDay137Acceptance:false};
}
