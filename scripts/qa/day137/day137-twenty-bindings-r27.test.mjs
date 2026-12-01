import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { positiveFixture } from './day137-final-provider-oracle-r24.test.mjs';
import { photoFixture } from './day137-review-photo-oracle-r27.test.mjs';
import { cli, validateTwentyBindings, TWENTY_IDS } from './day137-twenty-bindings-r27.mjs';

// Immutable-byte synthetic controls. These cannot be promoted as device/provider proof.
export function fullFixture(mutate = () => {}) {
  const artifacts=new Map(),put=(p,v)=>artifacts.set(p,Buffer.from(typeof v==='string'?v:JSON.stringify(v)));
  const ref=p=>({path:p,bytes:artifacts.get(p).length,sha256:createHash('sha256').update(artifacts.get(p)).digest('hex')});
  const paths={source:'synthetic/source.json',gate:'synthetic/gate.json',queue:'synthetic/queue.json',preparation:'synthetic/preparation.json'};
  put('synthetic/basis.ts','synthetic original requirements');put('synthetic/provider.ts','synthetic producer');put('synthetic/photo.ts','synthetic producer photo');
  const source={sourceFingerprint:'a'.repeat(64),files:['synthetic/basis.ts','synthetic/provider.ts','synthetic/photo.ts'].map(ref)};
  const p=positiveFixture(),photo=photoFixture();
  const identity={runId:'d137-final-provider-synthetic-r26',sourceFingerprint:source.sourceFingerprint,producerHash:ref('synthetic/provider.ts').sha256};
  Object.assign(p,identity);
  for(const c of p.cases){Object.assign(c,identity);if(c.native.mediaRow){c.native.sqlTimestampContext={timezone:'UTC',columns:{'media_assets.created_at':'timestamp without time zone','media_upload_sessions.upload_expires_at':'timestamp without time zone'}};c.native.mediaRow.created_at=c.native.mediaRow.created_at.slice(0,-1);c.native.uploadSession.upload_expires_at=c.native.uploadSession.upload_expires_at.slice(0,-1);}}
  photo.packet.producerHash=ref('synthetic/photo.ts').sha256;photo.journal.producerHash=photo.packet.producerHash;
  for(const c of photo.packet.cases)c.producerHash=photo.packet.producerHash;
  const rows=TWENTY_IDS.map(id=>{const [group,role]=id.slice(5).split('-');return{id,role,method:'POST',path:group==='C011'?'/auth/verify-email':group==='C053'?'/media/uploads':group==='C054'?'/media/uploads/:id/complete':'/vets/:id/reviews/photos',declaredExpectedStatus:group==='C011'?200:group==='C060'?(role==='anonymous'?401:201):group==='C053'?(role==='anonymous'?401:201):(role==='anonymous'?401:role==='owner_adopter'?200:404),basis:[{...ref('synthetic/basis.ts'),line:1}]};});
  const data={source,p,photo,rows};mutate(data);
  put(paths.source,source);put(paths.gate,{source_fingerprint:source.sourceFingerprint,source_files_unchanged:source.files.length,canonical_bindings:{accepted:305,required:325,remaining:20},exit_gate_passed:false,full_day137_acceptance:false,quality:{complexity:'FAIL',coverage_policy:'LOCKED_ALL_FOUR_80'}});
  put(paths.queue,{sourceFingerprint:source.sourceFingerprint,canonicalAccepted:305,canonicalRequired:325,rows});
  put(paths.preparation,{contractId:'d137-complete20-r27',startedAt:'2026-10-05T10:59:00Z',absoluteDeadline:'2026-10-07T12:29:00Z',proposedCloudCallsMax:55,proposedLocalApiCallsMax:120,fullDay137Acceptance:false});
  const lanes={provider:{control:'output-evidence/security/day137/synthetic-provider-control-r27',record:'output-evidence/security/day137/synthetic-provider-r27'},photo:{control:'output-evidence/security/day137/synthetic-photo-control-r27',record:'output-evidence/security/day137/synthetic-photo-r27'}};
  for(const[kind,lane]of Object.entries(lanes)){
    const packet=kind==='provider'?p:photo.packet,producer=ref(kind==='provider'?'synthetic/provider.ts':'synthetic/photo.ts');
    const start=kind==='provider'?'2026-10-05T10:59:00Z':'2026-10-07T11:59:00Z',closed=kind==='provider'?'2026-10-05T11:15:00Z':'2026-10-07T12:10:00Z';
    const ids=kind==='provider'?TWENTY_IDS.slice(0,15):TWENTY_IDS.slice(15);
    const approvalPath=lane.control+'/approval.json';put(approvalPath,{kind:'direct-human-exact-scope',contractId:kind==='provider'?'d137-final-provider-r26':'d137-review-photo-r27',runId:packet.runId});
    const envelope={runId:packet.runId,contractId:kind==='provider'?'d137-final-provider-r26':'d137-review-photo-r27',authorityStatus:'APPROVED_EXACT_SCOPE',authorityApproval:ref(approvalPath),sourceFingerprint:source.sourceFingerprint,runtimeMinutesMax:kind==='provider'?60:30,cloudCallsMax:kind==='provider'?45:10,runtimeCallsMax:kind==='provider'?80:40,cloudCleanupReserve:kind==='provider'?13:2,modelEvaluationCallsMax:0,fullDay137Acceptance:false};
    put(lane.control+'/envelope.json',envelope);
    put(lane.control+'/request-budget.json',{runId:packet.runId,envelopeId:envelope.contractId,envelopeSha256:ref(lane.control+'/envelope.json').sha256,startedAt:start,deadlineMs:Date.parse(start)+envelope.runtimeMinutesMax*60000,closedAt:closed,closure:'ACCEPTED_SCOPED_BASELINES',newRequestsAllowed:false,cloud:kind==='provider'?45:10,runtime:kind==='provider'?24:9,cleanup:kind==='provider'?13:2,total:kind==='provider'?69:19});
    const journal=kind==='provider'?Array.from({length:45},(_,i)=>({ordinal:i+1,cleanup:i>=32,headersRedacted:true,startedAt:'2026-10-05T11:00:00Z',endedAt:'2026-10-05T11:00:00Z'})):photo.journal;
    const bindings=packet.cases.map((c,i)=>{
      const row=rows.find(r=>r.id===ids[i]),checkpoint=lane.record+'/'+c.id+'.json';
      put(checkpoint,c);c.checkpointRef=ref(checkpoint);
      return{canonicalRequirementId:ids[i],caseId:c.id,runId:packet.runId,role:row.role,method:row.method,path:row.path,expectedStatus:row.declaredExpectedStatus,checkpoint:c.checkpointRef,source:row.basis,finalSourceFingerprint:source.sourceFingerprint};
    });
    put(lane.record+'/state-results.json',packet);put(lane.record+'/fixture.json',kind==='provider'?{runId:packet.runId}:photo.fixture);put(lane.record+'/provider-journal.json',journal);
    put(lane.control+'/canonical-bindings.json',{sourceFingerprint:source.sourceFingerprint,newBindings:ids.length,bindings,fullDay137Acceptance:false});
    put(lane.control+'/acceptance-validation.json',{verdict:kind==='provider'?'PASS_FIFTEEN_NATIVE_PROVIDER_BASELINES':'PASS_FIVE_SCOPED_NATIVE_REVIEW_PHOTO_CASES',sourceFingerprint:source.sourceFingerprint,runId:packet.runId,nativeCases:ids.length,producer,packet:ref(lane.record+'/state-results.json'),fullDay137Acceptance:false});
    put(lane.control+'/cleanup-provenance-validation.json',{verdict:'PASS_EXACT_OWNED_CLEANUP_AND_PROVENANCE',sourceFingerprint:source.sourceFingerprint,sourceFiles:source.files.length,fixtureRows:0,redisKeys:0,...(kind==='provider'?{authRemaining:0,objectRemaining:0}:{remainingOwnedPrefixEntries:0}),fullDay137Acceptance:false});
    const files=[...artifacts.keys()].filter(p=>p.startsWith(lane.control+'/')||p.startsWith(lane.record+'/')||p===producer.path).map(ref);
    const manifestPath=lane.control+'/evidence-manifest.json';put(manifestPath,{sourceFingerprint:source.sourceFingerprint,fileCount:files.length,files});
    put(lane.control+'/freeze-validation.json',{verdict:'PASS_STABLE_SECOND_HASH_READ',frozenAt:closed,manifest:ref(manifestPath),fullDay137Acceptance:false});
  }
  return {artifacts,...lanes,paths};
}
test('valid positive exact20 with dynamic source inventory, no whole-Day promotion',()=>{
  const result=validateTwentyBindings(fullFixture());assert.equal(result.newBindings,20);assert.equal(result.sourceFilesVerified,3);assert.equal(result.fullDay137Acceptance,false);
});
for(const[name,mutate]of[
  ['wrong role',x=>x.photo.packet.cases[1].actions[0].role='outsider'],
  ['old R23 packet',x=>x.photo.packet.cases[1].id='D137-R23-photo-owner_adopter'],
  ['wrong photo bytes',x=>x.photo.packet.cases[1].native.remoteByteSha256='0'.repeat(64)],
  ['SQL write on denied case',x=>x.p.cases[5].sqlAfter.users.count=1],
  ['producer mismatch',x=>x.photo.packet.cases[1].producerHash='wrong'],
  ['duplicate role',x=>x.photo.packet.cases[4].actions[0].role='shelter_A'],
  ['unbound source basis',x=>x.rows[0].basis[0].sha256='0'.repeat(64)],
])test('rejects validly hashed '+name,()=>{assert.throws(()=>validateTwentyBindings(fullFixture(mutate)));});
test('stale/hash-mutated source rejected even when all case labels say PASS',()=>{
  const x=fullFixture();x.artifacts.set('synthetic/basis.ts',Buffer.from('changed'));assert.throws(()=>validateTwentyBindings(x),/ARTIFACT_HASH_DRIFT/);
});
test('missing frozen checkpoint rejected',()=>{
  const x=fullFixture();const p=JSON.parse(x.artifacts.get(x.photo.record+'/state-results.json'));x.artifacts.delete(p.cases[1].checkpointRef.path);assert.throws(()=>validateTwentyBindings(x),/MISSING_ARTIFACT/);
});

