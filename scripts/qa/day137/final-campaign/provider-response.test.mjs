import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateProviderResponse,providerFailureDiagnostic} from './provider-response.mjs';
const root=path.resolve(import.meta.dirname,'../../../..');
let validate=validateProviderResponse;
if(process.env.DAY137_PROVIDER_STATUS_COUNTERFACTUAL==='old'){
  const sourcePath=path.join(root,'output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-transport.mjs');
  const source=fs.readFileSync(sourcePath,'utf8');
  const start=source.indexOf('function allowedStatus('),end=source.indexOf('export function providerCleanupInputs',start);
  assert(start>=0&&end>start);
  const controlled="import assert from 'node:assert/strict';\nexport "+source.slice(start,end);
  const hash=b=>createHash('sha256').update(b).digest('hex');
  const output=path.resolve(process.env.DAY137_PROVIDER_STATUS_PROOF);
  assert(output.startsWith(path.join(root,'output-evidence/security/day137')+path.sep));
  fs.writeFileSync(output,JSON.stringify({capturedBeforeImportAt:new Date().toISOString(),pid:process.pid,sourcePath,sourceHash:hash(source),controlledCodeHash:hash(controlled),testHash:hash(fs.readFileSync(import.meta.filename)),scope:'Original frozen status function only; offline protocol counterfactual'},null,2)+'\n',{flag:'wx'});
  validate=(await import('data:text/javascript;base64,'+Buffer.from(controlled).toString('base64'))).allowedStatus;
}
const op={kind:'auth-verify',attempt:2};
const response=(status,body)=>new Response(JSON.stringify(body),{status});
test('403 otp_expired replay returns unchanged original response',async()=>{
  const r=response(403,{code:'otp_expired',message:'Email link is invalid or has expired'});
  await validate(op,r,false);assert.equal(r.status,403);assert.equal((await r.json()).code,'otp_expired');
});
test('legacy400 otp_expired replay remains supported',async()=>{await validate(op,response(400,{error_code:'otp_expired'}),false);});
test('first verification403 is not expected replay',async()=>{await assert.rejects(async()=>validate({...op,attempt:1},response(403,{code:'otp_expired'}),false));});
for(const status of [401,403,429,500])test('unrelated provider status/code rejected '+status,async()=>{
  await assert.rejects(async()=>validate(op,response(status,{code:'unexpected'}),false));
});
test('400 unrelated error cannot masquerade as replay success',async()=>{await assert.rejects(async()=>validate(op,response(400,{code:'validation_failed'}),false));});
test('malformed403 body rejected',async()=>{await assert.rejects(async()=>validate(op,new Response('broken',{status:403}),false));});
test('array403 body rejected',async()=>{await assert.rejects(async()=>validate(op,response(403,[]),false));});
test('redirected200 rejected',async()=>{const r=response(200,{});Object.defineProperty(r,'redirected',{value:true});await assert.rejects(async()=>validate(op,r,false));});
test('normal success and cleanup404 allowed only in declared scope',async()=>{
  await validate({kind:'auth-generate'},response(200,{}),false);
  await validate({kind:'auth-get'},response(404,{}),true);
  await assert.rejects(async()=>validate({kind:'auth-get'},response(404,{}),false));
});
test('failure diagnostic keeps HTTP code but never raw error text',()=>{
  assert.deepEqual(providerFailureDiagnostic(Error('UNEXPECTED_PROVIDER_STATUS'),response(429,{})),{httpStatus:429,reason:'UNEXPECTED_PROVIDER_STATUS'});
  assert.deepEqual(providerFailureDiagnostic(Error('secret-placeholder-only'),null),{httpStatus:null,reason:'BOUNDARY_OR_TRANSPORT_FAILURE'});
});
