import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { artifact, verifyReference } from './day137-provider-budget-r26.mjs';
import { PHOTO_ROLES, PHOTO_SHA, validatePhotoRun } from './day137-review-photo-oracle-r27.mjs';
import { validatePhotoClosure, freezePhotoArtifacts } from './close-day137-review-photo-r27.mjs';

export function photoFixture() {
  const at='2026-10-07T12:00:01.000Z',runId='d137-review-photo-synthetic-r27',sourceFingerprint='a'.repeat(64),producerHash='b'.repeat(64);
  const users=Object.fromEntries(PHOTO_ROLES.slice(1).map((r,i)=>[r,`11111111-1111-4111-8111-11111111111${i}`]));
  const values={vet:'22222222-2222-4222-8222-222222222222',users};const bucket='review-photos';
  const sql=Object.fromEntries(Array.from({length:28},(_,i)=>['table_'+i,{count:0,contentHash:'empty'}]));
  const events=[],cases=PHOTO_ROLES.map(role=>{
    const c={id:'D137-R27-photo-'+role,runId,sourceFingerprint,producerHash,verdict:'PASS',startedAt:at,endedAt:at,sqlBefore:structuredClone(sql),sqlAfter:structuredClone(sql),
      actions:[{method:'POST',url:'/vets/'+values.vet+'/reviews/photos',role,startedAt:at,endedAt:at}],native:{providerCallsDelta:0}};
    const a=c.actions[0];
    if(role==='anonymous'){a.status=401;a.body={success:false,error:{code:'REVIEW_005',message:'Authentication required'},requestId:'synthetic'};return c;}
    const key=values.vet+'/'+users[role]+'/1234-33333333-3333-4333-8333-333333333333-'+runId+'.png';
    const data={storage:'supabase',contentType:'image/png',sizeBytes:114,path:key,url:'https://qeoowayxfqyhfcgnrfnv.supabase.co/storage/v1/object/public/'+bucket+'/'+key};
    a.status=201;a.body={data};
    const sid='44444444-4444-4444-8444-444444444444';
    c.native={providerCallsDelta:2,returnedDto:data,callerUserId:users[role],objectPath:key,bucket,remoteByteSha256:PHOTO_SHA,remoteByteCount:114,
      auth:{indexKey:'auth:user-sessions:'+users[role],indexTtlMs:1000,sessions:[{key:'auth:session:'+sid,ttlMs:1000,fields:{id:sid,userId:users[role]}}]}};
    for(const kind of ['upload','download'])events.push({ordinal:events.length+1,kind,key,method:kind==='upload'?'POST':'GET',path:'/storage/v1/object/'+bucket+'/'+key,
      startedAt:at,endedAt:at,status:200,headersRedacted:true,cleanup:false,...(kind==='upload'?{upsert:false,uploadByteSha256:PHOTO_SHA}:{responseByteSha256:PHOTO_SHA})});
    return c;
  });
  const keys=cases.slice(1).map(c=>c.native.objectPath);
  events.push({ordinal:9,kind:'delete',method:'DELETE',path:'/storage/v1/object/'+bucket,keys,status:200,headersRedacted:true,cleanup:true,startedAt:at,endedAt:at});
  events.push({ordinal:10,kind:'list',method:'POST',path:'/storage/v1/object/list/'+bucket,key:values.vet,status:200,headersRedacted:true,cleanup:true,startedAt:at,endedAt:at,responseByteSha256:'4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'});
  return {packet:{schemaVersion:1,runId,sourceFingerprint,producerHash,requiredStates:cases.map(c=>c.id),cases,runtimeCalls:9,cloudAttempts:10,fullDay137Acceptance:false},
    fixture:{runId,sourceFingerprint,values},journal:{runId,sourceFingerprint,producerHash,cloudJournal:events}};
}
test('valid synthetic R27 packet validates actual DTO/effect contract, not native acceptance',()=>{
  const x=photoFixture();assert.equal(validatePhotoRun(x.packet,x.fixture,x.journal,x.packet.sourceFingerprint,x.packet.producerHash).nativeCases,5);
});
for(const [name,mutate]of [
  ['R23 namespace',x=>x.packet.cases[1].id='D137-R23-photo-owner_adopter'],['missing role',x=>x.packet.cases.pop()],
  ['wrong source',x=>x.packet.sourceFingerprint='wrong'],['unbound caller',x=>x.packet.cases[1].native.callerUserId='outsider'],
  ['SQL side effect',x=>x.packet.cases[1].sqlAfter.table_0.count++],['wrong bytes',x=>x.packet.cases[1].native.remoteByteSha256='0'.repeat(64)],
  ['upsert',x=>x.journal.cloudJournal[0].upsert=true],['leaked DTO field',x=>x.packet.cases[1].actions[0].body.data.internal=true],
  ['provider nonzero',x=>x.journal.cloudJournal[0].status=500],['failed readback',x=>x.journal.cloudJournal[9].responseByteSha256='wrong'],
])test('rejects '+name,()=>{const x=photoFixture();const source=x.packet.sourceFingerprint;mutate(x);assert.throws(()=>validatePhotoRun(x.packet,x.fixture,x.journal,source,x.packet.producerHash));});

