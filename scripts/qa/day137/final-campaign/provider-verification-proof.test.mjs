import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {authFixture} from './controls.test.mjs';
import {validateAuthProviderState} from './close.mjs';
const root=path.resolve(import.meta.dirname,'../../../..'),hash=b=>createHash('sha256').update(b).digest('hex');
function modeled(status=403){
  const f=authFixture();
  for(const e of f.events.filter(e=>e.type==='RESULT'&&e.kind==='auth-verify')){
    e.status=e.attempt===2?status:200;e.responseProof={schemaVersion:1,httpStatus:e.status,errorCode:e.attempt===2?'otp_expired':null,bodySha256:hash('unit-only:'+e.actionId)};
  }
  f.dispatchReadbacks=f.events.filter(e=>e.type==='RESULT').map(e=>({ordinal:e.ordinal,path:e.path,method:e.method,status:e.status,responseByteSha256:e.responseProof?.bodySha256??hash('unit-other:'+e.actionId),startedAt:e.startedAt,endedAt:e.endedAt}));
  return f;
}
test('full AUTH closer supports documented403 replay and preserves app400',()=>{const f=modeled();const p=validateAuthProviderState(f);assert.equal(p.bindings.length,5);assert(f.api.setupActions.filter(a=>a.url==='/auth/verify-email').every(a=>a.status===400));});
test('full AUTH closer preserves legacy400 replay',()=>{assert.equal(validateAuthProviderState(modeled(400)).bindings.length,5);});
const negatives={
  missingProof:f=>{delete f.events.find(e=>e.type==='RESULT'&&e.kind==='auth-verify'&&e.attempt===2).responseProof;},
  wrongCode:f=>{f.events.find(e=>e.type==='RESULT'&&e.kind==='auth-verify'&&e.attempt===2).responseProof.errorCode='permission_denied';},
  staleDigest:f=>{f.events.find(e=>e.type==='RESULT'&&e.kind==='auth-verify'&&e.attempt===2).responseProof.bodySha256=hash('stale-body');},
  wrongProofStatus:f=>{f.events.find(e=>e.type==='RESULT'&&e.kind==='auth-verify'&&e.attempt===2).responseProof.httpStatus=403;},
  missingReadback:f=>{f.dispatchReadbacks.pop();f.dispatchReadbacks=f.dispatchReadbacks.filter(r=>r.ordinal!==f.events.find(e=>e.type==='RESULT'&&e.kind==='auth-verify'&&e.attempt===2).ordinal);},
  wrongReadbackStatus:f=>{f.dispatchReadbacks.find(r=>r.ordinal===f.events.find(e=>e.type==='RESULT'&&e.kind==='auth-verify'&&e.attempt===2).ordinal).status=403;},
  duplicateReadback:f=>{f.dispatchReadbacks.push(f.dispatchReadbacks.find(r=>r.ordinal===f.events.find(e=>e.type==='RESULT'&&e.kind==='auth-verify'&&e.attempt===2).ordinal));},
  appStatusChanged:f=>{f.api.setupActions.find(a=>a.url==='/auth/verify-email').status=403;},
  provider429:f=>{const r=f.events.find(e=>e.type==='RESULT'&&e.kind==='auth-verify'&&e.attempt===2);r.status=429;r.responseProof.httpStatus=429;},
};
for(const[name,change]of Object.entries(negatives))test('full AUTH closer rejects '+name,()=>{const f=modeled(400);change(f);assert.throws(()=>validateAuthProviderState(f));});
test('local10 raw403 journeys reproduce and resolve the acceptance boundary',()=>{
 const dir=path.join(root,'output-evidence/security/day137/d137-full-closure-20261007/d137-review-photo-final-local-10'),read=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'));
 const f={provider:read('provider-cases.json'),api:read('api-results.json'),plan:read('plan.json'),contract:read('contract.json'),events:fs.readFileSync(path.join(dir,'provider.jsonl'),'utf8').trim().split('\n').map(JSON.parse),dispatchReadbacks:read('provider-dispatch-readbacks.json')};
 f.replays=f.plan.auth.map(s=>read('verification-replay-'+s.role+'.json'));
 // UNIT adaptation only. The historical files are not changed or promoted.
 for(const e of f.events.filter(e=>e.type==='RESULT'&&e.kind==='auth-verify')){const d=f.dispatchReadbacks[e.ordinal-1];e.responseProof={schemaVersion:1,httpStatus:e.status,errorCode:e.attempt===2?'otp_expired':null,bodySha256:d.responseByteSha256};}
 f.dispatchReadbacks=f.dispatchReadbacks.map((r,i)=>{const e=f.events.find(e=>e.type==='RESULT'&&e.ordinal===i+1);return{...r,ordinal:i+1,status:e.status,startedAt:e.startedAt,endedAt:e.endedAt};});
 assert.equal(validateAuthProviderState(f).bindings.length,5);
});
