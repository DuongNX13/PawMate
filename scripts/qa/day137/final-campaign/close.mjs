// Direct final closer: replay raw oracles and claim links. Never signs whole-Day acceptance.
import fs from 'node:fs';
import {validateRedisReplayEffect} from './redis-replay-proof.mjs';
import {validateVerificationEvidence} from './provider-response.mjs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assertCampaignDeadline} from './recovery.mjs';
import {openCombinedGuard} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/combined-guard.mjs';
import {reference,verifyRefs} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/combined-local-contract.mjs';
import {CASE_IDS} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/private-producer.mjs';
import {CONTEXTS,digest} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-plan.mjs';
import {REQUIRED,validateFinalProviderCase,validateFinalProviderPacket} from '../day137-final-provider-oracle-r24c.mjs';
import {validatePhotoRun} from '../day137-review-photo-oracle-r27.mjs';
import {validatePrivateState,validatePrivateReadBaseline} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/private-state-oracle.mjs';

export const EXPECTED_CASE_IDS=[...REQUIRED,...CONTEXTS.map(r=>'D137-R27-photo-'+r),...CASE_IDS];
export const EXPECTED_COUNTERS={provider:{runtime:24,cloud:45,ordinary:32,cleanup:13},photo:{runtime:9,cloud:10,ordinary:8,cleanup:2},private:{runtime:21,cloud:30,ordinary:25,cleanup:5}};
/** Summary controls complement raw independent oracles; they are not product proof. */
export function validateCombinedSummary(v){
  assertCampaignDeadline(v.guard,v.terminalCheckedAt);
  assert.equal(typeof v.syntheticOnly,'boolean');assert.equal(v.fullDay137Acceptance,false);assert.equal(v.cloudCalls,v.syntheticOnly?0:85);assert.equal(v.externalAttempts,0);
  assert.equal(v.clockStarts,1,'CLOCK_RESET_FORBIDDEN');assert.equal(v.sameChildClock,true);assert.equal(v.preparedBeforeServices,true);
  assert.deepEqual([...v.caseIds].sort(),[...EXPECTED_CASE_IDS].sort(),'EXACT_COMBINED_CASES');
  assert.equal(new Set(v.caseIds).size,33,'UNIQUE_COMBINED_CASES');
  assert.equal(v.parentClaims,139);assert.equal(v.parentSettles,139);assert.equal(v.runtimeActions,54);assert.equal(v.sdkActions,85);
  assert.equal(v.guard.failed,false);assert.deepEqual(v.guard.pending,[]);assert.equal(v.guard.next,3);assert.equal(v.guard.active,null);
  for(const [lane,expected]of Object.entries(EXPECTED_COUNTERS)){
    assert.equal(v.guard.lanes[lane].completed,true,'INCOMPLETE_'+lane);
    for(const [key,count]of Object.entries(expected))assert.equal(v.guard.lanes[lane][key],count,'COUNTER_'+lane+'_'+key);
  }
  for(const [k,n]of Object.entries({runtime:54,cloud:85,ordinary:65,cleanup:20}))assert.equal(v.guard[k],n);
  assert.equal(v.remainingRows,0);assert.equal(v.redisRemaining,0);assert.equal(v.authRemaining,0);assert.equal(v.objectsRemaining,0);
  return true;
}
export function selectPrivateApiActions(result) {
  const all=[...result.setupActions,...result.cases.flatMap(c=>c.actions)];
  const sdk=all.filter(a=>!a.url.startsWith('/'));
  assert.equal(sdk.length,1,'EXACT_PUBLIC_BYPASS_ACTION');
  assert.equal(sdk[0].id,'PRIVATE_MEDIA:direct_public_bypass#1');
  assert.equal(sdk[0].method,'GET');
  assert(sdk[0].url.startsWith('https://qeoowayxfqyhfcgnrfnv.supabase.co/storage/v1/object/public/adoption-chat-media-private/'));
  assert(!new URL(sdk[0].url).search,'PUBLIC_BYPASS_NO_TOKEN');
  const actions=all.filter(a=>a.url.startsWith('/'));
  assert(actions.every(a=>Number.isFinite(Date.parse(a.startedAt))),'ACTION_CLOCK');
  return actions.sort((a,b)=>Date.parse(a.startedAt)-Date.parse(b.startedAt));
}
function linkAction(claims,settles,a,lane,kind,id){
  const c=claims.find(c=>c.actionId===id),s=settles.find(s=>s.actionId===id);assert(c&&s,'ACTION_LINK');
  assert.equal(c.lane,lane);assert.equal(c.kind,kind);assert.equal(s.status,a.status);assert.notEqual(s.status,0);
  assert.equal(a.startedAt,new Date(c.at).toISOString());assert(s.seq>c.seq&&Date.parse(a.endedAt)>=c.at&&Date.parse(a.endedAt)<=s.at,'ACTION_TIME_LINK');
}
function checkLinks(read,events){
  const claims=events.filter(e=>e.type==='CLAIM'),settles=events.filter(e=>e.type==='SETTLE');
  assert.equal(new Set(claims.map(e=>e.actionId)).size,139);assert.equal(claims.length,139);assert.equal(settles.length,139);
  const api=read('api-results.json'),priv=read('result.json');
  const actions=[...api.setupActions,...api.cases.flatMap(c=>c.actions)];assert.equal(actions.length,33);
  for(const a of actions)linkAction(claims,settles,a,a.lane,'runtime',a.claimId);
  const privateActions=selectPrivateApiActions(priv);assert.equal(privateActions.length,21);
  for(const [i,a]of privateActions.entries())linkAction(claims,settles,a,'private','runtime','private-api-'+(i+1));
  for(const lane of ['provider','photo']){
    const lines=read(lane+'.jsonl',true),prepared=lines.filter(r=>r.type==='PREPARED'),results=lines.filter(r=>r.type==='RESULT');
    assert.equal(prepared.length,EXPECTED_COUNTERS[lane].cloud);assert.equal(results.length,prepared.length);
    for(const p of prepared){const r=results.find(r=>r.actionId===p.actionId);assert(r);linkAction(claims,settles,{...p,...r},lane,'cloud',p.actionId);}
  }
  const privateSdk=read('sdk-journal.json');assert.equal(privateSdk.length,30);
  for(const a of privateSdk)linkAction(claims,settles,a,'private','cloud',a.actionId);
  return {parentClaims:claims.length,parentSettles:settles.length,runtimeActions:actions.length+privateActions.length,sdkActions:85};
}
function exactOne(rows,predicate,label){const matches=rows.filter(predicate);assert.equal(matches.length,1,label);return matches[0];}
function sameIdentity(value,expected){for(const [key,want]of Object.entries(expected))assert.equal(value[key],want,'AUTH_IDENTITY_'+key);}
function replaySessionUnchanged(before,after){
  assert.equal(after.indexKey,before.indexKey);assert(before.indexTtlMs>0&&after.indexTtlMs>0&&after.indexTtlMs<=before.indexTtlMs,'REPLAY_SESSION_INDEX_TTL');
  assert.deepEqual(after.sessions.map(s=>({key:s.key,fields:s.fields})),before.sessions.map(s=>({key:s.key,fields:s.fields})),'REPLAY_SESSION_EFFECT');
  for(const [i,s]of after.sessions.entries())assert(s.ttlMs>0&&s.ttlMs<=before.sessions[i].ttlMs,'REPLAY_SESSION_TTL');
}
/** Fresh C011 fixtures have one session; PTTL is bounded by the retained read interval. */
export function validateAuthSessionTtl(auth,action,startedAt,endedAt){
  const begin=Date.parse(startedAt),end=Date.parse(endedAt),expires=Date.parse(action.body.refreshTokenExpiresAt);
  assert([begin,end,expires].every(Number.isFinite)&&begin<=end&&expires>end,'AUTH_TTL_READ_WINDOW');
  assert.equal(auth.sessions.length,1,'AUTH_FRESH_SESSION_COUNT');
  const session=auth.sessions[0];
  assert.equal(session.fields.id,action.refreshClaims.sid,'AUTH_TTL_SESSION_ID');
  assert.equal(Date.parse(session.fields.expiresAt),expires,'AUTH_SESSION_EXPIRY_BINDING');
  for(const ttl of [auth.indexTtlMs,session.ttlMs]){
    assert(Number.isSafeInteger(ttl)&&ttl>0,'AUTH_TTL_INTEGER');
    assert(ttl>=expires-end&&ttl<=expires-begin,'AUTH_SESSION_TTL_WINDOW');
  }
}
function validateAuthTtlTimeline(c,replay,api){
  const action=c.actions[0],repeat=exactOne(api.setupActions,a=>a.claimId===replay.replayActionId,'AUTH_TTL_REPLAY_ACTION');
  validateAuthSessionTtl(c.native.auth,action,c.startedAt,c.endedAt);
  validateAuthSessionTtl(replay.authBefore,action,c.endedAt,repeat.startedAt);
  validateAuthSessionTtl(replay.authAfter,action,repeat.endedAt,replay.at);
}
function verificationSdkLink(events,readbacks,slot,action,attempt,mode){
  const request=exactOne(events,e=>e.type==='PREPARED'&&e.kind==='auth-verify'&&e.slot===slot.id&&e.attempt===attempt,'AUTH_SDK_VERIFY_EXACT');
  const result=exactOne(events,e=>e.type==='RESULT'&&e.actionId===request.actionId,'AUTH_SDK_VERIFY_RESULT');
  sameIdentity(request,{runId:slot.runId,lane:'provider',syntheticOnly:mode,phase:'ordinary',method:'POST',path:'/auth/v1/verify'});
  sameIdentity(result,Object.fromEntries(['runId','lane','syntheticOnly','phase','method','path','kind','slot','attempt','actionId','ordinal','startedAt'].map(k=>[k,request[k]])));
  const observed=exactOne(readbacks,r=>r.ordinal===result.ordinal,'AUTH_PROVIDER_EXACT_READBACK');
  validateVerificationEvidence(result,observed,attempt);
  assert(Date.parse(request.startedAt)>=Date.parse(action.startedAt)&&Date.parse(result.endedAt)<=Date.parse(action.endedAt),'AUTH_SDK_API_TIME_LINK');
  return request.actionId;
}
function authBinding(c,replay,slot,api,events,readbacks,contract){
  const primary=exactOne(c.actions,a=>a.claimId===replay.primaryActionId,'AUTH_PRIMARY_ACTION'),repeat=exactOne(api.setupActions,a=>a.claimId===replay.replayActionId,'AUTH_REPLAY_ACTION');
  for(const a of [primary,repeat])sameIdentity(a,{runId:contract.runId,lane:'provider',role:slot.role,method:'POST',url:'/auth/verify-email'});
  assert.equal(primary.status,200);assert.equal(repeat.status,400);assert.equal(repeat.body.success,false);assert.equal(repeat.body.error.code,replay.code);assert(['AUTH_015','AUTH_017'].includes(replay.code));
  const binding=primary.verificationBinding;assert.match(binding.tokenSha256,/^[a-f0-9]{64}$/);
  sameIdentity(binding,{providerSlot:slot.id,providerUserId:c.native.provider.userId});assert.deepEqual(repeat.verificationBinding,binding,'AUTH_REPLAY_TOKEN_IDENTITY');
  sameIdentity(replay,{providerSlot:slot.id,providerUserId:binding.providerUserId,tokenSha256:binding.tokenSha256,userId:slot.targetUserId,status:400});
  assert(Date.parse(repeat.startedAt)>=Date.parse(c.endedAt)&&Date.parse(replay.at)>=Date.parse(repeat.endedAt),'AUTH_REPLAY_ORDER');
  const issued=exactOne(events,e=>e.type==='RESPONSE_BINDING'&&e.kind==='auth-bound'&&e.slot===slot.id,'AUTH_PROVIDER_BINDING');
  sameIdentity(issued,{runId:contract.runId,lane:'provider',syntheticOnly:contract.syntheticOnly,remoteId:binding.providerUserId,emailSha256:digest(slot.email)});
  assert(Date.parse(issued.at)<=Date.parse(primary.startedAt),'AUTH_ISSUED_BEFORE_USE');
  const sdkActions=[verificationSdkLink(events,readbacks,slot,primary,1,contract.syntheticOnly),verificationSdkLink(events,readbacks,slot,repeat,2,contract.syntheticOnly)];
  return {role:slot.role,caseId:c.id,primaryActionId:primary.claimId,replayActionId:repeat.claimId,providerSlot:slot.id,providerUserId:binding.providerUserId,tokenSha256:binding.tokenSha256,sdkActions};
}
/** Explicit state binding; synthetic proof remains local and cannot close the Day. */
function validateAuthRoles({provider,replays,plan,api,events,dispatchReadbacks,contract},roles){
  assert(Array.isArray(dispatchReadbacks),'AUTH_PROVIDER_DISPATCH_READBACKS');
  assert.deepEqual([...plan.auth.map(s=>s.role)].sort(),[...CONTEXTS].sort(),'AUTH_EXACT_ROLES');assert.equal(replays.length,roles.length,'AUTH_REPLAY_COUNT');
  sameIdentity(provider,{runId:contract.runId,sourceFingerprint:contract.sourceFingerprint,fullDay137Acceptance:false});
  assert.equal(provider.cases.filter(c=>c.id.startsWith('D137-C011-')).length,roles.length,'AUTH_EXACT_C011_CASES');
  sameIdentity(api,{runId:contract.runId,sourceFingerprint:contract.sourceFingerprint,harnessFingerprint:contract.harnessFingerprint,syntheticOnly:contract.syntheticOnly,producerHash:provider.producerHash});
  const bindings=plan.auth.filter(slot=>roles.includes(slot.role)).map(slot=>{
    sameIdentity(slot,{runId:contract.runId});const c=exactOne(provider.cases,p=>p.id==='D137-C011-'+slot.role+'-baseline','AUTH_C011_EXACT');
    sameIdentity(c,{runId:contract.runId,sourceFingerprint:contract.sourceFingerprint,producerHash:provider.producerHash});validateFinalProviderCase(c);
    const replay=exactOne(replays,r=>r.role===slot.role,'AUTH_REPLAY_EXACT');sameIdentity(replay,{schemaVersion:1,runId:contract.runId,sourceFingerprint:contract.sourceFingerprint,harnessFingerprint:contract.harnessFingerprint,producerHash:provider.producerHash,syntheticOnly:contract.syntheticOnly});
    sameIdentity(c.native,{userId:slot.targetUserId,verifiedEmail:slot.email});sameIdentity(c.native.verifiedSqlBefore,{id:slot.targetUserId,email:slot.email,email_verified:false});sameIdentity(c.native.verifiedSql,{id:slot.targetUserId,email:slot.email,email_verified:true});
    assert.deepEqual(replay.sqlBefore,c.sqlAfter,'AUTH_REPLAY_BASELINE');assert.deepEqual(replay.sqlAfter,replay.sqlBefore,'AUTH_REPLAY_SQL_EFFECT');
    replaySessionUnchanged(c.native.auth,replay.authBefore);replaySessionUnchanged(replay.authBefore,replay.authAfter);
    validateAuthTtlTimeline(c,replay,api);
     const repeat=exactOne(api.setupActions,a=>a.claimId===replay.replayActionId,'AUTH_MONITOR_ACTION');
     validateRedisReplayEffect(replay.redisEffect,{runId:contract.runId,actionId:replay.replayActionId,keys:[replay.authBefore.indexKey,...replay.authBefore.sessions.map(s=>s.key)],startedAt:repeat.startedAt,endedAt:repeat.endedAt});
    return authBinding(c,replay,slot,api,events,dispatchReadbacks,contract);
  });
  assert.equal(new Set(bindings.map(b=>b.providerUserId)).size,roles.length,'AUTH_UNIQUE_PROVIDER_USERS');
  assert.equal(new Set(bindings.map(b=>b.tokenSha256)).size,roles.length,'AUTH_UNIQUE_TOKENS');
  return {stateId:'AUTH:provider_verified',runId:contract.runId,sourceFingerprint:contract.sourceFingerprint,harnessFingerprint:contract.harnessFingerprint,syntheticOnly:contract.syntheticOnly,verdict:contract.syntheticOnly?'PASS_LOCAL_AUTH_BINDING_NOT_NATIVE':'PASS_NATIVE_AUTH_STATE_SCOPED_NOT_WHOLE_DAY',bindings,fullDay137Acceptance:false};
}
export function validateAuthProviderState(input){return validateAuthRoles(input,CONTEXTS);}
// A slice validates the same invariants but cannot issue the five-role state verdict.
export function validateAuthProviderSlice(input,role){
  assert(CONTEXTS.includes(role),'AUTH_SLICE_ROLE');
  const proof=validateAuthRoles(input,[role]);
  return {...proof,stateId:undefined,role,verdict:'PASS_AUTH_SLICE_NOT_STATE_ACCEPTANCE'};
}
function independentCases(root,out,read,c){
  const provider=read('provider-cases.json'),photo=read('photo-cases.json'),privateResult=read('result.json'),plan=read('plan.json');
  for(const p of [provider,photo,privateResult]){assert.equal(p.runId,c.runId);assert.equal(p.sourceFingerprint,c.sourceFingerprint);assert.equal(p.fullDay137Acceptance,false);}
  const providerHash=reference(root,'scripts/qa/day137/final-campaign/provider-photo-recipe.mjs').sha256;
  assert.equal(provider.producerHash,providerHash);assert.equal(photo.producerHash,providerHash);
  validateFinalProviderPacket(provider,{runId:c.runId,sourceFingerprint:c.sourceFingerprint,producerHash:providerHash});
  validatePhotoRun(photo,{runId:c.runId,values:{vet:plan.photoSlots[0].vetId,users:Object.fromEntries(plan.photoSlots.map(s=>[s.role,s.userId]))}},read('photo-mapped-journal.json'),c.sourceFingerprint,providerHash);
  const privateHash=reference(root,'scripts/qa/day137/final-campaign/entry.ts').sha256;assert.equal(privateResult.producerHash,privateHash);assert.equal(privateResult.harnessFingerprint,c.harnessFingerprint);assert.equal(privateResult.failure,null);
  const fixture=read('fixture.json'),schema=fs.readFileSync(path.join(root,'backend/prisma/schema.prisma'),'utf8');
  for(const p of privateResult.cases){
    assert.equal(p.verdict,c.syntheticOnly?'PASS_LOCAL_SYNTHETIC_STORAGE_NOT_ACCEPTANCE':'PASS_NATIVE_RAW_PREDICATES_PENDING_BINDING');
    const args={c:p,f:fixture,sourceFingerprint:c.sourceFingerprint,producerHash:privateHash,schema};
    if(p.id.startsWith('PRIVATE_READ:'))validatePrivateReadBaseline(args);else validatePrivateState(args);
    assert.deepEqual(p,read(p.id.replace(':','-')+'.json'),'PRIVATE_RAW_CHECKPOINT');
  }
  for(const p of [...provider.cases,...photo.cases]){
    verifyRefs(root,[p.checkpointRef]);const value={...p};delete value.checkpointRef;assert.deepEqual(value,JSON.parse(fs.readFileSync(path.join(root,p.checkpointRef.path),'utf8')),'API_RAW_CHECKPOINT');
  }
  assert(path.isAbsolute(out));return [...provider.cases,...photo.cases,...privateResult.cases].map(x=>x.id);
}
function cleanupAndClock(read,events){
  const provider=read('provider-cleanup.json'),photo=read('photo-cleanup.json'),fixture=read('fixture-cleanup.json'),mode=read('contract.json').syntheticOnly;
  for(const n of ['provider-data-cleanup.json','photo-data-cleanup.json','fixture-cleanup.json']){
    const x=read(n);assert.equal(Object.keys(x.sqlAfter).length,28);assert(Object.values(x.sqlAfter).every(t=>t.count===0));assert.equal(x.redisRemaining,0);
  }
  const storage=read('storage-cleanup.json');assert.equal(storage.remainingOwnedObjects,0);
  assert.equal(read('provider-cleanup.json').verdict,'PASS_EXACT_OWNED_CLEANUP');assert.deepEqual(read('photo-cleanup.json').errors,[]);
  const terminals=['provider-photo','private'].map(n=>read(n+'-terminal.json'));
  for(const t of terminals){assert.equal(t.failed,false);assert.equal(t.externalAttempts,0);assert.equal(t.syntheticOnly,mode);}
  const start=events[0];assert(terminals.every(t=>JSON.stringify(t.parentStart)===JSON.stringify(start)),'CHILD_CLOCK_DRIFT');
  const init=read('initdb.command.json'),prepare=read('contract-before-services.command.json');assert.equal(init.exitCode,0);assert.equal(prepare.exitCode,0);assert(Date.parse(prepare.endedAt)<=Date.parse(init.startedAt));
  const clock=read('clock-start.json');assert.equal(clock.startedAt,new Date(start.at).toISOString());assert(Date.parse(clock.startedAt)<Date.parse(init.startedAt));
  assert.equal(provider.auth.length,5);assert.equal(provider.objects.length,2);assert(provider.auth.every(a=>a.remaining===0));assert(provider.objects.every(o=>o.remaining===0));assert.equal(photo.remainingOwnedPrefixEntries,0);
  return {remainingRows:fixture.remainingRows,redisRemaining:fixture.redisRemaining,authRemaining:0,objectsRemaining:0,externalAttempts:terminals.reduce((n,t)=>n+t.externalAttempts,0),cloudCalls:mode?0:85,sameChildClock:true,preparedBeforeServices:true};
}
export function closeCampaign(root,out){
  const relative=path.relative(root,out).replaceAll('\\','/');
  const contract=JSON.parse(fs.readFileSync(path.join(out,'contract.json'),'utf8')),options={root,contractPath:relative+'/contract.json',syntheticOnly:contract.syntheticOnly},guard=openCombinedGuard(options);
  const read=(n,lines=false)=>{const s=fs.readFileSync(path.join(out,n),'utf8');return lines?s.trim().split('\n').map(JSON.parse):JSON.parse(s);};
  const events=read('parent.jsonl',true);assert.equal(events[0].type,'START');assert(events.every((e,i)=>e.seq===i));assert.equal(guard.snapshot().closed,false);
  const authState=validateAuthProviderState({provider:read('provider-cases.json'),replays:CONTEXTS.map(r=>read('verification-replay-'+r+'.json')),plan:read('plan.json'),api:read('api-results.json'),events:read('provider.jsonl',true),dispatchReadbacks:read('provider-dispatch-readbacks.json'),contract});
  const summary={runId:contract.runId,sourceFingerprint:contract.sourceFingerprint,harnessFingerprint:contract.harnessFingerprint,caseIds:independentCases(root,out,read,contract),authState,...checkLinks(read,events),...cleanupAndClock(read,events),clockStarts:events.filter(e=>e.type==='START').length,guard:guard.snapshot(),terminalCheckedAt:Date.now(),syntheticOnly:contract.syntheticOnly,fullDay137Acceptance:false};
  validateCombinedSummary(summary);const closed=guard.close();assert.equal(closed.verdict,'LOCAL_COUNTERS_CLOSED_NOT_ACCEPTANCE');assert.equal(guard.snapshot().closed,true);
  assertCampaignDeadline(guard.snapshot(),Date.now());
  const proof={...summary,verdict:contract.syntheticOnly?'PASS_THREE_LANE_LOCAL_NOT_NATIVE':'PASS_NATIVE_THREE_LANE_SCOPED_NOT_WHOLE_DAY',close:closed,finalGuard:guard.snapshot(),unusedPrivateCleanupReserve:6};
  fs.writeFileSync(path.join(out,'auth-state-binding.json'),JSON.stringify(authState,null,2)+'\n',{flag:'wx'});
  fs.writeFileSync(path.join(out,'campaign-validation.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});return proof;
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(import.meta.filename)){
  const root=path.resolve(import.meta.dirname,'../../../..');const r=closeCampaign(root,path.resolve(process.argv[2]));console.log(JSON.stringify({verdict:r.verdict,cases:r.caseIds.length,api:r.runtimeActions,sdk:r.sdkActions,cloud:r.cloudCalls}));
}
