// Test-only dispatch selection. Native activation stays in the frozen guard.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createProviderPhotoSyntheticDispatch} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-local-fixture.mjs';
import {createSyntheticProvider} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/private-local-fixture.mjs';
import {ORIGIN} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-plan.mjs';

export function createCampaignDispatch({mode,guard,plan,nativeFetch}) {
  assert(['synthetic','native'].includes(mode),'EXPLICIT_DISPATCH_MODE');
  assert.equal(guard.syntheticOnly,mode==='synthetic','DISPATCH_GUARD_MODE');
  assert.equal(plan.runId,guard.runId,'DISPATCH_RUN');
  assert.equal(plan.origin,ORIGIN,'DISPATCH_PROJECT');
  if(mode==='synthetic') {
    const api=createProviderPhotoSyntheticDispatch(plan),privateProvider=createSyntheticProvider();
    // Synthetic protocol fixture: exercise the documented provider403, not
    // PawMate's separate API400. Native responses are never rewritten.
    const protocolDispatch=async(input,init)=>{
      const response=await api.dispatch(input,init);
      if(new URL(String(input)).pathname==='/auth/v1/verify'&&response.status===400){
        const body=await response.clone().json();
        if(body.error_code==='otp_expired')return new Response(JSON.stringify({code:'otp_expired',message:'Email link is invalid or has expired'}),{status:403,headers:{'content-type':'application/json'}});
      }
      return response;
    };
    return {mode,api:protocolDispatch,private:privateProvider.dispatch,readback:()=>({api:api.readback(),private:privateProvider.readback()})};
  }
  assert.equal(typeof nativeFetch,'function','CAPTURED_NATIVE_FETCH_REQUIRED');
  const checked=async(input,init)=> {
    const u=new URL(String(input));
    assert.equal(u.origin,ORIGIN,'DISPATCH_ORIGIN');
    assert.equal(init.redirect,'error','NO_NATIVE_REDIRECT');
    assert(init.signal,'BOUNDED_NATIVE_REQUEST');
    return nativeFetch(input,init);
  };
  return {mode,api:checked,private:checked,readback:()=>null};
}

export function finishLane(x,lane) {
  const native=!x.guard.syntheticOnly;
  const cleanup=x.read(lane==='provider'?'provider-cleanup.json':'photo-cleanup.json');
  if(lane==='provider') assert.equal(cleanup.verdict,'PASS_EXACT_OWNED_CLEANUP');
  else assert.deepEqual(cleanup.errors,[]);
  const data=x.read(lane+'-data-cleanup.json');
  assert.equal(data.remainingRows,0);assert.equal(data.redisRemaining,0);
  assert(Object.values(data.sqlAfter).every(t=>t.count===0),'SQL_CLEANUP');
  assert.equal(x.dispatchMode,native?'native':'synthetic');
  const common={campaignRunId:x.plan.runId,sourceFingerprint:x.contract.sourceFingerprint,harnessFingerprint:x.contract.harnessFingerprint,syntheticOnly:!native,fullDay137Acceptance:false};
  const acceptance=lane==='provider'?'PASS_FIFTEEN_NATIVE_PROVIDER_BASELINES':'PASS_FIVE_SCOPED_NATIVE_REVIEW_PHOTO_CASES';
  const casePacket=x.ref(lane+'-cases.json');
  const journal=x.ref(lane+'.jsonl');
  x.write(lane+'-lane-acceptance.json',{...common,verdict:native?acceptance:'PASS_LOCAL_LANE_NOT_NATIVE',casePacket,journal,oracle:x.ref(lane+'-oracle.json')});
  x.write(lane+'-lane-cleanup.json',{...common,verdict:'PASS_EXACT_OWNED_CLEANUP_AND_PROVENANCE',providerCleanup:x.ref(lane+'-cleanup.json'),localCleanup:x.ref(lane+'-data-cleanup.json')});
  x.guard.completeLane(lane,{acceptance:'PASS',cleanup:'PASS',...(native?{acceptanceRef:x.ref(lane+'-lane-acceptance.json'),cleanupRef:x.ref(lane+'-lane-cleanup.json')}: {})});
}

export function bindApiRuntime(x,producerPath) {
  x.read=n=>JSON.parse(fs.readFileSync(path.join(x.out,n),'utf8'));
  x.save=()=>x.write('api-results.json',{runId:x.plan.runId,sourceFingerprint:x.contract.sourceFingerprint,harnessFingerprint:x.contract.harnessFingerprint,producerHash:x.producerHash,cases:x.cases,setupActions:x.setupActions,apiCount:x.apiCount,syntheticOnly:x.guard.syntheticOnly,cloudCalls:x.guard.syntheticOnly?0:Object.values(x.transports??{}).reduce((n,t)=>n+t.journal().length,0),fullDay137Acceptance:false});
  assert(fs.existsSync(producerPath),'RECIPE_SOURCE_REQUIRED');
}
