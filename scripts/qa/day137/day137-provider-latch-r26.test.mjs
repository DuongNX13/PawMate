import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanupOwnedProviderFixtures } from '../../../backend/scripts/day137-provider-cleanup-r26.mjs';

// Execute only the exact test-only fetch wrapper, not producer startup/SQL/API.
const root=path.resolve(import.meta.dirname,'../../..');
const file=process.env.DAY137_LATCH_SOURCE ?? path.join(root,'backend/scripts/day137-final-provider-proof-r26.ts');
const raw=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n');
const from=raw.indexOf('globalThis.fetch = async '),to=raw.indexOf('\nconst cloud = createClient',from);
assert(from>=0 && to>from,'EXACT_FETCH_WRAPPER_REQUIRED');
const block=raw.slice(from,to).replaceAll(': any','').replaceAll(': URL','').replaceAll(': string','');

function wrapper({failAt,mode=true,status=200}={}){
  const calls={guard:0,persist:0,claim:0,transport:0,writes:0};
  const error=new Error('SYNTHETIC_BOUNDARY_'+failAt),journal=[],scope={};
  let remainingFailure=failAt;
  const step=name=>{calls[name]++;if(remainingFailure===name){remainingFailure=null;throw error;}};
  const parameters=['globalThis','guard','persistOwned','claimRequest','envelope','cleanupMode','journal','write','originalFetch','safeError','hash','cleanupBoundaryFailure','runId'];
  const construct=new Function(...parameters,block+'\nreturn { fetch: globalThis.fetch, fatalCheck:()=>{if(cleanupBoundaryFailure)throw cleanupBoundaryFailure}, setCleanup:()=>{cleanupMode=true} };');
  const sut=construct(scope,{check:()=>{step('guard');return 'synthetic_owned_delete';}},()=>step('persist'),()=>step('claim'),'synthetic-envelope',mode,journal,()=>calls.writes++,async()=>{calls.transport++;return new Response('{}',{status});},String,()=> 'synthetic-byte-hash',undefined,'synthetic-latch-r26');
  return {sut,calls,error,journal};
}

for(const failAt of ['guard','persist','claim'])test('actual wrapper retains fatal '+failAt+' even if SDK masks it',async()=>{
  const x=wrapper({failAt});
  await assert.rejects(x.sut.fetch('https://synthetic.invalid/auth/v1/admin/users/owned',{method:'DELETE'}),e=>e===x.error);
  assert.throws(x.sut.fatalCheck,e=>e===x.error);
  assert.equal(x.calls.transport,0);assert.equal(x.journal.length,0);
  await assert.rejects(x.sut.fetch('https://synthetic.invalid/auth/v1/admin/users/owned',{method:'DELETE'}),e=>e===x.error);
  assert.equal(x.calls.guard,1,'NO_DISPATCH_AFTER_FATAL_LATCH');
});

test('ordinary exhaustion does not revoke the separate cleanup reserve',async()=>{
  const x=wrapper({failAt:'claim',mode:false});
  await assert.rejects(x.sut.fetch('https://synthetic.invalid/auth/v1/admin/users/owned',{method:'POST'}));
  assert.doesNotThrow(x.sut.fatalCheck);x.sut.setCleanup();
  assert.equal((await x.sut.fetch('https://synthetic.invalid/auth/v1/admin/users/owned',{method:'DELETE'})).status,200);
  assert.equal(x.calls.transport,1);assert.equal(x.journal.length,1);assert.equal(x.journal[0].cleanup,true);
});

test('provider HTTP503 is not a guard failure and does not latch authority',async()=>{
  const x=wrapper({status:503});const r=await x.sut.fetch('https://synthetic.invalid/auth/v1/admin/users/owned',{method:'DELETE'});
  assert.equal(r.status,503);assert.doesNotThrow(x.sut.fatalCheck);assert.equal(x.calls.transport,1);
});

test('actual wrapper plus cleanup helper halt on SDK-converted fatal error',async()=>{
  const x=wrapper({failAt:'claim'}),ids=['00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'];
  let sdkCalls=0;
  const cloud={auth:{admin:{deleteUser:async id=>{
    sdkCalls++;try{await x.sut.fetch('https://synthetic.invalid/auth/v1/admin/users/'+id,{method:'DELETE'});return {error:null};}
    catch(e){return {error:Object.assign(new Error('SYNTHETIC_SDK_WRAPPER'),{__isAuthError:true,status:503,cause:e})};}
  },getUserById:async()=>{throw new Error('READBACK_MUST_NOT_RUN');}}}};
  const result=await cleanupOwnedProviderFixtures({runId:'synthetic-latch-r26',guard:{authIds:new Set(ids),attemptedEmails:new Set(['one','two']),objects:new Map()},cloud,buckets:['staging','public'],journal:x.journal,write:()=>{},safeError:String,fatalCheck:x.sut.fatalCheck});
  assert.equal(result.verdict,'BLOCKED');assert.equal(result.halted,true);assert.equal(sdkCalls,1);
  assert.equal(x.calls.transport,0);assert(result.errors[0].error.includes('SYNTHETIC_BOUNDARY_claim'));
});
