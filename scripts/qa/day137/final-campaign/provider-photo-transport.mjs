import {validateProviderResponse,providerFailureDiagnostic} from './provider-response.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {loadContract} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/combined-guard.mjs';
import {digest,verifyProviderPhotoPlan} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-plan.mjs';
import {inspectRequest,createProviderPhotoBoundary} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-boundary.mjs';

function ownedPath(root,p){
  assert(typeof p==='string'&&p.startsWith('output-evidence/security/day137/')&&!p.includes('\\')&&!p.split('/').some(s=>!s||s==='.'||s==='..'),'EVIDENCE_PATH');
  const out=path.resolve(root,p);for(let c=out;c!==path.resolve(root);c=path.dirname(c))if(fs.existsSync(c))assert(!fs.lstatSync(c).isSymbolicLink(),'SYMLINK_EVIDENCE');return out;
}
function lockedPlan(options,guard,planPath,lane){
  const {c}=loadContract(options);assert.equal(c.runId,guard.runId);assert.equal(c.syntheticOnly,guard.syntheticOnly);assert.deepEqual(c.owned,guard.owned);
  const p=ownedPath(options.root,planPath),b=fs.readFileSync(p),ref={path:planPath,bytes:b.length,sha256:digest(b)};
  const harness=JSON.parse(fs.readFileSync(path.join(options.root,c.harnessManifest.path),'utf8'));
  assert(harness.files.some(x=>JSON.stringify(x)===JSON.stringify(ref)),'PLAN_NOT_FROZEN_IN_HARNESS');
  for(const name of ['provider-photo-transport.mjs','provider-response.mjs']){
    const helper=path.relative(options.root,path.join(import.meta.dirname,name)).replaceAll('\\','/'),bytes=fs.readFileSync(path.join(options.root,helper));
    assert(harness.files.some(x=>x.path===helper&&x.bytes===bytes.length&&x.sha256===digest(bytes)),'TRANSPORT_SELF_IDENTITY');
  }
  const plan=JSON.parse(b);verifyProviderPhotoPlan(plan,guard);assert.equal(guard.snapshot().active,lane,'ACTIVE_LANE_BEFORE_TRANSPORT');return plan;
}
export function providerCleanupInputs(transport,plan){
  const owned=transport.ownership();
  const guard={authIds:new Set(owned.auth.map(x=>x.remoteId)),attemptedEmails:new Set(owned.attemptedAuthSlots.map(id=>{const s=plan.auth.find(x=>x.id===id);assert(s,'CLEANUP_AUTH_SLOT');return s.email;})),objects:new Map(owned.providerObjects.map(x=>[x.key,x.bucket]))};
  const mapped=()=>transport.journal().map(j=>({...j,cleanup:j.phase==='cleanup',operation:j.kind==='delete'?'owned_object_delete':j.kind}));
  // Frozen R26 cleanup uses Array.isArray, some() and length. Keep those reads
  // live without exposing the mutable transport rows or a stale length32.
  const journal=new Proxy([],{get(_target,key){if(key==='length')return transport.journal().length;if(key==='some')return predicate=>mapped().some(predicate);throw Error('LEGACY_JOURNAL_READ_NOT_SUPPORTED');},set(){throw Error('READ_ONLY_JOURNAL');}});
  return {guard,journal};
}
export function createProviderPhotoTransport({guard,contractOptions,planPath,journalPath,lane,dispatch,timeoutMs=15000}){
  assert(typeof dispatch==='function');assert(Number.isInteger(timeoutMs)&&timeoutMs>0&&timeoutMs<=15000);
  const plan=lockedPlan(contractOptions,guard,planPath,lane),boundary=createProviderPhotoBoundary({plan,lane});
  const output=ownedPath(contractOptions.root,journalPath);fs.mkdirSync(path.dirname(output),{recursive:true});
  let fd=fs.openSync(output,'wx'),phase='ordinary',ordinal=0,terminal=false,failed=false;const rows=[];
  function append(data){assert(fd!==null,'JOURNAL_CLOSED');fs.writeSync(fd,JSON.stringify({runId:guard.runId,lane,syntheticOnly:guard.syntheticOnly,...data})+'\n');fs.fsyncSync(fd);}
  append({type:'TRANSPORT_START',at:new Date().toISOString(),planSha256:digest(JSON.stringify(plan)),nativeAcceptance:false});
  async function fetch(input,init={}){
    assert(!terminal,'TRANSPORT_CLOSED');let claim,row,response;
    try{
      const op=boundary.check(input,init);ordinal++;
      claim=guard.claim({lane,kind:'cloud',phase,actionId:lane+'-parent-sdk-'+ordinal});
      row={...op,ordinal,actionId:claim.actionId,method:inspectRequest(input,init).method,phase,startedAt:new Date(claim.at).toISOString()};
      // Dynamic photo ownership is durable here, before the network call. An
      // ambiguous transport failure must still be cleaned by this exact key.
      append({type:'PREPARED',...row});rows.push(row);
      const r=await dispatch(input,{...init,redirect:'error',signal:AbortSignal.timeout(timeoutMs)});response=r;const responseProof=await validateProviderResponse(op,r,phase==='cleanup');
      if(responseProof)row.responseProof=responseProof;
      if(r.ok&&['auth-generate','ticket'].includes(op.kind)){
        const binding=boundary.response(op,await r.clone().json());if(binding)append({type:'RESPONSE_BINDING',actionId:claim.actionId,...binding,at:new Date().toISOString()});
      }
      row.status=r.status;row.endedAt=new Date().toISOString();append({type:'RESULT',...row});guard.settle(claim.actionId,r.status);claim=null;return r;
    }catch(error){
      failed=true;const diagnostic=providerFailureDiagnostic(error,response);
      if(claim)guard.settle(claim.actionId,response?.status??0);guard.fail('PROVIDER_PHOTO_BOUNDARY_FAILURE');
      if(row){row.status=0;row.failure='BOUNDARY_OR_TRANSPORT_FAILURE';row.endedAt=new Date().toISOString();append({type:'FAILURE',...row,ownership:boundary.ownership(),diagnostic});}
      else append({type:'REJECTION',phase,at:new Date().toISOString(),code:'PRE_DISPATCH_BOUNDARY_OR_GUARD_REJECTED',ownership:boundary.ownership(),diagnostic});
      throw Error('PROVIDER_PHOTO_BOUNDARY_FAILURE');
    }
  }
  return {fetch,plan,fatalCheck(){assert(!failed,'PROVIDER_TRANSPORT_FAILED');},ownership:boundary.ownership,journal:()=>structuredClone(rows),cleanup(){phase='cleanup';boundary.cleanup();append({type:'CLEANUP_START',at:new Date().toISOString(),ownership:boundary.ownership()});},
    close(){assert(!terminal);append({type:'TRANSPORT_END',at:new Date().toISOString(),ownership:boundary.ownership()});fs.closeSync(fd);fd=null;terminal=true;}};
}
