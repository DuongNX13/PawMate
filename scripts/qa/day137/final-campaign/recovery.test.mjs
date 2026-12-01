import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createPrivateFixture} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/private-producer.mjs';
import {collectRecoveryOwnership,assertCampaignDeadline,createRecoveryTransport,recoverOwnedResources} from './recovery.mjs';
import {validateCombinedSummary} from './close.mjs';
import {captureCommandIdentity,stopOwnedCommand} from '../day137-local-command.mjs';
import {buildProviderPhotoPlan,ORIGIN} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-plan.mjs';

const root=path.resolve(import.meta.dirname,'../../../..');
const base='output-evidence/security/day137/d137-full-closure-20261007';
const bytes={original:Buffer.from('x'),derivative:Buffer.from('y'),photo:Buffer.from('z')};
const plan=buildProviderPhotoPlan('d137-review-photo-final-local-99',bytes);
const photoSlot=plan.photoSlots[0],photoKey=photoSlot.vetId+'/'+photoSlot.userId+'/1791500000000-00000000-0000-4000-8000-000000000001-'+photoSlot.fileName;
const photoEvent={runId:plan.runId,type:'PREPARED',kind:'photo-upload',slot:photoSlot.id,bucket:photoSlot.bucket,key:photoKey,path:'/storage/v1/object/'+photoSlot.bucket+'/'+photoKey};
const snapshot={start:{at:100},lastAt:100,deadline:7200100,active:'photo'};
function testGuard(lane='photo') {
  const claims=[],pending=[],s={...structuredClone(snapshot),active:lane,pending},cap={provider:13,photo:2,private:11}[lane];
  return {runId:plan.runId,claims,snapshot:()=>structuredClone(s),claim(c){assert.equal(c.phase,'cleanup');assert.equal(c.lane,lane);assert.equal(c.kind,'cloud');assert(claims.length<cap,'CLEANUP_CAP');const value={...c,at:100};claims.push(value);pending.push(value);return value;},settle(id,status){const ix=pending.findIndex(p=>p.actionId===id);assert(ix>=0);pending.splice(ix,1);s.lastStatus=status;},fail(){s.failed=true;}};
}
test('late direct closer summary is rejected even if all lane counters passed',()=> {
  const v=JSON.parse(fs.readFileSync(path.join(root,base,'d137-review-photo-final-local-1/campaign-validation.json'),'utf8'));
  v.terminalCheckedAt=v.guard.deadline+1;
  assert.throws(()=>validateCombinedSummary(v),/TERMINAL_HARD_DEADLINE/);
});
test('terminal deadline accepts before cap but refuses cap, late cleanup and reset',()=> {
  assert.equal(assertCampaignDeadline(snapshot,101).elapsedMs,1);
  for(const now of [7200100,7200101,99])assert.throws(()=>assertCampaignDeadline(snapshot,now));
  assert.throws(()=>assertCampaignDeadline({...snapshot,deadline:7200101},102),/RESET/);
});
test('durable ownership resolves only the exact prepared dynamic key',()=> {
  const i=collectRecoveryOwnership({lane:'photo',plan,events:[photoEvent]});
  assert.deepEqual(i.objects,[{bucket:photoSlot.bucket,key:photoKey,deleteProved:false}]);
  for(const e of [{...photoEvent,runId:'other'},{...photoEvent,key:'foreign/other.png'},{...photoEvent,slot:'foreign'}])assert.throws(()=>collectRecoveryOwnership({lane:'photo',plan,events:[e]}));
});
test('uncertain Auth creation remains BLOCKED; no account discovery or guessed delete',async()=> {
  const s=plan.auth[0],e={runId:plan.runId,type:'PREPARED',kind:'auth-generate',slot:s.id};
  const i=collectRecoveryOwnership({lane:'provider',plan,events:[e]});let calls=0;
  const r=await recoverOwnedResources({inventory:i,sdk:{auth:{admin:{deleteUser(){calls++;}}}},persist(){}});
  assert.equal(r.verdict,'BLOCKED_EXACT_OWNED_RECOVERY');assert.equal(calls,0);assert.deepEqual(r.uncertainAuth,[s.id]);
});
test('recovery transport rejects unowned target before any claim or dispatch',async()=> {
  const inventory=collectRecoveryOwnership({lane:'photo',plan,events:[photoEvent]}),guard=testGuard();let calls=0;
  const fetch=createRecoveryTransport({guard,inventory,clock:()=>101,dispatch:async()=>{calls++;return new Response('[]');},persist(){}});
  await assert.rejects(fetch(ORIGIN+'/storage/v1/object/review-photos',{method:'DELETE',body:JSON.stringify({prefixes:['foreign/x.png']})}));
  await assert.rejects(fetch(ORIGIN+'/auth/v1/admin/users/00000000-0000-4000-8000-000000000009',{method:'DELETE'}));
  assert.equal(calls,0);assert.equal(guard.claims.length,0);
});
test('failed recovery consumes shared cleanup claim, leaves failure evidence and cannot PASS',async()=> {
  const inventory=collectRecoveryOwnership({lane:'photo',plan,events:[photoEvent]}),guard=testGuard(),events=[];
  const fetch=createRecoveryTransport({guard,inventory,clock:()=>101,dispatch:async()=>{throw Error('fixture network failure');},persist:e=>events.push(e)});
  await assert.rejects(fetch(ORIGIN+'/storage/v1/object/review-photos',{method:'DELETE',body:JSON.stringify({prefixes:[photoKey]})}));
  assert.equal(guard.claims.length,1);assert.equal(guard.snapshot().failed,true);assert.equal(guard.snapshot().pending.length,0);assert.equal(events.at(-1).type,'FAILURE');
});
test('installed SDK recovery binds Auth response ID, preserves prior delete and reads exact absence',async()=> {
  const s=plan.auth[0],o=plan.objects[1],id='00000000-0000-4000-8000-000000000020';
  const events=[{type:'PREPARED',kind:'auth-generate',slot:s.id},{type:'RESPONSE_BINDING',kind:'auth-bound',slot:s.id,remoteId:id,emailSha256:createHash('sha256').update(s.email).digest('hex')},{type:'PREPARED',kind:'derivative-upload',bucket:o.bucket,key:o.key}].map(e=>({...e,runId:plan.runId}));
  const inventory=collectRecoveryOwnership({lane:'provider',plan,events}),guard=testGuard('provider'),requests=[];
  const dispatch=async(input,init)=>{requests.push({path:new URL(input).pathname,method:init.method});return new Response(init.method==='GET'?JSON.stringify({msg:'User not found',code:'user_not_found'}):'[]',{status:init.method==='GET'?404:200,headers:{'content-type':'application/json'}});};
  const fetch=createRecoveryTransport({guard,inventory,dispatch,clock:()=>101,persist(){}});
  const {createClient}=createRequire(path.join(root,'backend/package.json'))('@supabase/supabase-js');
  const sdk=createClient(ORIGIN,'synthetic-test-key-not-credential',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch}});
  const proof=await recoverOwnedResources({inventory,sdk,fatalCheck:fetch.fatalCheck,persist(){}});
  assert.equal(proof.verdict,'PASS_EXACT_OWNED_REMOTE_RECOVERY');assert.equal(requests.length,4);assert.equal(guard.claims.length,4);
  const deleted=[...events,{runId:plan.runId,type:'RESULT',kind:'auth-delete',remoteId:id,status:200},{runId:plan.runId,type:'RESULT',kind:'delete',path:'/storage/v1/object/'+o.bucket,keys:[o.key],status:200}];
  const i=collectRecoveryOwnership({lane:'provider',plan,events:deleted});assert(i.auth[0].deleteProved&&i.objects[0].deleteProved);
});
test('private recovery accepts only attempted fixture keys and verifies empty exact objects',async()=> {
  const f=createPrivateFixture(plan.runId,bytes.original),event={runId:plan.runId,kind:'signed-upload',key:f.stagingBucket+'/'+f.expiredKey};
  const i=collectRecoveryOwnership({lane:'private',plan,fixture:f,events:[event]});assert.equal(i.objects[0].key,f.expiredKey);
  assert.throws(()=>collectRecoveryOwnership({lane:'private',plan,fixture:f,events:[{...event,key:'foreign/x.png'}]}));
  const r=await recoverOwnedResources({inventory:i,sdk:{storage:{from:()=>({remove:async()=>({error:null}),list:async()=>({error:null,data:[{name:'foreign.png'}]})})}},persist(){}});
  assert.equal(r.verdict,'PASS_EXACT_OWNED_REMOTE_RECOVERY');assert.equal(r.objects[0].remaining,0);
});
test('authority/provider failure halts recovery before another delete or readback',async()=> {
  const i=collectRecoveryOwnership({lane:'photo',plan,events:[photoEvent]}),guard=testGuard();let calls=0;
  const fetch=createRecoveryTransport({guard,inventory:i,dispatch:async()=>{calls++;return new Response('{}',{status:403});},clock:()=>101,persist(){}});
  const sdk={storage:{from:()=>({remove:async()=>{try{await fetch(ORIGIN+'/storage/v1/object/review-photos',{method:'DELETE',body:JSON.stringify({prefixes:[photoKey]})});}catch{}return {error:{status:403}};},list:async()=>{calls++;return {error:null,data:[]};}})}};
  const r=await recoverOwnedResources({inventory:i,sdk,fatalCheck:fetch.fatalCheck,persist(){}});
  assert.equal(r.verdict,'BLOCKED_EXACT_OWNED_RECOVERY');assert.equal(r.halted,true);assert.equal(calls,1);assert.equal(guard.claims.length,1);
});
test('hard-killed fixture bypasses child finally; actual outer recovery removes only owned effect',async()=> {
  const dir=fs.mkdtempSync(path.join(root,base,'final-campaign-preflight-20261009/watchdog-fixture-'));
  const store=path.join(dir,'store.json'),journal=path.join(dir,'ownership.json'),foreign='foreign/keep.png';
  const code=`const fs=require('node:fs');const [store,journal]=process.argv.slice(1);const event=${JSON.stringify(photoEvent)};const fd=fs.openSync(journal,'wx');fs.writeSync(fd,JSON.stringify([event]));fs.fsyncSync(fd);fs.closeSync(fd);fs.writeFileSync(store,JSON.stringify({[event.key]:'owned fixture',[${JSON.stringify(foreign)}]:'foreign fixture'}),{flag:'wx'});process.on('SIGTERM',()=>{fs.writeFileSync(store,JSON.stringify({}));process.exit(0)});setInterval(()=>{},1000);`;
  const child=spawn(process.execPath,['-e',code,store,journal],{cwd:root,windowsHide:true,stdio:'ignore'});
  let identity,containment;
  try {
    for(let n=0;n<60&&!fs.existsSync(store);n++)await new Promise(r=>setTimeout(r,50));
    assert(fs.existsSync(store),'FIXTURE_EFFECT_NOT_READY');identity=captureCommandIdentity(child.pid,process.execPath);assert(identity);
    containment=stopOwnedCommand(root,identity);assert.equal(containment.allGone,true);
    assert.equal(JSON.parse(fs.readFileSync(store,'utf8'))[photoKey],'owned fixture','CHILD_FINALLY_WAS_NOT_RUN');
    const inventory=collectRecoveryOwnership({lane:'photo',plan,events:JSON.parse(fs.readFileSync(journal,'utf8'))});
    const guard=testGuard(),requests=[],persisted=[],dispatch=async(input,init)=>{
      const data=JSON.parse(fs.readFileSync(store,'utf8')),body=JSON.parse(init.body),url=new URL(input);
      requests.push({path:url.pathname,method:init.method});
      if(init.method==='DELETE'){delete data[body.prefixes[0]];fs.writeFileSync(store,JSON.stringify(data));return new Response('[]');}
      return new Response(JSON.stringify(Object.keys(data).filter(k=>k.startsWith(body.prefix+'/')).map(k=>({name:k.slice(body.prefix.length+1)}))));
    };
    const fetch=createRecoveryTransport({guard,inventory,dispatch,clock:()=>101,persist:e=>persisted.push(e)});
    const sdk={storage:{from:bucket=>({remove:async keys=>({error:(await fetch(ORIGIN+'/storage/v1/object/'+bucket,{method:'DELETE',body:JSON.stringify({prefixes:keys})})).ok?null:'error'}),list:async p=>({error:null,data:await(await fetch(ORIGIN+'/storage/v1/object/list/'+bucket,{method:'POST',body:JSON.stringify({prefix:p,limit:10,offset:0,sortBy:{column:'name',order:'asc'}})})).json()})})}};
    const script=fs.readFileSync(path.join(import.meta.dirname,'Invoke-FinalCampaign.ps1'),'utf8');
    let proof={verdict:'NO_OUTER_RECOVERY_CALLER'};
    if(script.includes("Native failure-remote-recovery $Node @('--import',$import,$proof,'--recover')"))proof=await recoverOwnedResources({inventory,sdk,persist:v=>fs.writeFileSync(path.join(dir,'recovery.json'),JSON.stringify(v))});
    const remaining=JSON.parse(fs.readFileSync(store,'utf8'));
    fs.writeFileSync(path.join(dir,'proof.json'),JSON.stringify({identity,containment,requests,persisted,proof,remaining,cloudCalls:0,fixtureOnly:true,sourceSha256:createHash('sha256').update(script).digest('hex')},null,2));
    assert.equal(remaining[photoKey],undefined,'OUTER_CLEANUP_MISSING_AFTER_HARD_KILL');assert.equal(remaining[foreign],'foreign fixture');
    assert.equal(proof.verdict,'PASS_EXACT_OWNED_REMOTE_RECOVERY');assert.equal(requests.length,2);assert.equal(guard.claims.length,2);
  }finally{if(!containment?.allGone&&identity)stopOwnedCommand(root,identity);}
});
