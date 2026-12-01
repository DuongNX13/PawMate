import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createCampaignDispatch} from './dispatch.mjs';
import {validateCombinedSummary,selectPrivateApiActions,validateAuthProviderState,validateAuthSessionTtl} from './close.mjs';
import {buildProviderPhotoPlan,ORIGIN,digest} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-plan.mjs';
import {location} from './contract.mjs';

const root=path.resolve(import.meta.dirname,'../../../..');
const old='output-evidence/security/day137/d137-full-closure-20261007/d137-review-photo-three-lane-local-2';
const read=n=>JSON.parse(fs.readFileSync(path.join(root,old,n),'utf8'));
const historical=read('combined-local-validation.json');
export function validSummary() {return {...structuredClone(historical),sdkActions:historical.syntheticSdkActions,terminalCheckedAt:historical.guard.lastAt+1};}
const bytes={original:Buffer.from('unit-original'),derivative:Buffer.from('unit-derivative'),photo:Buffer.from('unit-photo')};
const plan=buildProviderPhotoPlan('d137-review-photo-final-local-1',bytes);
const guard={syntheticOnly:true,runId:plan.runId};

// Retained raw local-5 is an offline fixture, never a new runtime/native observation.
export function authFixture(){
  const dir=path.join(root,'output-evidence/security/day137/d137-full-closure-20261007/d137-review-photo-final-local-5');
  const load=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'));
  const contract=load('contract.json'),p=load('plan.json'),provider=load('provider-cases.json'),api=load('api-results.json');
  const events=fs.readFileSync(path.join(dir,'provider.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
  const replays=p.auth.map(slot=>load('verification-replay-'+slot.role+'.json'));
  // Explicitly modeled UNIT-only monitor intervals; not backfilled observations.
  for(const r of replays){const a=api.setupActions.find(a=>a.claimId===r.replayActionId);r.redisEffect={kind:'OWNED_REDIS_MONITOR_CLOSED_INTERVAL',runId:r.runId,actionId:r.replayActionId,keys:[r.authBefore.indexKey,...r.authBefore.sessions.map(s=>s.key)].sort(),startMarker:'unit-only-start',stopMarker:'unit-only-stop',startServerTime:(Date.parse(a.startedAt)-1)/1000,stopServerTime:(Date.parse(a.endedAt)+1)/1000,closed:true,collectorErrors:0,observedCommands:2,events:[]};}
  // Modeled UNIT-only legacy response proofs, never historical native observations.
  for(const e of events.filter(e=>e.type==='RESULT'&&e.kind==='auth-verify'))e.responseProof={schemaVersion:1,httpStatus:e.status,errorCode:e.attempt===2?'otp_expired':null,bodySha256:digest('unit-only:'+e.actionId)};
  const dispatchReadbacks=events.filter(e=>e.type==='RESULT').map(e=>({ordinal:e.ordinal,path:e.path,method:e.method,status:e.status,responseByteSha256:e.responseProof?.bodySha256??digest('unit-other:'+e.actionId),startedAt:e.startedAt,endedAt:e.endedAt}));
  return {provider,replays,plan:p,api,events,dispatchReadbacks,contract};
}
test('explicit AUTH binding has exactly five roles and cannot claim native acceptance',()=>{
  const proof=validateAuthProviderState(authFixture());assert.equal(proof.bindings.length,5);assert.equal(proof.stateId,'AUTH:provider_verified');assert.equal(proof.syntheticOnly,true);assert.equal(proof.fullDay137Acceptance,false);assert.equal(proof.verdict,'PASS_LOCAL_AUTH_BINDING_NOT_NATIVE');
});
const authNegatives={
  missingReplay:f=>f.replays.pop(),duplicateRole:f=>f.replays[1]=f.replays[0],
  wrongRun:f=>f.replays[0].runId='other',wrongSource:f=>f.replays[0].sourceFingerprint='other',modePromotion:f=>f.replays[0].syntheticOnly=false,
  differentToken:f=>f.api.setupActions.find(a=>a.claimId===f.replays[0].replayActionId).verificationBinding.tokenSha256=digest('different-unit-token'),
  wrongProvider:f=>f.events.find(e=>e.type==='RESPONSE_BINDING'&&e.kind==='auth-bound').remoteId='other',
  unverifiedSql:f=>f.provider.cases.find(c=>c.id.startsWith('D137-C011-')).native.verifiedSql.email_verified=false,
  sqlEffect:f=>f.replays[0].sqlAfter.users.count++,sessionEffect:f=>f.replays[0].authAfter.sessions[0].fields.sid='other',
  unrelatedSession:f=>{f.replays[0].authBefore.sessions[0].fields.sid='other';f.replays[0].authAfter.sessions[0].fields.sid='other';},
  unrelatedSnapshot:f=>{f.replays[0].sqlBefore.users.count++;f.replays[0].sqlAfter.users.count++;},
  sessionRefresh:f=>{f.replays[0].authAfter.sessions[0].ttlMs=f.replays[0].authBefore.sessions[0].ttlMs+1;},
  missingSdkReplay:f=>f.events=f.events.filter(e=>!(e.type==='PREPARED'&&e.kind==='auth-verify'&&e.attempt===2&&e.slot===f.plan.auth[0].id)),
  unrelatedAction:f=>f.replays[0].replayActionId='provider-api-1'
};
for(const [name,change]of Object.entries(authNegatives))test('AUTH state rejects '+name,()=>{const f=authFixture();change(f);assert.throws(()=>validateAuthProviderState(f));});
const expiryNegatives={
  ttlTooLong:(s,i)=>{s.indexTtlMs=1e12-i;s.sessions[0].ttlMs=1e12-i;},
  ttlTooShort:(s,i)=>{s.indexTtlMs=1000-i;s.sessions[0].ttlMs=1000-i;},
  indexTooLong:(s,i)=>{s.indexTtlMs=1e12-i;},
  sessionTooLong:(s,i)=>{s.sessions[0].ttlMs=1e12-i;},
  serializedExpiryMismatch:s=>{s.sessions[0].fields.expiresAt=new Date(Date.parse(s.sessions[0].fields.expiresAt)+86400000).toISOString();},
  fractionalTtl:(s,i)=>{s.indexTtlMs=2e9+0.5-i;s.sessions[0].ttlMs=2e9+0.5-i;}
};
for(const [name,change]of Object.entries(expiryNegatives))test('AUTH expiry rejects '+name,()=>{
  const f=authFixture(),c=f.provider.cases.find(c=>c.id==='D137-C011-anonymous-baseline');
  [c.native.auth,f.replays[0].authBefore,f.replays[0].authAfter].forEach(change);
  assert.throws(()=>validateAuthProviderState(f));
});
test('AUTH PTTL accepts exact retained read-window endpoints and rejects adjacent values',()=>{
  const f=authFixture(),c=f.provider.cases.find(c=>c.id==='D137-C011-anonymous-baseline'),s=c.native.auth;
  const expiry=Date.parse(c.actions[0].body.refreshTokenExpiresAt),min=expiry-Date.parse(c.endedAt),max=expiry-Date.parse(c.startedAt);
  for(const ttl of [min,max]){s.indexTtlMs=ttl;s.sessions[0].ttlMs=ttl;validateAuthSessionTtl(s,c.actions[0],c.startedAt,c.endedAt);}
  for(const ttl of [min-1,max+1,Infinity,NaN]){s.indexTtlMs=ttl;s.sessions[0].ttlMs=ttl;assert.throws(()=>validateAuthSessionTtl(s,c.actions[0],c.startedAt,c.endedAt));}
});
test('AUTH PTTL rejects invalid or reversed capture windows',()=>{
  const f=authFixture(),c=f.provider.cases.find(c=>c.id==='D137-C011-anonymous-baseline');
  for(const [begin,end]of [['not-a-date',c.endedAt],[c.endedAt,c.startedAt]])assert.throws(()=>validateAuthSessionTtl(c.native.auth,c.actions[0],begin,end));
});
test('AUTH fresh verification rejects an unrelated indexed session',()=>{
  const f=authFixture(),c=f.provider.cases.find(c=>c.id==='D137-C011-anonymous-baseline');
  c.native.auth.sessions.push(structuredClone(c.native.auth.sessions[0]));
  assert.throws(()=>validateAuthProviderState(f));
});
test('historical replay without new request binding remains insufficient, not backfilled',()=>{
  const f=authFixture();delete f.replays[0].tokenSha256;assert.throws(()=>validateAuthProviderState(f));
});
test('positive raw historical summary validates direct corrected aggregate',()=>assert.equal(validateCombinedSummary(validSummary()),true));
test('catalog order is irrelevant, exact IDs are not',()=> {
  const v=validSummary();v.caseIds.reverse();assert.equal(validateCombinedSummary(v),true);
  v.caseIds[0]='PRIVATE_READ:unknown';assert.throws(()=>validateCombinedSummary(v));
});
const negatives={missing:v=>v.caseIds.pop(),duplicate:v=>v.caseIds[1]=v.caseIds[0],claim:v=>v.parentClaims--,settle:v=>v.parentSettles--,api:v=>v.runtimeActions--,sdk:v=>v.sdkActions--,clock:v=>v.clockStarts++,cleanup:v=>v.objectsRemaining++,auth:v=>v.authRemaining++,sourceMode:v=>v.cloudCalls=85,external:v=>v.externalAttempts++,failure:v=>v.guard.failed=true,lane:v=>v.guard.lanes.private.completed=false,wholeDay:v=>v.fullDay137Acceptance=true};
for(const [name,change]of Object.entries(negatives))test('reject '+name,()=>{const v=validSummary();change(v);assert.throws(()=>validateCombinedSummary(v));});
test('native summary must count real calls instead of reporting zero',()=> {
  const v=validSummary();v.syntheticOnly=false;assert.throws(()=>validateCombinedSummary(v));
  v.cloudCalls=85;assert.equal(validateCombinedSummary(v),true); // Unit fixture, NOT native proof.
});
test('private API selection excludes and separately identifies public SDK bypass',()=> {
  const actions=selectPrivateApiActions(read('result.json'));assert.equal(actions.length,21);
  assert(actions.every(a=>a.url.startsWith('/')));
  assert(actions.every((a,i)=>i===0||Date.parse(a.startedAt)>=Date.parse(actions[i-1].startedAt)));
});
test('private selector refuses another remote URL or clock',()=> {
  const result=read('result.json');result.cases.find(c=>c.id==='PRIVATE_MEDIA:direct_public_bypass').actions[0].url=ORIGIN+'/auth/v1/verify';
  assert.throws(()=>selectPrivateApiActions(result));
  const broken=read('result.json');broken.setupActions[0].startedAt='unknown';assert.throws(()=>selectPrivateApiActions(broken));
});
test('synthetic factory never invokes captured real fetch',async()=> {
  let calls=0;const x=createCampaignDispatch({mode:'synthetic',guard,plan,nativeFetch:()=>calls++});
  await x.api(ORIGIN+'/storage/v1/bucket/rescue-media-staging',{method:'GET',redirect:'error',signal:AbortSignal.timeout(1000)});
  assert.equal(calls,0);assert.equal(x.readback().api.sdkDispatches,1);
});
test('native factory requires mode-bound guard and explicit captured fetch',()=> {
  assert.throws(()=>createCampaignDispatch({mode:'native',guard,plan,nativeFetch:()=>{}}));
  assert.throws(()=>createCampaignDispatch({mode:'native',guard:{...guard,syntheticOnly:false},plan}));
  assert.throws(()=>createCampaignDispatch({mode:'automatic',guard,plan}));
});
test('native factory enforces origin, no redirect and abort deadline before dispatch',async()=> {
  let calls=0;const x=createCampaignDispatch({mode:'native',guard:{...guard,syntheticOnly:false},plan,nativeFetch:async()=>{calls++;return new Response('{}');}});
  const init={method:'GET',redirect:'error',signal:AbortSignal.timeout(1000)};
  await assert.rejects(x.api('https://example.invalid/storage/v1/bucket/x',init));
  await assert.rejects(x.api(ORIGIN+'/storage/v1/bucket/x',{...init,redirect:'follow'}));
  await assert.rejects(x.api(ORIGIN+'/storage/v1/bucket/x',{redirect:'error'}));
  assert.equal(calls,0);await x.api(ORIGIN+'/storage/v1/bucket/x',init);assert.equal(calls,1);
  assert.equal(x.readback(),null); // Stub dispatch fixture, NOT cloud proof.
});
test('run location rejects historical IDs, another directory and traversal',()=> {
  assert.equal(location(root,path.join(root,'output-evidence/security/day137/d137-full-closure-20261007/d137-review-photo-final-local-1')).endsWith('-local-1'),true);
  for(const p of ['d137-review-photo-three-lane-local-2','../d137-review-photo-final-local-1'])assert.throws(()=>location(root,path.join(root,'output-evidence/security/day137/d137-full-closure-20261007',p)));
});
