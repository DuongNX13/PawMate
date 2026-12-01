// Final recipe: identical production API/SQL/Redis oracles in explicit native or synthetic mode.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {CONTEXTS,ROLES,BUCKETS,digest} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-plan.mjs';
import {createProviderPhotoTransport,providerCleanupInputs} from './provider-photo-transport.mjs';
import {finishLane} from './dispatch.mjs';
import {captureApiEvidence,cleanApiData} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-api-runtime.mjs';
import {safeFailure} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/private-producer.mjs';
import {REQUIRED,validateFinalProviderCase,validateFinalProviderPacket,validateSqlTimestampContext} from '../day137-final-provider-oracle-r24c.mjs';
import {validatePhotoCase,validatePhotoRun} from '../day137-review-photo-oracle-r27.mjs';
import {parseSqlTimestampUtcMs,parseIsoUtcTimestampMs} from '../day137-sql-timestamp-r24c.mjs';
import {captureRedisReplayEffect} from './redis-replay-proof.mjs';
import {validateVerificationEvidence} from './provider-response.mjs';
import {validateAuthProviderSlice} from './close.mjs';

const sdkOptions={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const success=(r,status)=>{assert.equal(r.statusCode,status,'API_EXPECTED_STATUS');return r.json();};
function packet(x,lane){const cases=x.cases.filter(c=>c.lane===lane);return {schemaVersion:1,runId:x.plan.runId,sourceFingerprint:x.contract.sourceFingerprint,producerHash:x.producerHash,cases,fullDay137Acceptance:false,...(lane==='provider'?{requiredCaseIds:REQUIRED,runtimeCalls:24,cloudCalls:x.transports.provider.journal().length}:{requiredStates:CONTEXTS.map(r=>'D137-R27-photo-'+r),runtimeCalls:9,cloudAttempts:x.transports.photo.journal().length})};}
async function journey(x,id,fn,oracle){
  const c={id,canonicalRequirementId:id.startsWith('D137-R27')?'D137-C060-'+id.slice('D137-R27-photo-'.length)+'-baseline':id,lane:x.lane,runId:x.plan.runId,sourceFingerprint:x.contract.sourceFingerprint,producerHash:x.producerHash,startedAt:new Date().toISOString(),actions:[],sqlBefore:x.snapshot(),native:{},verdict:'NOT_RUN',syntheticOnly:x.guard.syntheticOnly};
  x.current=c;x.cases.push(c);x.save();
  try{await fn(c);c.sqlAfter=x.snapshot();c.endedAt=new Date().toISOString();c.verdict='PASS';oracle(c);}
  catch(error){c.sqlAfter=x.snapshot();c.endedAt=new Date().toISOString();c.verdict='FAIL';c.failure=safeFailure(error);x.guard.fail('API_CASE_ORACLE_FAILURE');throw error;}
  finally{x.write(id+'-checkpoint.json',c);c.checkpointRef=x.ref(id+'-checkpoint.json');x.current=null;x.save();}
}
function finishEffect(x,c,before,exclude){const after=x.otherRows(exclude);assert.deepEqual(after,before,'UNEXPECTED_SQL_ROW_EFFECT');Object.assign(c.native,{unaffectedRowsBefore:before,unaffectedRowsAfter:after,sqlExpectedEffectValidated:true});}
function exclusion(userId,mediaId,url,key){return {media_assets:`id='${mediaId}'::uuid`,media_upload_sessions:`media_id='${mediaId}'::uuid`,idempotency_records:`user_id='${userId}'::uuid AND normalized_path='${url}' AND key_hash='${digest(key)}'`};}
function readMedia(x,id){return x.sql(`SELECT jsonb_build_object('media',row_to_json(m),'upload',row_to_json(u)) FROM media_assets m JOIN media_upload_sessions u ON u.media_id=m.id WHERE m.id='${id}'::uuid;`);}
function readIdem(x,userId,url,key){return x.sql(`SELECT jsonb_build_object('user_id',user_id,'method',method,'normalized_path',normalized_path,'key_hash',key_hash,'request_hash',request_hash,'response_status',response_status,'expires_at',expires_at,'response_hash',md5(response_body::text)) FROM idempotency_records WHERE user_id='${userId}'::uuid AND normalized_path='${url}' AND key_hash='${digest(key)}';`);}
async function seedCallers(x,users,suffix){
  const password='Day137Synthetic!2026-local-only';
  await x.prisma.user.createMany({data:ROLES.map(role=>({id:users[role],email:x.plan.runId+'-'+suffix+'-'+role.toLowerCase()+'@pawmate.test',passwordHash:x.bcrypt.hashSync(password,4),displayName:role,emailVerified:true}))});
  for(const role of ROLES)x.sessions[role]=success(await x.call('POST','/auth/login','anonymous',{email:x.plan.runId+'-'+suffix+'-'+role.toLowerCase()+'@pawmate.test',password}),200);
}
async function verificationAction(x,slot,remoteId,token,status){
  const response=await x.call('POST','/auth/verify-email',slot.role,{tokenHash:token});
  x.transports.provider.fatalCheck();
  const verified=x.transports.provider.journal().filter(r=>r.kind==='auth-verify'&&r.slot===slot.id).at(-1);
  assert(verified,'VERIFY_SLICE_JOURNAL');validateVerificationEvidence(verified,x.dispatchReadbacks.provider.find(r=>r.ordinal===verified.ordinal),verified.attempt);
  const action=(x.current?.actions??x.setupActions).at(-1);
  action.verificationBinding={providerSlot:slot.id,providerUserId:remoteId,tokenSha256:digest(token)};
  x.save();return {body:success(response,status),action};
}
async function providerCases(x){
  const {plan,original,derivative,sdk,storage}=x,transport=x.transports.provider;
  const ts=x.sql(`SELECT jsonb_build_object('timezone',current_setting('TIMEZONE'),'columns',(SELECT jsonb_object_agg(table_name||'.'||column_name,data_type) FROM information_schema.columns WHERE table_schema='public' AND ((table_name='media_assets' AND column_name='created_at') OR (table_name='media_upload_sessions' AND column_name='upload_expires_at'))));`);validateSqlTimestampContext(ts);
  await seedCallers(x,plan.users,'provider');
  for(const slot of plan.auth){
    const id=slot.targetUserId,email=slot.email;
    await x.prisma.user.create({data:{id,email,passwordHash:x.bcrypt.hashSync('Day137Synthetic!2026-local-only',4),displayName:'Synthetic verification',emailVerified:false}});
    const generated=await sdk.auth.admin.generateLink({type:'signup',email,password:'Day137Synthetic!2026-local-only',options:{data:{day137RunId:plan.runId}}});assert.equal(generated.error,null);assert(generated.data.user&&generated.data.properties?.hashed_token);
    const remoteId=generated.data.user.id,token=generated.data.properties.hashed_token;
    await journey(x,`D137-C011-${slot.role}-baseline`,async c=>{
      const exclude={users:`id='${id}'::uuid`},before=x.otherRows(exclude);
      const query=`SELECT jsonb_build_object('id',id,'email',email,'email_verified',email_verified,'auth_provider',auth_provider,'display_name',display_name,'updated_at',updated_at) FROM users WHERE id='${id}'::uuid;`;
      const userBefore=x.sql(query);assert.equal(userBefore.email_verified,false);
      const {body:b}=await verificationAction(x,slot,remoteId,token,200);assert.equal(b.userId,id);assert.equal(b.user.emailVerified,true);
      const verified=x.sql(query),remote=await sdk.auth.admin.getUserById(remoteId);assert.equal(remote.error,null);assert.equal(remote.data.user.email,email);assert(remote.data.user.email_confirmed_at);
      c.native={userId:id,verifiedEmail:email,emailVerifiedBefore:userBefore.email_verified,emailVerifiedAfter:verified.email_verified,verifiedSqlBefore:userBefore,verifiedSql:verified,auth:x.authRows(id),provider:{userId:remoteId,email,confirmed:true}};finishEffect(x,c,before,exclude);
    },validateFinalProviderCase);
    const before=x.snapshot(),authBefore=x.authRows(id),keys=[authBefore.indexKey,...authBefore.sessions.map(s=>s.key)];
    const {result:{body:r,action},proof:redisEffect}=await captureRedisReplayEffect(x,keys,'provider-api-'+(x.apiCount+1),()=>verificationAction(x,slot,remoteId,token,400));
    assert(['AUTH_015','AUTH_017'].includes(r.error.code));assert.deepEqual(x.snapshot(),before);
    const replay={schemaVersion:1,runId:plan.runId,sourceFingerprint:x.contract.sourceFingerprint,harnessFingerprint:x.contract.harnessFingerprint,producerHash:x.producerHash,syntheticOnly:x.guard.syntheticOnly,role:slot.role,userId:id,providerSlot:slot.id,providerUserId:remoteId,tokenSha256:digest(token),primaryActionId:x.cases.at(-1).actions[0].claimId,replayActionId:action.claimId,status:400,code:r.error.code,sqlBefore:before,sqlAfter:x.snapshot(),authBefore,authAfter:x.authRows(id),redisEffect,at:new Date().toISOString()};
    x.write('verification-replay-'+slot.role+'.json',replay);
    const one=captureApiEvidence(packet(x,'provider'));one.cases=one.cases.filter(c=>c.id==='D137-C011-'+slot.role+'-baseline');
    const api={runId:plan.runId,sourceFingerprint:x.contract.sourceFingerprint,harnessFingerprint:x.contract.harnessFingerprint,syntheticOnly:x.guard.syntheticOnly,producerHash:x.producerHash,setupActions:x.setupActions};
    const proof=validateAuthProviderSlice({provider:one,replays:[replay],plan,api,events:fs.readFileSync(path.join(x.out,'provider.jsonl'),'utf8').trim().split('\n').map(JSON.parse),dispatchReadbacks:x.dispatchReadbacks.provider,contract:x.contract},slot.role);
    x.write('auth-slice-'+slot.role+'.json',proof);
  }
  await storage.ensureReady();const body={purpose:'pet_profile',mimeType:'image/png',sizeBytes:original.length,sha256:digest(original),fileName:plan.runId+'.png'},tickets={};
  for(const role of CONTEXTS){
    await journey(x,`D137-C053-${role}-baseline`,async c=>{
      const mark=transport.journal().length;
      if(role==='anonymous'){success(await x.call('POST','/media/uploads',role,body,{'idempotency-key':plan.runId+'-anon-ticket'}),401);c.native={providerCallsDelta:transport.journal().length-mark};return;}
      const t=plan.tickets.find(t=>t.role===role),exclude=exclusion(t.userId,t.mediaId,'/media/uploads',t.idempotencyKey),before=x.otherRows(exclude);
      const b=success(await x.call('POST','/media/uploads',role,body,{'idempotency-key':t.idempotencyKey}),201).data;assert.equal(b.mediaId,t.mediaId);tickets[role]=b;
      const rows=readMedia(x,t.mediaId);c.native={callerUserId:t.userId,mediaRow:rows.media,uploadSession:rows.upload,idempotencyRow:readIdem(x,t.userId,'/media/uploads',t.idempotencyKey),expectedStorageKey:t.key,providerCallsDelta:transport.journal().length-mark,sqlTimestampContext:ts,expiresAtDeltaMs:parseIsoUtcTimestampMs(b.expiresAt)-parseSqlTimestampUtcMs(rows.media.created_at)};finishEffect(x,c,before,exclude);
    },validateFinalProviderCase);
  }
  const owner=tickets.owner_adopter,ownerSlot=plan.tickets[0],url='/media/uploads/'+owner.mediaId+'/complete';
  assert((await transport.fetch(owner.uploadUrl,{method:'PUT',headers:owner.uploadHeaders,body:new Uint8Array(original)})).ok);
  for(const role of ['anonymous','outsider','shelter_A','shelter_B'])await journey(x,`D137-C054-${role}-baseline`,async c=>{const mark=transport.journal().length;success(await x.call('POST',url,role,{sha256:digest(original)},{'idempotency-key':plan.runId+'-deny-'+role}),role==='anonymous'?401:404);c.native={providerCallsDelta:transport.journal().length-mark};},validateFinalProviderCase);
  await journey(x,'D137-C054-owner_adopter-baseline',async c=>{
    const exclude=exclusion(ownerSlot.userId,owner.mediaId,url,plan.completeKey),before=x.otherRows(exclude);
    const b=success(await x.call('POST',url,'owner_adopter',{sha256:digest(original)},{'idempotency-key':plan.completeKey}),200).data;assert.equal(b.sizeBytes,original.length);
    const rows=readMedia(x,owner.mediaId),key=plan.objects[1].key,download=await sdk.storage.from(BUCKETS[1]).download(key);assert.equal(download.error,null);assert(download.data);
    const bytes=Buffer.from(await download.data.arrayBuffer());assert.deepEqual(bytes,derivative);assert(!bytes.includes(Buffer.from('Day137 synthetic metadata')));
    const dimensions={width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};assert.deepEqual(dimensions,{width:1,height:1});fs.writeFileSync(path.join(x.out,'owned-derivative.png'),bytes,{flag:'wx'});
    const deleted=transport.journal().find(j=>j.kind==='delete'&&j.path==='/storage/v1/object/'+BUCKETS[0]&&j.phase==='ordinary');assert.equal(deleted.status,200);
    c.native={callerUserId:ownerSlot.userId,mediaRow:rows.media,uploadSession:rows.upload,idempotencyRow:readIdem(x,ownerSlot.userId,url,plan.completeKey),expectedStorageKey:key,originalByteSha256:digest(original),originalByteCount:original.length,derivativeByteSha256:digest(bytes),derivativeByteCount:bytes.length,derivativeArtifact:x.ref('owned-derivative.png'),derivativeDimensions:dimensions,metadataRemoved:true,stagingDeleted:true,stagingDeleteEventOrdinal:deleted.ordinal,sqlTimestampContext:ts};finishEffect(x,c,before,exclude);
  },validateFinalProviderCase);
  assert.equal(x.apiCount,24);assert.equal(transport.journal().length,32);
  const p=captureApiEvidence(packet(x,'provider'));x.write('provider-cases.json',p);x.write('provider-oracle.json',{...validateFinalProviderPacket(p,{runId:plan.runId,sourceFingerprint:x.contract.sourceFingerprint,producerHash:x.producerHash}),syntheticOnly:x.guard.syntheticOnly,nativeAcceptance:!x.guard.syntheticOnly});
}
function mappedPhotoJournal(x){return x.transports.photo.journal().map(j=>{
  const raw=x.dispatchReadbacks.photo[j.ordinal-1];assert(raw&&raw.method===j.method&&raw.path===j.path,'DISPATCH_READBACK_IDENTITY');
  return {...j,kind:j.kind==='photo-upload'?'upload':j.kind,cleanup:j.phase==='cleanup',headersRedacted:true,responseByteSha256:raw.responseByteSha256,...(j.kind==='photo-upload'?{upsert:raw.upsert,uploadByteSha256:raw.requestByteSha256}:{}),...(j.kind==='list'?{key:j.prefix}:{})};
});}
async function photoCases(x){
  const users=Object.fromEntries(x.plan.photoSlots.map(s=>[s.role,s.userId])),vet=x.plan.photoSlots[0].vetId,stamp=new Date('2026-09-01T00:00:00Z');x.photoFixture={users,vet};
  await seedCallers(x,users,'photo');
  await x.prisma.$executeRawUnsafe("INSERT INTO vets(id,external_id,name,address,city,district,location,opening_hours,is_24h,average_rating,review_count,source_rank,ready_for_map,created_at,updated_at) VALUES($1::uuid,$2,'Synthetic Vet','Synthetic address','Test city','Test district',ST_SetSRID(ST_MakePoint(106.7009,10.7769),4326)::geography,'[]'::jsonb,false,5,4,1,true,$3,$3)",vet,vet,stamp);
  await x.prisma.review.createMany({data:x.plan.photoSlots.map(s=>({vetId:vet,userId:s.userId,rating:5,body:'Owned fixture',photoUrls:[],createdAt:stamp,updatedAt:stamp}))});
  for(const role of CONTEXTS)await journey(x,'D137-R27-photo-'+role,async c=>{
    const mark=x.transports.photo.journal().length,r=await x.call('POST','/vets/'+vet+'/reviews/photos',role,{fileName:x.plan.runId+'.png',contentType:'image/png',base64Data:x.photo.toString('base64')});
    if(role==='anonymous'){const b=success(r,401);assert.equal(b.error.code,'REVIEW_005');c.native={providerCallsDelta:0};assert.equal(x.transports.photo.journal().length,mark);return;}
    const d=success(r,201).data,remote=await x.photoSdk.storage.from('review-photos').download(d.path);assert.equal(remote.error,null);assert(remote.data);const bytes=Buffer.from(await remote.data.arrayBuffer());assert.deepEqual(bytes,x.photo);
    c.native={callerUserId:users[role],bucket:'review-photos',objectPath:d.path,returnedDto:d,providerCallsDelta:x.transports.photo.journal().length-mark,remoteByteSha256:digest(bytes),remoteByteCount:bytes.length,auth:x.authRows(users[role]),sqlEffect:'all28 independent psql table snapshots unchanged'};
  },c=>validatePhotoCase(c,x.photoFixture,mappedPhotoJournal(x)));
  assert.equal(x.apiCount,33);assert.equal(x.transports.photo.journal().length,8);
}
async function providerCleanup(x){
  const t=x.transports.provider;t.cleanup();const inputs=providerCleanupInputs(t,x.plan);
  const result=await x.deps.cleanupOwnedProviderFixtures({runId:x.plan.runId,guard:inputs.guard,cloud:x.sdk,buckets:BUCKETS,journal:inputs.journal,write:(_n,v)=>x.write('provider-cleanup.json',v),safeError:()=> 'DETAILS_REDACTED',fatalCheck:()=>assert.equal(x.guard.snapshot().pending.length,0)});
  t.close();assert.equal(result.verdict,'PASS_EXACT_OWNED_CLEANUP');return result;
}
async function photoCleanup(x){
  const t=x.transports.photo;t.cleanup();const keys=new Set(t.ownership().photoKeys.map(k=>k.key));
  const result=await x.deps.completePhotoCleanup(keys,{remove:p=>x.photoSdk.storage.from('review-photos').remove(p),list:()=>x.photoSdk.storage.from('review-photos').list(x.plan.photoSlots[0].vetId,{limit:10,offset:0})});x.write('photo-cleanup.json',result);t.close();assert.deepEqual(result.errors,[]);return result;
}
function transport(x,lane){
  x.dispatchReadbacks[lane]=[];
  const dispatch=async(input,init)=>{const startedAt=new Date().toISOString(),response=await x.dispatch(input,init),responseByteSha256=digest(Buffer.from(await response.clone().arrayBuffer()));x.dispatchReadbacks[lane].push({ordinal:x.dispatchReadbacks[lane].length+1,startedAt,endedAt:new Date().toISOString(),status:response.status,path:new URL(input).pathname,method:init.method,responseByteSha256,requestByteSha256:init.body instanceof Uint8Array?digest(init.body):null,upsert:new Headers(init.headers).get('x-upsert')==='true'});x.write(lane+'-dispatch-readbacks.json',x.dispatchReadbacks[lane]);return response;};
  return createProviderPhotoTransport({guard:x.guard,contractOptions:x.options,planPath:x.planPath,journalPath:x.relative+'/'+lane+'.jsonl',lane,dispatch});
}
export async function runApiProducer(x,{original,derivative,photo},{dispatch,mode,readback}){
  Object.assign(x,{original,derivative,photo,dispatch,dispatchMode:mode,transports:{},dispatchReadbacks:{},producerHash:digest(fs.readFileSync(path.join(import.meta.dirname,'provider-photo-recipe.mjs')))});
  x.transports.provider=transport(x,'provider');const t=x.transports.provider;
  x.sdk=x.createClient(x.plan.origin,x.config.supabaseServiceRoleKey,{...sdkOptions,global:{fetch:t.fetch}});
  const anon=x.createClient(x.plan.origin,x.config.supabaseAnonKey,{...sdkOptions,global:{fetch:t.fetch}});
  x.storage=x.deps.createSupabaseRescueMediaStorage(x.config,x.sdk,{bucketSetupMode:'verify_existing'});
  const gateway=x.deps.createSupabaseEmailVerificationGateway(x.config,{authClient:anon.auth,adminClient:x.sdk});
  x.app=x.deps.buildApp({logger:false},{config:x.config,emailVerificationGateway:gateway,rescueMediaStorage:x.storage,vetService:x.deps.createDay137PhotoVetService(x.root,x.prisma)});await x.app.ready();
  try{await providerCases(x);}catch(error){x.write('provider-primary-failure.json',{at:new Date().toISOString(),diagnostic:safeFailure(error)});throw error;}finally{try{await providerCleanup(x);}catch(error){x.write('provider-cleanup-failure.json',{at:new Date().toISOString(),diagnostic:safeFailure(error)});throw error;}finally{await cleanApiData(x,'provider-data-cleanup.json');}}
  finishLane(x,'provider');x.guard.startLane('photo');x.lane='photo';x.transports.photo=transport(x,'photo');globalThis.fetch=x.transports.photo.fetch;
  x.photoSdk=x.createClient(x.plan.origin,x.config.supabaseServiceRoleKey,{...sdkOptions,global:{fetch:x.transports.photo.fetch}});
  try{await photoCases(x);}finally{try{await photoCleanup(x);}finally{await cleanApiData(x,'photo-data-cleanup.json');}}
  const p=captureApiEvidence(packet(x,'photo')),journal={runId:x.plan.runId,sourceFingerprint:x.contract.sourceFingerprint,producerHash:x.producerHash,cloudJournal:mappedPhotoJournal(x)};
  x.write('photo-cases.json',p);x.write('photo-mapped-journal.json',journal);x.write('photo-oracle.json',{...validatePhotoRun(p,{runId:x.plan.runId,values:x.photoFixture},journal,x.contract.sourceFingerprint,x.producerHash),syntheticOnly:x.guard.syntheticOnly,nativeAcceptance:!x.guard.syntheticOnly});
  finishLane(x,'photo');
  const state=x.guard.snapshot(),observed=readback()?.api??null;assert.equal(state.runtime,33);assert.equal(state.cloud,55);assert.equal(state.failed,false);assert.deepEqual(state.pending,[]);if(observed){assert.equal(observed.authRemaining,0);assert.equal(observed.objectsRemaining,0);}x.save();
  x.write('producer-validation.json',{verdict:x.guard.syntheticOnly?'PASS_PROVIDER_PHOTO_API_LOCAL_NOT_NATIVE':'PASS_PROVIDER_PHOTO_NATIVE_RAW_NOT_WHOLE_DAY',runId:x.plan.runId,sourceFingerprint:x.contract.sourceFingerprint,harnessFingerprint:x.contract.harnessFingerprint,producerHash:x.producerHash,caseCount:20,apiCount:x.apiCount,sdkCalls:state.cloud,cloudCalls:x.guard.syntheticOnly?0:state.cloud,readback:observed,syntheticOnly:x.guard.syntheticOnly,guard:state,privateLane:'NOT_RUN',fullDay137Acceptance:false});
}