function closureFixture(){
  const x=photoFixture(),start=Date.parse('2026-10-07T12:00:00Z'),deadline=start+1800000;
  const contract={contractId:'d137-review-photo-r27',runId:x.packet.runId,sourceFingerprint:x.packet.sourceFingerprint};
  return {...x,contract,parent:{startedAt:new Date(start).toISOString(),absoluteDeadline:new Date(deadline).toISOString()},envelopeHash:'test',producerHash:x.packet.producerHash,
    budget:{envelopeId:contract.contractId,runId:contract.runId,envelopeSha256:'test',startedAt:new Date(start).toISOString(),deadlineMs:deadline,parentDeadlineMs:deadline,cloud:10,runtime:9,cleanup:2,total:19,phase:'cleanup'},
    local:{runId:contract.runId,verdict:'PASS',remainingRows:0,redisRemaining:0,sqlAfter:x.packet.cases[0].sqlAfter},
    processes:Object.fromEntries(['processOwned','postgresStopped','portReleased','dataRemoved','redisStopped','redisPortReleased'].map(k=>[k,true])),
    provider:{runId:contract.runId,verdict:'PASS_EXACT_OWNED_OBJECT_DELETE_AND_PREFIX_READBACK',remainingOwnedPrefixEntries:0,cloudCalls:10,metadataDiffVerified:false,bucketPolicyMutations:0,registeredOwnedKeys:x.packet.cases.slice(1).map(c=>c.native.objectPath)},
    readback:{ports:[],writers:[],dataExists:false,ownedLive:[]},terminal:{runId:contract.runId,producerHash:x.packet.producerHash,exitCode:0},proofExit:{exit:0,directImport:true},now:start+2000};
}
test('valid synthetic closure keeps acceptance separate from whole Day',()=>{assert.equal(validatePhotoClosure(closureFixture()).fullDay137Acceptance,false);});
for(const[name,mutate]of[
  ['late closure',x=>x.now=x.budget.deadlineMs],['failed process',x=>x.proofExit.exit=1],['active writer',x=>x.readback.writers=[{}]],
  ['failed cleanup',x=>x.provider.remainingOwnedPrefixEntries=1],['failed collector retained',x=>x.budget.firstFailure={}],
])test('closure refuses '+name,()=>{const x=closureFixture();mutate(x);assert.throws(()=>validatePhotoClosure(x));});

function installedFreeze(fn) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'d137-photo-freeze-'));
  try {
    const record='output-evidence/security/day137/native-synthetic',control='output-evidence/security/day137/control-synthetic';
    fs.mkdirSync(path.join(root,record),{recursive:true});fs.mkdirSync(path.join(root,control),{recursive:true});
    const now=Date.now(),runId='synthetic-freeze',sourceFingerprint='fixture-only';
    const write=(p,value)=>fs.writeFileSync(path.join(root,p),JSON.stringify(value)+'\n');
    write(control+'/request-budget.json',{runId,closedAt:new Date(now-2).toISOString(),newRequestsAllowed:false,
      deadlineMs:now+60000,closure:'FIVE_NATIVE_REVIEW_PHOTO_BASELINES'});
    write(record+'/proof-exit.json',{exit:0,directImport:true});
    fs.writeFileSync(path.join(root,record,'closure.stdout.log'),'closer has terminated\n');
    write(record+'/closure-exit.json',{exit:0,runnerSucceeded:true,at:new Date(now-1).toISOString()});
    const receipt={runId,sourceFingerprint,fullDay137Acceptance:false,deadlineMs:now+60000,
      files:[artifact(root,control+'/request-budget.json'),artifact(root,record+'/proof-exit.json')]};
    write(control+'/closure-receipt.json',receipt);
    return fn({root,record,control,runId,sourceFingerprint,refs:[],now,write,receipt});
  } finally { fs.rmSync(root,{recursive:true,force:true}); }
}
test('two-phase filesystem freeze includes finished logs and wrapper exit, then second hash validates',()=>installedFreeze(x=>{
  const result=freezePhotoArtifacts(x);assert.equal(result.fullDay137Acceptance,false);
  const manifest=JSON.parse(fs.readFileSync(path.join(x.root,x.control,'evidence-manifest.json')));
  assert(manifest.files.some(f=>f.path===x.record+'/closure-exit.json'));
  assert(manifest.files.some(f=>f.path===x.record+'/closure.stdout.log'));
  manifest.files.forEach(f=>verifyReference(x.root,f));
  assert.throws(()=>freezePhotoArtifacts(x),/ALREADY_FROZEN/);
}));
// Controlled mutation of the original premature-freeze behavior: missing
// wrapper exit was not checked and therefore closure could appear successful.
const prematureFreeze=process.env.DAY137_PHOTO_FREEZE_COUNTERFACTUAL==='1'
  ? ()=>({verdict:'old premature success'}) : freezePhotoArtifacts;
test('freeze before wrapper exits is rejected rather than hashing an active writer',()=>installedFreeze(x=>{
  fs.unlinkSync(path.join(x.root,x.record,'closure-exit.json'));
  assert.throws(()=>prematureFreeze(x),/ENOENT/);
}));
for(const [name,mutate]of[
  ['closer nonzero',x=>x.write(x.record+'/closure-exit.json',{exit:1,runnerSucceeded:true,at:new Date(x.now-1).toISOString()})],
  ['runner failed',x=>x.write(x.record+'/closure-exit.json',{exit:0,runnerSucceeded:false,at:new Date(x.now-1).toISOString()})],
  ['closed proof changed',x=>x.write(x.record+'/proof-exit.json',{exit:1,directImport:true})],
  ['closed budget changed',x=>x.write(x.control+'/request-budget.json',{runId:x.runId,closedAt:null})],
  ['wrong receipt source',x=>{x.receipt.sourceFingerprint='wrong';x.write(x.control+'/closure-receipt.json',x.receipt);}],
  ['expired freeze',x=>{x.now+=120000;}],
  ['first failure retained',x=>x.write(x.record+'/runner-first-failure.json',{error:'fixture'})],
])test('filesystem freeze rejects '+name,()=>installedFreeze(x=>{mutate(x);assert.throws(()=>freezePhotoArtifacts(x));}));
