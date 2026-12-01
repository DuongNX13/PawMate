import assert from 'node:assert/strict';
export const PHOTO_ROLES=['anonymous','owner_adopter','outsider','shelter_A','shelter_B'];
export const PHOTO_SHA='502710ef2d0517db28cbe203db1d31d78e503fce0b02f1147ee7e658b11f4fe0';
export function validatePhotoCase(c,fixture,journal=[]){
  assert.equal(c.verdict,'PASS','CASE_NOT_PASS');assert.equal(c.actions.length,1,'ONE_NATIVE_ACTION');
  assert.equal(Object.keys(c.sqlBefore).length,28,'SQL_FULL_SCHEMA');assert.deepEqual(c.sqlAfter,c.sqlBefore,'SQL_EFFECT');
  const a=c.actions[0],n=c.native,role=a.role;
  assert(PHOTO_ROLES.includes(role));assert.equal(c.id,'D137-R27-photo-'+role);
  assert.equal(a.method,'POST');assert.equal(a.url,'/vets/'+fixture.vet+'/reviews/photos');
  const from=Date.parse(c.startedAt),to=Date.parse(c.endedAt);assert(Number.isFinite(from)&&to>=from);
  assert(Date.parse(a.startedAt)>=from&&Date.parse(a.endedAt)<=to);
  if(role==='anonymous'){
    assert.equal(a.status,401);assert.equal(a.body.success,false);assert.equal(a.body.error.code,'REVIEW_005');
    assert.equal(typeof a.body.error.message,'string');assert.equal(typeof a.body.requestId,'string');
    assert(!JSON.stringify(a.body).includes('supabase'));assert.equal(n.providerCallsDelta,0);return true;
  }
  assert.equal(a.status,201);assert.deepEqual(Object.keys(a.body),['data']);
  const d=a.body.data;assert.deepEqual(Object.keys(d).sort(),['contentType','path','sizeBytes','storage','url']);
  assert.deepEqual(n.returnedDto,d);assert.equal(d.storage,'supabase');assert.equal(d.contentType,'image/png');assert.equal(d.sizeBytes,114);
  assert.equal(n.callerUserId,fixture.users[role]);assert.equal(n.objectPath,d.path);
  const parts=d.path.split('/');assert.equal(parts.length,3);assert.equal(parts[0],fixture.vet);assert.equal(parts[1],fixture.users[role]);
  assert.match(parts[2],/^\d+-[a-f0-9-]{36}-d137-review-photo-[a-z0-9-]+\.png$/);assert(parts[2].endsWith(c.runId+'.png'));
  assert.equal(d.url,'https://qeoowayxfqyhfcgnrfnv.supabase.co/storage/v1/object/public/'+n.bucket+'/'+d.path);
  assert.equal(n.remoteByteSha256,PHOTO_SHA);assert.equal(n.remoteByteCount,114);assert.equal(n.providerCallsDelta,2);
  assert.equal(n.auth.indexKey,'auth:user-sessions:'+fixture.users[role]);assert(n.auth.indexTtlMs>0);assert(n.auth.sessions.length>0);
  for(const s of n.auth.sessions){assert.equal(s.fields.userId,fixture.users[role]);assert(!s.fields.revokedAt);assert(s.ttlMs>0);assert.equal(s.key,'auth:session:'+s.fields.id);}
  const events=journal.filter(e=>e.key===d.path&&!e.cleanup);assert.deepEqual(events.map(e=>e.kind),['upload','download']);
  for(const e of events){assert.equal(e.status,200);assert(e.headersRedacted);assert(Date.parse(e.startedAt)>=from&&Date.parse(e.endedAt)<=to);assert.equal(e.path,'/storage/v1/object/'+n.bucket+'/'+d.path);}
  assert.equal(events[0].method,'POST');assert.equal(events[0].upsert,false);assert.equal(events[0].uploadByteSha256,PHOTO_SHA);
  assert.equal(events[1].method,'GET');assert.equal(events[1].responseByteSha256,PHOTO_SHA);
  return true;
}

export function validatePhotoRun(packet,fixture,journal,sourceFingerprint,producerHash){
  assert.equal(packet.schemaVersion,1);assert.equal(packet.sourceFingerprint,sourceFingerprint);assert.equal(packet.producerHash,producerHash);
  assert.equal(packet.fullDay137Acceptance,false);assert.equal(fixture.runId,packet.runId);
  assert.deepEqual(packet.requiredStates,PHOTO_ROLES.map(r=>'D137-R27-photo-'+r));
  assert.deepEqual(packet.cases.map(c=>c.id),packet.requiredStates);
  assert.equal(packet.runtimeCalls,9);assert.equal(packet.cloudAttempts,10);
  for(const c of packet.cases){for(const k of ['runId','sourceFingerprint','producerHash'])assert.equal(c[k],packet[k]);validatePhotoCase(c,fixture.values,journal.cloudJournal);}
  assert.equal(journal.runId,packet.runId);assert.equal(journal.sourceFingerprint,sourceFingerprint);assert.equal(journal.producerHash,producerHash);
  const events=journal.cloudJournal;assert.equal(events.length,10);assert.deepEqual(events.map(e=>e.ordinal),Array.from({length:10},(_,i)=>i+1));
  assert.deepEqual(events.map(e=>e.kind),['upload','download','upload','download','upload','download','upload','download','delete','list']);
  assert(events.every(e=>e.status===200&&e.headersRedacted));assert(events.slice(0,8).every(e=>!e.cleanup));assert(events.slice(8).every(e=>e.cleanup));
  const own=packet.cases.slice(1).map(c=>c.native.objectPath),bucket=packet.cases[1].native.bucket;
  assert.equal(new Set(own).size,4);assert.deepEqual([...events[8].keys].sort(),[...own].sort());
  assert.equal(events[8].method,'DELETE');assert.equal(events[8].path,'/storage/v1/object/'+bucket);
  assert.equal(events[9].method,'POST');assert.equal(events[9].path,'/storage/v1/object/list/'+bucket);assert.equal(events[9].key,fixture.values.vet);
  assert.equal(events[9].responseByteSha256,'4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945');
  return{nativeCases:5,runtimeCalls:9,cloudCalls:10,cloudCleanupCalls:2,baselineBindingsAdded:5,fullDay137Acceptance:false};
}
export function validatePhotoCleanup(local,processes,provider,packet,readback){
  assert.equal(local.runId,packet.runId);assert.equal(local.verdict,'PASS');assert.equal(local.remainingRows,0);assert.equal(local.redisRemaining,0);
  assert.equal(Object.keys(local.sqlAfter).length,28);assert(Object.values(local.sqlAfter).every(t=>t.count===0));
  assert.equal(Object.keys(processes).length,6);assert(Object.values(processes).every(x=>x===true));
  assert.equal(provider.runId,packet.runId);assert.equal(provider.verdict,'PASS_EXACT_OWNED_OBJECT_DELETE_AND_PREFIX_READBACK');
  assert.equal(provider.remainingOwnedPrefixEntries,0);assert.equal(provider.cloudCalls,10);assert.equal(provider.metadataDiffVerified,false);assert.equal(provider.bucketPolicyMutations,0);
  assert.deepEqual([...provider.registeredOwnedKeys].sort(),packet.cases.slice(1).map(c=>c.native.objectPath).sort());
  assert.equal(readback.ports.length,0);assert.equal(readback.writers.length,0);assert.equal(readback.dataExists,false);assert.equal(readback.ownedLive.length,0);
}
