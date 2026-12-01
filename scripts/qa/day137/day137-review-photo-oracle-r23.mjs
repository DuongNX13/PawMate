import assert from 'node:assert/strict';
export const PHOTO_ROLES=['anonymous','owner_adopter','outsider','shelter_A','shelter_B'];
export const PHOTO_SHA='502710ef2d0517db28cbe203db1d31d78e503fce0b02f1147ee7e658b11f4fe0';
export function validatePhotoCase(c,fixture,journal=[]){
  assert.equal(c.verdict,'PASS','CASE_NOT_PASS');assert.equal(c.actions.length,1,'ONE_NATIVE_ACTION');
  assert.equal(Object.keys(c.sqlBefore).length,28,'SQL_FULL_SCHEMA');assert.deepEqual(c.sqlAfter,c.sqlBefore,'SQL_EFFECT');
  const a=c.actions[0],n=c.native,role=a.role;
  assert(PHOTO_ROLES.includes(role));assert.equal(c.id,'D137-R23-photo-'+role);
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
export function validatePhotoCombined(packets,fixtures,journal,sourceFingerprint,producerHashes){
  assert.equal(packets.length,2);assert.equal(fixtures.length,2);
  const runs=['d137-review-photo-20261005-r23','d137-review-photo-20261005-r23b'];
  for(const [i,p]of packets.entries()){
    assert.equal(p.schemaVersion,1);assert.equal(p.runId,runs[i]);assert.equal(p.sourceFingerprint,sourceFingerprint);assert.equal(p.producerHash,producerHashes[i]);
    assert.equal(p.fullDay137Acceptance,false);assert.equal(fixtures[i].runId,p.runId);
    assert.deepEqual(p.requiredStates,(i===0?PHOTO_ROLES:PHOTO_ROLES.slice(1)).map(r=>'D137-R23-photo-'+r));
    assert.deepEqual(p.cases.map(c=>c.id),(i===0?PHOTO_ROLES.slice(0,2):PHOTO_ROLES.slice(1)).map(r=>'D137-R23-photo-'+r));
    for(const c of p.cases)for(const k of ['runId','sourceFingerprint','producerHash'])assert.equal(c[k],p[k]);
  }
  assert.equal(packets[0].cloudAttempts,0);assert.equal(packets[0].runtimeCalls,6);assert.equal(packets[1].runtimeCalls,8);assert.equal(packets[1].cloudAttempts,8);
  assert.equal(packets[0].cases[1].verdict,'FAIL');assert.equal(packets[0].cases[1].actions[0].status,500);
  assert.equal(packets[0].cases[1].actions[0].body.error.code,'SYS_001');
  const accepted=[packets[0].cases[0],...packets[1].cases];assert.deepEqual(accepted.map(c=>c.id),PHOTO_ROLES.map(r=>'D137-R23-photo-'+r));
  validatePhotoCase(accepted[0],fixtures[0].values);for(const c of packets[1].cases)validatePhotoCase(c,fixtures[1].values,journal.cloudJournal);
  assert.equal(journal.runId,runs[1]);assert.equal(journal.sourceFingerprint,sourceFingerprint);assert.equal(journal.producerHash,producerHashes[1]);
  const events=journal.cloudJournal;assert.equal(events.length,10);assert.deepEqual(events.map(e=>e.ordinal),Array.from({length:10},(_,i)=>i+1));
  assert.deepEqual(events.map(e=>e.kind),['upload','download','upload','download','upload','download','upload','download','delete','list']);
  assert(events.every(e=>e.status===200&&e.headersRedacted));assert(events.slice(0,8).every(e=>!e.cleanup));assert(events.slice(8).every(e=>e.cleanup));
  const owned=packets[1].cases.map(c=>c.native.objectPath);assert.equal(new Set(owned).size,4);assert.deepEqual([...events[8].keys].sort(),[...owned].sort());
  assert.equal(events[8].method,'DELETE');assert.equal(events[8].path,'/storage/v1/object/'+packets[1].cases[0].native.bucket);
  assert.equal(events[9].method,'POST');assert.equal(events[9].path,'/storage/v1/object/list/'+packets[1].cases[0].native.bucket);assert.equal(events[9].key,fixtures[1].values.vet);
  assert.equal(events[9].responseByteSha256,'4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945');
  return{nativeCases:5,runtimeCalls:14,cloudCalls:10,cloudCleanupCalls:2,baselineBindingsAdded:5,fullDay137Acceptance:false};
}
