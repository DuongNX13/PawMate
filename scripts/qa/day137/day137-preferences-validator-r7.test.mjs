// Synthetic validator fixtures only; never device/API acceptance evidence.
import test from 'node:test';import assert from 'node:assert/strict';
import {buildPreferencesPlan,expectedPreferenceFields,sqlPreferenceFields,tableOf} from './day137-preferences-plan-r7.mjs';
import {validatePreferenceCase,validatePreferencesPack} from './validate-day137-preferences-r7.mjs';
const f={users:Object.fromEntries(['owner_adopter','outsider','shelter_A','shelter_B'].map((r,i)=>[r,`00000000-0000-4000-8000-00000000000${i+1}`]))};
const plan=JSON.parse(JSON.stringify(buildPreferencesPlan(f))),runId='synthetic-r7',sourceFingerprint='s'.repeat(64),producerHash='p'.repeat(64),time='2026-10-02T12:00:00Z';
function caseFixture(p){
  const userId=f.users[p.role==='anonymous'?'owner_adopter':p.role],table=tableOf(p.kind);
  const success=p.role!=='anonymous'&&['defaults','existing','updated','concurrent_CAS'].includes(p.state),updated=['updated','concurrent_CAS'].includes(p.state);
  const identity={runId,caseId:p.id,sourceFingerprint,producerHash,method:p.method,url:p.url,role:p.role,state:p.state,kind:p.kind};
  const rowsBefore=Object.values(f.users).filter(id=>!(p.state==='defaults'&&id===userId)).map(id=>({user_id:id,...sqlPreferenceFields(p.kind)}));
  const rowsAfter=structuredClone(rowsBefore);
  if(success){let row=rowsAfter.find(r=>r.user_id===userId);if(!row){row={user_id:userId};rowsAfter.push(row);}Object.assign(row,sqlPreferenceFields(p.kind,updated));}
  const rowQuery=`SELECT coalesce((SELECT to_jsonb(t) FROM ${table} t WHERE user_id='${userId}'::uuid),'null'::jsonb);`,rowsQuery=`SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY user_id),'[]'::jsonb) FROM ${table} t;`;
  const before={[table]:{count:rowsBefore.length,contentHash:'before'},outbox_events:{count:0,contentHash:'none'}},after=structuredClone(before);
  if(success&&p.state!=='existing')after[table]={count:rowsAfter.length,contentHash:'after'};
  const r={...identity,responses:p.expectedStatuses.map(status=>({status,cacheControl:status===200?'no-store':undefined,body:status===200?{data:{userId,updatedAt:time,...expectedPreferenceFields(p.kind,updated)}}:{error:{code:status===401?'AUTH_013':status===409?'PREFERENCE_004':'PREFERENCE_002'}}}))};
  const s={...identity,table,userId,rowQuery,rowsQuery,command:['psql','-c',rowQuery],rowsCommand:['psql','-c',rowsQuery],startedDb:time,endedDb:time,before,after,rowsBefore,rowsAfter,row:rowsAfter.find(r=>r.user_id===userId)??null};
  const c={id:p.id,runId,sourceFingerprint,method:p.method,url:p.url,role:p.role,state:p.state,kind:p.kind,responseRef:{path:p.id+'-response'},sqlRef:{path:p.id+'-sql'},verdict:'PASS',startedAt:time,endedAt:time,command:['synthetic'],reviewer:'synthetic-local-fixture'};
  return {r,s,c,parameters:{planned:p,actual:c,fixture:f,runId,sourceFingerprint,producerHash,loadReference:ref=>ref.path.endsWith('-response')?r:s}};
}
test('70 well-formed synthetic positives accepted, not runtime claims',()=>{for(const p of plan){const x=caseFixture(p),proof=validatePreferenceCase(x.parameters);assert.equal(proof.verdict,'PASS',p.id+JSON.stringify(proof.errors));}});
test('negative oracle controls reject wrong query, SQL version, owner, collateral row, stale source and no outcome',()=>{
  const p=plan.find(p=>p.kind==='privacy'&&p.state==='updated'&&p.role==='owner_adopter');
  for(const mutate of [x=>x.s.rowQuery=x.s.rowQuery.replace('000000000001','000000000009'),x=>x.s.row.version=3,x=>x.r.responses[0].body.data.userId=f.users.outsider,x=>x.s.rowsAfter[1].version=2,x=>x.s.sourceFingerprint='wrong',x=>x.r.responses[0].body={data:{}}]){
    const x=caseFixture(p);mutate(x);assert.equal(validatePreferenceCase(x.parameters).verdict,'PARTIAL');
  }
});
test('race requires one successful CAS and one conflict, not two success statuses',()=>{const p=plan.find(p=>p.race&&p.role==='owner_adopter'),x=caseFixture(p);x.r.responses[1]=structuredClone(x.r.responses[0]);assert.equal(validatePreferenceCase(x.parameters).verdict,'PARTIAL');});
test('positive synthetic pack then missing case/nonzero cleanup/native/source failures rejected',()=>{
  const make=()=>{const all=plan.map(caseFixture),docs=new Map(all.flatMap(x=>[[x.c.responseRef.path,x.r],[x.c.sqlRef.path,x.s]]));return {results:{schemaVersion:1,runId,sourceFingerprint,cases:all.map(x=>x.c),requestCount:84,cloudCalls:0,verdict:'PASS_PREFERENCES_SLICE'},plan:{runId,sourceFingerprint,producerHash,cases:plan},fixture:{runId,sourceFingerprint,values:f},summary:{runId,testExit:0,apiExit:0,verdict:'PASS'},db4:{success:true,numPassedTests:10,numPassedTestSuites:4,numPendingTests:0,numFailedTests:0},cleanup:Object.fromEntries(Array.from({length:6},(_,i)=>['flag'+i,true])),fixtureCleanup:{runId,sourceFingerprint,remainingRows:0,redisRemaining:0,cloudCalls:0,fixtureOnlyDisposable:true},loadReference:ref=>docs.get(ref.path)};};
  assert.equal(validatePreferencesPack(make()).verdict,'PASS_PREFERENCES_SLICE');
  for(const mutate of [s=>s.results.cases.pop(),s=>s.summary.apiExit=1,s=>s.cleanup.flag0=false,s=>s.results.sourceFingerprint='wrong',s=>s.results.requestCount=80]){const s=make();mutate(s);assert.equal(validatePreferencesPack(s).verdict,'PARTIAL');}
});
