import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
export const STATE_IDS=['QUOTA:below_threshold','QUOTA:threshold_plus_one','QUOTA:account_isolation','QUOTA:spoofed_forwarded_ip','QUOTA:idempotent_no_double_charge','QUOTA:store_unavailable','ADOPTION_CHAT:membership_revoked','AUTH:refresh_reuse','NOTIFICATION_VET_WEB:readiness_unavailable'];
const same=(a,b)=>assert.deepEqual(a,b);
const error=(a,status,code)=>{assert.equal(a.status,status);assert.equal(a.body.success,false);assert.equal(a.body.error.code,code);assert.equal(typeof a.body.error.message,'string');assert.equal(typeof a.body.requestId,'string');};
export function validateCase(c){
  assert(STATE_IDS.includes(c.id),'UNKNOWN_STATE');assert.equal(c.verdict,'PASS','CASE_NOT_PASS');
  assert(c.actions.length>0,'NO_ACTION');assert(c.sqlBefore&&c.sqlAfter&&Object.keys(c.sqlBefore).length===28,'SQL_FULL_SCHEMA');
  const a=c.actions,n=c.native;
  if(c.id==='QUOTA:below_threshold'){
    assert.equal(a.length,60);a.forEach((r,i)=>{assert.equal(r.status,200);assert.equal(r.body.data.helpfulCount,i%2===0?1:0);assert.equal(r.body.data.hasVoted,i%2===0);assert.equal(r.method,'PUT');assert.match(r.url,/^\/reviews\/[a-f0-9-]{36}\/helpful$/);});
    assert.equal(n.before.value,0);assert.equal(n.account.value,60);assert(n.account.ttlSeconds>0);same(n.resources.map(r=>r.value),[20,20,20,0]);assert.equal(n.votes.length,0);
  }else if(c.id==='QUOTA:threshold_plus_one'||c.id==='QUOTA:spoofed_forwarded_ip'){
    assert.equal(a.length,1);error(a[0],429,'SEC_001');assert(Number(a[0].headers.retryAfter)>0);assert.equal(n.account.value,60);same(c.sqlBefore,c.sqlAfter);if(n.resource)assert.equal(n.resource.value,0);
  }else if(c.id==='QUOTA:account_isolation'){
    assert.equal(a[0].status,200);assert.equal(n.account.value,1);assert.equal(n.other.value,60);assert.notEqual(n.account.key,n.other.key);assert.equal(n.rows.length,1);assert.equal(a[0].body.data.hasVoted,true);
  }else if(c.id==='QUOTA:idempotent_no_double_charge'){
    assert.equal(a.length,2);assert(a.every(r=>r.status===201));same(a[0].body,a[1].body);assert.equal(n.account.value-n.before.value,1);assert.equal(n.rows.messages,1);assert.equal(n.rows.outbox,1);same(n.afterFirst,c.sqlAfter);
  }else if(c.id==='QUOTA:store_unavailable'){
    assert.equal(a.length,1);error(a[0],503,'SEC_002');assert(Number(a[0].headers.retryAfter)>0);assert.equal(n.independentRedisAlive,true);assert(n.auth.sessions.length>0&&n.auth.sessions.every(s=>!s.fields.revokedAt));same(c.sqlBefore,c.sqlAfter);
  }else if(c.id==='ADOPTION_CHAT:membership_revoked'){
    assert.equal(a.length,4);a.forEach(r=>error(r,404,'ADOPTION_007'));assert.equal(n.participantCount,0);assert.equal(n.providerReadAttempts,0);same(n.restored,c.sqlBefore);same(c.sqlBefore,c.sqlAfter);assert(n.auth.sessions.length>0&&n.auth.sessions.every(s=>!s.fields.revokedAt));
  }else if(c.id==='AUTH:refresh_reuse'){
    assert.equal(a.length,5);same(a.slice(0,2).map(r=>r.status).sort(),[200,401]);error(a.find(r=>r.status===401),401,'AUTH_007');error(a[2],401,'AUTH_007');error(a[3],401,'AUTH_009');error(a[4],401,'AUTH_013');
    const winner=a.find(r=>r.status===200);assert(winner.accessCryptoVerified&&winner.refreshCryptoVerified);assert(n.rotated.sessions.length>0&&n.rotated.sessions.every(s=>!s.fields.revokedAt));assert(n.revoked.sessions.length>0&&n.revoked.sessions.every(s=>s.fields.revokedAt&&s.ttlMs>0));assert.equal(n.activeSessionCount,0);same(c.sqlBefore,c.sqlAfter);
  }else{
    same(a.map(r=>r.status),[200,200,503,200,200,503,200]);assert.equal(n.defaultChecks,true);assert.equal(n.redisServerPing,'PONG');assert.equal(new URL(n.dbUnavailableTarget).port,'55448');assert.equal(n.healthyDbQuery,1);assert.equal(n.recovery,true);same(c.sqlBefore,c.sqlAfter);
  }
  return true;
}
export function validatePack(root,packet){
  assert.equal(packet.schemaVersion,1);assert.equal(packet.cloudAttempts,0);assert.equal(packet.fullDay137Acceptance,false);
  same(packet.requiredStates,STATE_IDS);assert.equal(packet.cases.length,9);same(packet.cases.map(c=>c.id),STATE_IDS);
  for(const c of packet.cases){
    for(const k of ['runId','sourceFingerprint','producerHash'])assert.equal(c[k],packet[k],'IDENTITY_DRIFT');
    const r=c.checkpointRef;assert(r&&!path.isAbsolute(r.path)&&!r.path.split(/[\\/]/).includes('..'),'UNSAFE_REF');const b=fs.readFileSync(path.join(root,r.path));assert.equal(b.length,r.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),r.sha256,'HASH_DRIFT');
    const copy={...c};delete copy.checkpointRef;same(JSON.parse(b),copy);validateCase(c);
  }
  return{verdict:'PASS_9_NATIVE_STATE_JOURNEYS_NOT_FULL_DAY',nativeCases:9,cloudCalls:0,baselineBindingsAdded:0,fullDay137Acceptance:false};
}
