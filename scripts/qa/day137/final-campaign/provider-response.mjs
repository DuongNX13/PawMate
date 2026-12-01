import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Provider protocol is distinct from PawMate's public API400 response.
// Never rewrite a provider status or treat arbitrary403/429/5xx as token expiry.
async function validateExpiredReplay(response) {
  const text=await response.clone().text();
  let body;try{body=JSON.parse(text);}catch{throw Error('REPLAY_RESPONSE_NOT_JSON');}
  assert(body&&typeof body==='object'&&!Array.isArray(body),'REPLAY_ERROR_OBJECT');
  assert.equal(body.error_code??body.code,'otp_expired','REPLAY_ERROR_CODE');
  return {schemaVersion:1,httpStatus:response.status,errorCode:'otp_expired',bodySha256:createHash('sha256').update(text).digest('hex')};
}

export async function validateProviderResponse(op,response,cleanup) {
  assert(response instanceof Response&&!response.redirected,'HTTP_RESPONSE');
  if(response.ok){
    if(op.kind!=='auth-verify')return null;
    return {schemaVersion:1,httpStatus:response.status,errorCode:null,bodySha256:createHash('sha256').update(Buffer.from(await response.clone().arrayBuffer())).digest('hex')};
  }
  if(op.kind==='auth-verify'&&op.attempt===2&&[400,403].includes(response.status)) {
    return validateExpiredReplay(response);
  }
  if(cleanup&&op.kind==='auth-get'&&response.status===404)return;
  throw Error('UNEXPECTED_PROVIDER_STATUS');
}

// The observer records the response separately from the transport journal.
// Both must refer to the exact verification call, never a reused hash alone.
export function validateVerificationEvidence(result,readback,attempt){
  const p=result.responseProof;assert(p&&readback,'AUTH_PROVIDER_RESPONSE_PROOF');
  assert.equal(p.schemaVersion,1);assert.equal(p.httpStatus,result.status);
  assert.match(p.bodySha256,/^[a-f0-9]{64}$/);
  for(const[key,value]of Object.entries({ordinal:result.ordinal,path:'/auth/v1/verify',method:'POST',status:result.status,responseByteSha256:p.bodySha256}))assert.equal(readback[key],value,'AUTH_PROVIDER_READBACK_'+key);
  const start=Date.parse(readback.startedAt),end=Date.parse(readback.endedAt);
  assert(Number.isFinite(start)&&Number.isFinite(end)&&start<=end&&start>=Date.parse(result.startedAt)&&end<=Date.parse(result.endedAt),'AUTH_PROVIDER_RESPONSE_WINDOW');
  if(attempt===1){assert.equal(result.status,200);assert.equal(p.errorCode,null);}
  else{assert.equal(attempt,2);assert([400,403].includes(result.status),'AUTH_PROVIDER_REPLAY_STATUS');assert.equal(p.errorCode,'otp_expired','AUTH_PROVIDER_REPLAY_CODE');}
  return true;
}

export function providerFailureDiagnostic(error,response) {
  const allowed=new Set(['HTTP_RESPONSE','REPLAY_RESPONSE_NOT_JSON','REPLAY_ERROR_OBJECT','REPLAY_ERROR_CODE','UNEXPECTED_PROVIDER_STATUS']);
  const message=String(error?.message??'').split('\n')[0];
  return {httpStatus:response instanceof Response?response.status:null,reason:allowed.has(message)?message:'BOUNDARY_OR_TRANSPORT_FAILURE'};
}
