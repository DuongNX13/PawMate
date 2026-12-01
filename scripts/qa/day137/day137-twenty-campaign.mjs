import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { loadEnvelope as loadProvider, artifact, verifyReference } from './day137-provider-budget-r26.mjs';
import { loadEnvelope as loadPhoto } from '../../../backend/scripts/day137-review-photo-budget-r27.mjs';
import { runCommand } from './day137-local-command.mjs';
import { cli as bindTwenty, validateCampaignOutput } from './day137-twenty-bindings-r27.mjs';

const ROOT=path.resolve(import.meta.dirname,'../../..');
const SHELL='C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
const within=(a,b)=>a===b||a.startsWith(b+path.sep);
export function validateCampaignPlan({root=ROOT,parentPath,providerEnvelope,photoEnvelope,out,source,gate,queue,now=Date.now()}){
  // Loading both lanes validates authority/source/refs before mkdir, a clock,
  // a credential preflight, any child process, or any provider traffic.
  const provider=loadProvider(providerEnvelope,root),photo=loadPhoto(photoEnvelope,root);
  const parentRef=artifact(root,path.relative(root,parentPath).replaceAll('\\','/'));
  assert.deepEqual(provider.contract.parentContract,parentRef,'PROVIDER_PARENT_IDENTITY');
  assert.deepEqual(photo.contract.parentContract,parentRef,'PHOTO_PARENT_IDENTITY');
  const parent=provider.parent;assert.deepEqual(parent,photo.parent,'PARENT_DRIFT');
  assert.equal(parent.contractId,'d137-complete20-r27');assert.equal(parent.fullDay137Acceptance,false);
  assert(now>=Date.parse(parent.startedAt)&&now<Date.parse(parent.absoluteDeadline)-900000,'PARENT_CLEANUP_RESERVE');
  assert.deepEqual(provider.contract.sourceManifest,photo.contract.sourceManifest,'SOURCE_MANIFEST_MISMATCH');
  assert.equal(provider.contract.sourceManifest.path,source);
  assert.notEqual(provider.contract.runId,photo.contract.runId,'RUN_COLLISION');
  assert.equal(provider.contract.cloudCallsMax+photo.contract.cloudCallsMax,55);
  assert.equal(parent.proposedCloudCallsMax,55,'TWENTY_ONLY_CLOUD_CAP');
  assert.equal(parent.proposedLocalApiCallsMax,120,'TWENTY_ONLY_RUNTIME_CAP');
  assert.equal(provider.contract.runtimeCallsMax+photo.contract.runtimeCallsMax,120);
  assert.equal(provider.contract.maximumOwnedAuthAccounts+photo.contract.maximumOwnedAuthAccounts,5);
  assert.equal(provider.contract.maximumOwnedStorageObjects+photo.contract.maximumOwnedStorageObjects,6);
  assert.equal(parent.maximumOwnedAuthAccounts,5);assert.equal(parent.maximumOwnedStorageObjects,6);
  validateCampaignOutput(out);
  const output=path.resolve(root,out),prefix=path.resolve(root,'output-evidence/security/day137');
  assert(within(output,prefix)&&output!==prefix,'UNSAFE_OUTPUT');assert(!fs.existsSync(output),'FRESH_OUTPUT_REQUIRED');
  const lanes=[['provider',provider,providerEnvelope],['photo',photo,photoEnvelope]].map(([kind,loaded,envelope])=>({
    kind,runId:loaded.contract.runId,envelope,authority:path.resolve(root,loaded.contract.authorityApproval.path),
    control:path.relative(root,path.dirname(envelope)).replaceAll('\\','/'),record:'output-evidence/security/day137/'+loaded.contract.runId,
  }));
  const directories=lanes.flatMap(l=>[path.resolve(root,l.control),path.resolve(root,l.record)]);
  for(let i=0;i<directories.length;i++)for(let j=i+1;j<directories.length;j++)assert(!within(directories[i],directories[j])&&!within(directories[j],directories[i]),'LANE_DIRECTORY_COLLISION');
  for(const dir of directories)assert(!within(output,dir)&&!within(dir,output),'OUTPUT_WRITER_IN_FROZEN_LANE');
  for(const lane of lanes){assert(!fs.existsSync(path.join(root,lane.control,'request-budget.json')),'CLOSED_BUDGET_REUSE');assert(!fs.existsSync(path.join(root,lane.record)),'FRESH_RUN_REQUIRED');}
  for(const p of [source,gate,queue])artifact(root,p);
  return {root,out,source,gate,queue,parentPath,parent,lanes,deadlineMs:Date.parse(parent.absoluteDeadline),fullDay137Acceptance:false};
}