function counts(x, accepted, required=325, remaining=required-accepted) {
  const gate=JSON.parse(x.artifacts.get(x.paths.gate));
  gate.canonical_bindings={accepted,required,remaining};
  x.artifacts.set(x.paths.gate,Buffer.from(JSON.stringify(gate)));
  const queue=JSON.parse(x.artifacts.get(x.paths.queue));
  queue.canonicalAccepted=accepted;queue.canonicalRequired=required;
  x.artifacts.set(x.paths.queue,Buffer.from(JSON.stringify(queue)));
  return x;
}
function cliFixture(action) {
  const x=fullFixture(),root=fs.mkdtempSync(path.join(os.tmpdir(),'d137-binder-cli-'));
  for(const[p,bytes]of x.artifacts){const dest=path.join(root,p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes);}
  const out='output-evidence/security/day137/synthetic-campaign-r27';
  const plan={root,out,source:x.paths.source,gate:x.paths.gate,queue:x.paths.queue,parentPath:path.join(root,x.paths.preparation),lanes:[x.provider,x.photo]};
  const argv=['--provider-control',x.provider.control,'--provider-record',x.provider.record,'--photo-control',x.photo.control,'--photo-record',x.photo.record,
    ...Object.entries(x.paths).flatMap(([key,value])=>['--'+key,value]),'--out',out];
  try{return action({root,argv,plan});}finally{fs.rmSync(root,{recursive:true,force:true});}
}
test('fresh300 accepted plus exact20 yields320, preserving the five private pending',()=>{
  const result=validateTwentyBindings(counts(fullFixture(),300));
  assert.equal(result.previousAccepted,300);assert.equal(result.explicitBaselineBound,320);
  assert.equal(result.baselineRequired,325);assert.equal(result.pendingBindings,5);
  assert.equal(result.fullDay137Acceptance,false);
});
test('binder CLI returns the published validated result to its orchestrator',()=>cliFixture(({root,argv,plan})=>{
  const result=cli(argv,{root});
  assert.equal(result?.verdict,'PASS_EXACT_TWENTY_CANONICAL_BINDINGS_ONLY');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root,plan.out,'twenty-bindings-validation.json'),'utf8')),result);
}));
test('actual campaign binder call uses the compatible flat owned directory',()=>cliFixture(({root,plan})=>{
  // Execute the actual production call expression without starting either lane.
  const source=fs.readFileSync(new URL('./day137-twenty-campaign.mjs',import.meta.url),'utf8');
  const match=source.match(/const bind=\(\)=>bindTwenty\((\[[\s\S]*?\])(?:,\s*\{root\})?\);/);
  assert(match,'ACTUAL_CAMPAIGN_BIND_EXPRESSION_REQUIRED');
  const argv=Function('plan','path','root','return '+match[1])(plan,path,root);
  const result=cli(argv,{root});assert.equal(result?.newBindings,20);
  assert(fs.existsSync(path.join(root,plan.out,'twenty-bindings-validation.json')));
}));
for(const[name,accepted,required,remaining]of[
  ['denominator changed',300,320,20],['accepted greater than available',306,325,19],
  ['remaining inconsistency',300,325,20],['noninteger acceptance',300.5,325,24.5],
])test('count contract refuses '+name,()=>assert.throws(()=>validateTwentyBindings(counts(fullFixture(),accepted,required,remaining))));
test('gate and queue counts must agree before publishing',()=>{
  const x=counts(fullFixture(),300),q=JSON.parse(x.artifacts.get(x.paths.queue));q.canonicalAccepted=305;
  x.artifacts.set(x.paths.queue,Buffer.from(JSON.stringify(q)));
  assert.throws(()=>validateTwentyBindings(x));
});
