import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateReuse} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/final-campaign-preflight-20261009/execution-20261012-0905/full-day-validator.mjs';
import {validateAuthProviderState} from '../final-campaign/close.mjs';
import {validateFinalProviderPacket} from '../day137-final-provider-oracle-r24c.mjs';
import {validatePhotoRun} from '../day137-review-photo-oracle-r27.mjs';
import {validatePrivateState,validatePrivateReadBaseline} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/private-state-oracle.mjs';
export const BASE='output-evidence/security/day137/d137-full-closure-20261007';
export const OUT=BASE+'/final-campaign-preflight-20261009/product-missing-object-20261012';
export const OLD=BASE+'/d137-review-photo-final-native-5';
export const NEW=BASE+'/d137-private-native-20261012-final';
const EXEC=BASE+'/final-campaign-preflight-20261009/execution-20261012-0905';
export const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
export const ref=p=>{const b=fs.readFileSync(p);return {path:p,bytes:b.length,sha256:hash(b)};};
const verify=r=>assert.deepEqual(ref(r.path),r,'HASH_OR_BYTES:'+r.path);
const lines=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const routeMatches=(template,url)=>new RegExp('^'+template.split('/').map(s=>s.startsWith(':')?'[^/]+':s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('/')+'$').test(url.split('?')[0]);
export function validateInputs(){
 const source=read(OUT+'/source-candidate-9.json');source.files.forEach(verify);assert.equal(hash(JSON.stringify(source.files)),source.sourceFingerprint);
 const eq=read(OUT+'/source-equivalence.json');verify(eq.previous);assert.equal(eq.sourceFingerprint,source.sourceFingerprint);
 const prev=read(eq.previous.path),changed=source.files.filter((r,i)=>r.sha256!==prev.files[i].sha256);
 assert.deepEqual(changed.map(r=>r.path).sort(),['backend/src/infrastructure/rescue-media-storage.ts','backend/tests/rescue.media.storage.test.ts']);assert.equal(eq.unchanged,652);
 // Exact source comparison permits only the private read method to change.
 const before=fs.readFileSync(OUT+'/before/rescue-media-storage.ts','utf8'),after=fs.readFileSync('backend/src/infrastructure/rescue-media-storage.ts','utf8');
 const strip=t=>t.replace(/    async readPrivateObject\(storageKey\) \{[\s\S]*?(?=    async deletePrivateObject\(storageKey\))/,'PRIVATE_READ_METHOD');
 assert.equal(strip(before),strip(after),'UNRELATED_ADAPTER_CHANGE');
 const seal=read(EXEC+'/execution-seal.json'),ledger=read(OUT+'/ledger-version-binding.json');
 seal.files.forEach(r=>{if(r.path===ledger.oldReference.path){assert.deepEqual(r,ledger.oldReference);verify(ledger.retainedOldVersion);}else verify(r);});
 assert(seal.originalNativeCleanupFailureRetained&&seal.historicalGateUnchanged);
 return source;
}
export function validateRaw(){
 const source=validateInputs(),r=validateReuse(),contract=read(OLD+'/contract.json'),plan=read(OLD+'/plan.json'),provider=read(OLD+'/provider-cases.json'),photo=read(OLD+'/photo-cases.json');
 const producerHash=ref('scripts/qa/day137/final-campaign/provider-photo-recipe.mjs').sha256;
 assert.equal(contract.syntheticOnly,false);assert.equal(contract.sourceFingerprint,read(BASE+'/source-candidate-8.json').sourceFingerprint);
 read(OLD+'/harness.json').files.forEach(verify);
 validateFinalProviderPacket(provider,{runId:contract.runId,sourceFingerprint:contract.sourceFingerprint,producerHash});
 validatePhotoRun(photo,{runId:contract.runId,values:{vet:plan.photoSlots[0].vetId,users:Object.fromEntries(plan.photoSlots.map(s=>[s.role,s.userId]))}},read(OLD+'/photo-mapped-journal.json'),contract.sourceFingerprint,producerHash);
 for(const c of [...provider.cases,...photo.cases]){assert.equal(c.syntheticOnly,false);verify(c.checkpointRef);const copy={...c};delete copy.checkpointRef;assert.deepEqual(copy,read(c.checkpointRef.path));}
 const auth=validateAuthProviderState({provider,replays:plan.auth.map(s=>read(OLD+'/verification-replay-'+s.role+'.json')),plan,api:read(OLD+'/api-results.json'),events:lines(OLD+'/provider.jsonl'),dispatchReadbacks:read(OLD+'/provider-dispatch-readbacks.json'),contract});assert.equal(auth.syntheticOnly,false);
 const priv=read(NEW+'/result.json'),fixture=read(NEW+'/fixture.json'),fresh=read(NEW+'/private-validation.json'),privateContract=read(NEW+'/contract.json');
 assert.equal(fresh.verdict,'PASS_THIRTEEN_NATIVE_PRIVATE_PREDICATES');assert.equal(privateContract.sourceFingerprint,source.sourceFingerprint);assert.equal(priv.sourceFingerprint,source.sourceFingerprint);assert.equal(priv.syntheticOnly,false);assert.equal(priv.failure,null);assert.equal(priv.cases.length,13);
 assert.equal(priv.producerHash,ref('scripts/qa/day137/private-completion/entry.ts').sha256);read(NEW+'/harness.json').files.forEach(verify);
 for(const c of priv.cases){assert.equal(c.verdict,'PASS_NATIVE_RAW_PREDICATES_PENDING_BINDING');assert.equal(c.runId,privateContract.runId);const input={c,f:fixture,sourceFingerprint:source.sourceFingerprint,producerHash:priv.producerHash,schema:fs.readFileSync('backend/prisma/schema.prisma','utf8')};(c.id.startsWith('PRIVATE_READ:')?validatePrivateReadBaseline:validatePrivateState)(input);assert.deepEqual(c,read(NEW+'/'+c.id.replace(':','-')+'.json'));}
 const journal=read(NEW+'/sdk-journal.json'),events=lines(NEW+'/parent.jsonl'),claims=events.filter(e=>e.type==='CLAIM'),settles=events.filter(e=>e.type==='SETTLE');
 assert.equal(events[0].type,'START');assert.equal(events.at(-1).type,'CLOSE');assert.equal(events[0].runId,priv.runId);assert(events.every(e=>e.runId===priv.runId));assert.equal(new Set(claims.map(c=>c.actionId)).size,claims.length);assert.equal(settles.length,claims.length);
 assert.equal(journal.length,claims.filter(e=>e.kind==='cloud').length);assert.equal(priv.apiCount,claims.filter(e=>e.kind==='runtime').length);
 const actions=[...priv.setupActions,...priv.cases.flatMap(c=>c.actions)].filter(a=>a.url.startsWith('/')).sort((a,b)=>Date.parse(a.startedAt)-Date.parse(b.startedAt));assert.equal(actions.length,21);
 const link=(id,a,kind)=>{const c=claims.find(c=>c.actionId===id),s=settles.find(c=>c.actionId===id);assert(c&&s);assert.equal(c.kind,kind);assert.equal(s.status,a.status);assert.equal(a.startedAt,new Date(c.at).toISOString());assert(s.seq>c.seq&&Date.parse(a.endedAt)<=s.at&&Date.parse(a.endedAt)>=c.at);};
 actions.forEach((a,i)=>link('private-api-'+(i+1),a,'runtime'));journal.forEach(a=>link(a.actionId,a,'cloud'));
 const final=read(NEW+'/guard-final.json');assert(final.closed&&!final.failed);assert(final.counts.cloud<=36&&final.counts.ordinary<=25&&final.counts.cleanup<=11&&final.counts.runtime<=40);
 assert.equal(final.counts.cloud,journal.length);assert.equal(final.counts.runtime,actions.length);assert.equal(final.counts.ordinary,claims.filter(c=>c.kind==='cloud'&&c.phase==='ordinary').length);assert.equal(final.counts.cleanup,claims.filter(c=>c.kind==='cloud'&&c.phase==='cleanup').length);
 assert(journal.every(j=>j.runId===priv.runId&&!j.syntheticOnly&&j.status>0&&j.endedAt));
 return {source,r,provider,photo,auth,priv,contract,privateContract};
}
export function cleanupData(){return {oldLocal:read(EXEC+'/native5-local-cleanup-addendum.json'),oldOriginal:read(OLD+'/cleanup-validation.json'),oldClock:read(OLD+'/clock-start.json'),provider:read(OLD+'/provider-cleanup.json'),photo:read(OLD+'/photo-cleanup.json'),oldStorage:read(OLD+'/storage-cleanup.json'),oldData:['provider-data-cleanup.json','photo-data-cleanup.json','fixture-cleanup.json'].map(n=>read(OLD+'/'+n)),newLocal:read(NEW+'/cleanup-validation.json'),newClock:read(NEW+'/runner-clock.json'),newStorage:read(NEW+'/storage-cleanup.json'),newData:read(NEW+'/fixture-cleanup.json')};}
export function validateCleanupData(v){
 assert.equal(v.oldOriginal.verdict,'FAIL','HISTORICAL_FAILURE_PRESERVED');
 assert.equal(v.oldLocal.verdict,'PASS_EXACT_OWNED_LOCAL_DATA_CLEANUP_NOT_ACCEPTANCE');assert(v.oldLocal.outsideFilesUnchanged&&v.oldLocal.dataRemoved&&v.oldLocal.writerCount===0&&v.oldLocal.postgresPortReleased&&v.oldLocal.redisPortReleased);assert(Date.parse(v.oldLocal.capturedAt)<Date.parse(v.oldClock.deadline));
 assert.equal(v.provider.verdict,'PASS_EXACT_OWNED_CLEANUP');assert.equal(v.provider.auth.length,5);assert.equal(v.provider.objects.length,2);assert([...v.provider.auth,...v.provider.objects].every(x=>x.remaining===0));assert.deepEqual(v.photo.errors,[]);assert.equal(v.photo.remainingOwnedPrefixEntries,0);assert.equal(v.oldStorage.remainingOwnedObjects,0);
 assert.equal(v.newLocal.verdict,'PASS_OWNED_LOCAL_CLEANUP');assert(v.newLocal.dataRemoved&&v.newLocal.postgresPortReleased&&v.newLocal.redisPortReleased&&v.newLocal.writerCount===0&&v.newLocal.withinParentDeadline);assert.deepEqual(v.newLocal.issues,[]);assert(Date.parse(v.newLocal.capturedAt)<Date.parse(v.newClock.deadline));assert.equal(v.newStorage.remainingOwnedObjects,0);
 for(const c of [...v.oldData,v.newData]){assert.equal(Object.keys(c.sqlAfter).length,28);assert(Object.values(c.sqlAfter).every(t=>t.count===0));assert.equal(c.redisRemaining,0);}
 return true;
}
export function buildPacket(){
 const n=validateRaw();validateCleanupData(cleanupData());assert(!fs.existsSync(NEW+'/runtime/postgres-data')&&!fs.existsSync(OLD+'/runtime/postgres-data'));
 const fresh=[...n.provider.cases,...n.photo.cases,...n.priv.cases.filter(c=>c.id.startsWith('PRIVATE_READ:'))],byId=new Map(fresh.map(c=>[c.canonicalRequirementId??'D137-C001-'+c.id.split(':')[1]+'-baseline',c]));assert.equal(byId.size,25);
 const caseRef=c=>c.checkpointRef??ref(NEW+'/'+c.id.replace(':','-')+'.json');
 const baseline=n.r.catalog.baseline.map(row=>{const old=n.r.canonical.baseline.find(c=>c.id===row.id);assert(old);if(old.status.startsWith('PASS'))return {...old,status:'PASS_ORACLES_PENDING_FINAL_REVIEW',evidenceKind:'revalidated_native_history',reuseProof:ref(EXEC+'/reuse-validation.json')};
 const c=byId.get(row.id);assert(c,'MISSING_NATIVE:'+row.id);const a=c.actions[0];assert.equal(a.role,row.role);assert.equal(a.method,row.method);assert.equal(a.status,row.expectedStatus);assert(routeMatches(row.path,a.url));assert(c.sqlBefore&&c.sqlAfter);
 return {id:row.id,role:row.role,method:row.method,path:row.path,expectedStatus:row.expectedStatus,actualStatus:a.status,status:'PASS_ORACLES_PENDING_FINAL_REVIEW',evidenceKind:'fresh_native',runId:c.runId,syntheticOnly:false,sourceFingerprint:c.sourceFingerprint,caseId:c.id,checkpoint:caseRef(c),sqlProof:'Independent raw before/after domain oracle',fullDay137Acceptance:false};});
 const stateObligations=n.r.catalog.stateObligations.map(row=>{const old=n.r.states.stateObligations.find(c=>c.id===row.id);assert(old);if(old.status.startsWith('PASS'))return {...old,status:'PASS_ORACLES_PENDING_FINAL_REVIEW',evidenceKind:'revalidated_native_history',reuseProof:ref(EXEC+'/reuse-validation.json')};const c=n.priv.cases.find(c=>c.id===row.id);assert(c||row.id==='AUTH:provider_verified');return {id:row.id,status:'PASS_ORACLES_PENDING_FINAL_REVIEW',evidenceKind:'fresh_native',syntheticOnly:false,runId:c?.runId??n.contract.runId,sourceFingerprint:c?.sourceFingerprint??n.contract.sourceFingerprint,checkpoint:c?caseRef(c):ref(OUT+'/auth-provider-binding.json'),proofs:c?[{caseId:c.id,actions:c.actions.map(a=>({id:a.id,role:a.role,url:a.url,status:a.status})),sqlProof:'Independent raw SQL/row snapshots'}]:n.auth.bindings.map(b=>({...b,checkpoint:ref(OLD+'/verification-replay-'+b.role+'.json')})),fullDay137Acceptance:false};});
 return {schemaVersion:2,sourceFingerprint:n.source.sourceFingerprint,sourceEquivalence:ref(OUT+'/source-equivalence.json'),catalog:n.r.v.catalog,runs:[{runId:n.contract.runId,scope:'retained provider15/photo5 only; failed private preserved',sourceFingerprint:n.contract.sourceFingerprint},{runId:n.privateContract.runId,scope:'fresh private13',sourceFingerprint:n.source.sourceFingerprint}],baseline,stateObligations,cleanupKind:'Exact owned multi-run reconciliation; original runner FAIL remains immutable',fullDay137Acceptance:false,finalReviewPending:true};
}
export function validatePacket(packet){
 const catalog=read(packet.catalog.path);verify(packet.catalog);assert.equal(packet.sourceFingerprint,read(OUT+'/source-candidate-9.json').sourceFingerprint);
 for(const [rows,expected,count]of [[packet.baseline,catalog.baseline,325],[packet.stateObligations,catalog.stateObligations,59]]){assert.equal(rows.length,count);assert.equal(new Set(rows.map(c=>c.id)).size,count);assert.deepEqual(rows.map(c=>c.id).sort(),expected.map(c=>c.id).sort());assert(rows.every(c=>c.status==='PASS_ORACLES_PENDING_FINAL_REVIEW'));}
 assert.deepEqual(packet,buildPacket(),'RAW_ORACLE_BINDING');assert.equal(packet.baseline.filter(c=>c.evidenceKind==='fresh_native').length,25);assert.equal(packet.stateObligations.filter(c=>c.evidenceKind==='fresh_native').length,9);
 return {verdict:'PASS_325_CANONICAL_59_STATE_ORACLES_PENDING_FINAL_REVIEW',canonical:325,states:59,multiRun:true,fullDay137Acceptance:false};
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(import.meta.filename)){
 const n=validateRaw();fs.writeFileSync(OUT+'/auth-provider-binding.json',JSON.stringify(n.auth,null,2)+'\n',{flag:'wx'});
 const packet=buildPacket(),acceptance=validatePacket(packet);for(const [name,v]of [['full-day-bindings.json',packet],['acceptance-validation.json',acceptance],['cleanup-provenance-validation.json',{verdict:'PASS_EXACT_OWNED_MULTI_RUN_CLEANUP_NOT_ACCEPTANCE',evidence:cleanupData(),fullDay137Acceptance:false}]])fs.writeFileSync(OUT+'/'+name,JSON.stringify(v,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(acceptance));
}