export async function executeCampaign(plan,{runLane,verifyLane,bind,finish,clock=Date.now}){
  const events=[];let failure,result;
  try{
    for(const lane of plan.lanes){
      assert(clock()<plan.deadlineMs-(lane.kind==='provider'?900000:300000),'PARENT_CLEANUP_RESERVE');
      const command=await runLane(lane);events.push({kind:lane.kind,command});
      assert.equal(command.exitCode,0,'LANE_NONZERO:'+lane.kind);assert(!command.timedOut,'LANE_TIMEOUT');
      await verifyLane(lane);
    }
    assert(clock()<plan.deadlineMs,'BINDING_DEADLINE');result=await bind();
    assert.equal(result.verdict,'PASS_EXACT_TWENTY_CANONICAL_BINDINGS_ONLY');
    assert.equal(result.newBindings,20);assert.equal(result.fullDay137Acceptance,false);
  }catch(error){failure=String(error);}
  const disposition={verdict:failure?'BLOCKED':'PASS_EXACT_TWENTY_ONLY',failure,events,result,fullDay137Acceptance:false};
  await finish(disposition);
  if(failure)throw Error(failure);
  return disposition;
}

export async function runCampaign(options){
  const plan=validateCampaignPlan(options),root=plan.root;
  fs.mkdirSync(path.resolve(root,plan.out),{recursive:false});
  const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
  const runLane=async lane=>{
    const script=lane.kind==='provider'?'Invoke-Day137FinalProvider-r26.ps1':'Invoke-Day137ReviewPhoto-r27.ps1';
    const args=['-NoProfile','-File',path.join(root,'scripts/qa/day137',script),'-RunId',lane.runId,'-EnvelopePath',lane.envelope];
    if(lane.kind==='photo')args.push('-AuthorityPath',lane.authority);
    return runCommand({root,out:plan.out,id:lane.kind+'-runner',executable:SHELL,args,cwd:root,
      timeoutMs:Math.max(1,plan.deadlineMs-Date.now())});
  };
  const verifyLane=lane=>{
    const freeze=read(lane.control+'/freeze-validation.json');assert.equal(freeze.verdict,'PASS_STABLE_SECOND_HASH_READ');
    assert(Date.parse(freeze.frozenAt)<plan.deadlineMs,'LATE_FREEZE');verifyReference(root,freeze.manifest);
    const manifest=read(freeze.manifest.path);assert.equal(manifest.sourceFingerprint,read(plan.source).sourceFingerprint);
    manifest.files.forEach(r=>verifyReference(root,r));
    const acceptance=read(lane.control+'/acceptance-validation.json'),cleanup=read(lane.control+'/cleanup-provenance-validation.json');
    assert.equal(acceptance.verdict,lane.kind==='provider'?'PASS_FIFTEEN_NATIVE_PROVIDER_BASELINES':'PASS_FIVE_SCOPED_NATIVE_REVIEW_PHOTO_CASES');
    assert.equal(cleanup.verdict,'PASS_EXACT_OWNED_CLEANUP_AND_PROVENANCE');
    assert.equal(acceptance.fullDay137Acceptance,false);assert.equal(cleanup.fullDay137Acceptance,false);
  };
  const bind=()=>bindTwenty(['--provider-control',plan.lanes[0].control,'--provider-record',plan.lanes[0].record,
    '--photo-control',plan.lanes[1].control,'--photo-record',plan.lanes[1].record,'--source',plan.source,
    '--gate',plan.gate,'--queue',plan.queue,'--preparation',path.relative(root,plan.parentPath).replaceAll('\\','/'),
    '--out',plan.out],{root});
  const finish=disposition=>fs.writeFileSync(path.join(root,plan.out,'campaign-result.json'),JSON.stringify(disposition,null,2)+'\n',{flag:'wx'});
  return executeCampaign(plan,{runLane,verifyLane,bind,finish});
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(import.meta.filename)){
  const [configPath]=process.argv.slice(2);assert(configPath,'CONFIG_REQUIRED');
  const options=JSON.parse(fs.readFileSync(configPath,'utf8'));
  if(options.preflightOnly)console.log(JSON.stringify({...validateCampaignPlan(options),verdict:'PASS_CONTRACT_ONLY_NO_DISPATCH'}));
  else console.log(JSON.stringify(await runCampaign(options)));
}
