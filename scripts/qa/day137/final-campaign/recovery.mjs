// Test-only failure cleanup. No authority, discovery, ordinary replay or new clock.
import assert from 'node:assert/strict';
import {ORIGIN,digest} from '../../../../output-evidence/security/day137/d137-full-closure-20261007/native-controls/provider-photo-plan.mjs';

const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const prefix=key=>key.slice(0,key.lastIndexOf('/'));
const sameObject=(a,b)=>a.bucket===b.bucket&&a.key===b.key;
function authInventory(plan,events) {
  const attempted=new Set(events.filter(e=>e.type==='PREPARED'&&e.kind==='auth-generate').map(e=>e.slot));
  const bound=events.flatMap(e=>e.type==='RESPONSE_BINDING'&&e.kind==='auth-bound'?[e]:(e.ownership?.auth??[]));
  const auth=new Map();
  for(const b of bound) {
    const slot=plan.auth.find(s=>s.id===b.slot);assert(slot&&attempted.has(b.slot),'RECOVERY_AUTH_SLOT');
    assert(uuid.test(b.remoteId),'RECOVERY_AUTH_ID');
    if(b.emailSha256)assert.equal(b.emailSha256,digest(slot.email),'RECOVERY_AUTH_EMAIL');
    assert(!auth.has(b.slot)||auth.get(b.slot)===b.remoteId,'RECOVERY_AUTH_BINDING_DRIFT');auth.set(b.slot,b.remoteId);
  }
  assert.equal(new Set(auth.values()).size,auth.size,'RECOVERY_AUTH_ALIAS');
  return {auth:[...auth].map(([slot,id])=>({slot,id})),uncertainAuth:[...attempted].filter(s=>!auth.has(s))};
}
function providerObjects(plan,events) {
  return events.filter(e=>e.type==='PREPARED'&&['original-upload','derivative-upload'].includes(e.kind)).map(e=>{
    const o=plan.objects.find(o=>e.key===o.bucket+'/'+o.key||e.bucket===o.bucket&&e.key===o.key);
    assert(o,'RECOVERY_PROVIDER_OBJECT');return {bucket:o.bucket,key:o.key};
  });
}
function photoObjects(plan,events) {
  return events.filter(e=>e.type==='PREPARED'&&e.kind==='photo-upload').map(e=>{
    const slot=plan.photoSlots.find(s=>s.id===e.slot);assert(slot,'RECOVERY_PHOTO_SLOT');
    assert.equal(e.bucket,slot.bucket);assert.equal(e.path,'/storage/v1/object/'+slot.bucket+'/'+e.key);
    const stem=slot.vetId+'/'+slot.userId+'/';assert(e.key.startsWith(stem),'RECOVERY_PHOTO_OWNER');
    const tail=e.key.slice(stem.length),suffix='-'+slot.fileName;assert(tail.endsWith(suffix),'RECOVERY_PHOTO_FILE');
    const generated=tail.slice(0,-suffix.length);assert(/^\d{13}-[a-f0-9-]{36}$/.test(generated)&&uuid.test(generated.slice(14)),'RECOVERY_PHOTO_GENERATED_KEY');
    return {bucket:e.bucket,key:e.key};
  });
}
function privateObjects(fixture,events) {
  const planned=[{bucket:fixture.stagingBucket,key:fixture.stagingKey},{bucket:fixture.stagingBucket,key:fixture.expiredKey},{bucket:fixture.privateBucket,key:fixture.privateKey}];
  return events.filter(e=>['signed-upload','private-upload'].includes(e.kind)).map(e=>{
    const o=planned.find(o=>e.key===o.bucket+'/'+o.key);assert(o,'RECOVERY_PRIVATE_OBJECT');return o;
  });
}
function deletionProved(resource,events) {
  if(resource.id)return events.some(e=>e.type==='RESULT'&&e.kind==='auth-delete'&&e.remoteId===resource.id&&e.status===200);
  return events.some(e=>e.kind==='delete'&&e.status===200&&(e.type==='RESULT'||!e.type)&&
    (e.key===resource.bucket+'/'+resource.key||e.path==='/storage/v1/object/'+resource.bucket&&e.keys?.includes(resource.key)));
}
export function collectRecoveryOwnership({lane,plan,fixture,events}) {
  assert(['provider','photo','private'].includes(lane),'RECOVERY_LANE');assert.equal(plan.origin,ORIGIN);
  assert(events.every(e=>e.runId===plan.runId),'RECOVERY_JOURNAL_RUN');
  const a=lane==='provider'?authInventory(plan,events):{auth:[],uncertainAuth:[]};
  const rows=lane==='provider'?providerObjects(plan,events):lane==='photo'?photoObjects(plan,events):privateObjects(fixture,events);
  const objects=rows.filter((o,i)=>rows.findIndex(x=>sameObject(o,x))===i);
  assert(a.auth.length<=5&&objects.length<=(lane==='provider'?2:lane==='photo'?4:3),'RECOVERY_RESOURCE_CAP');
  return {lane,...a,objects:objects.map(o=>({...o,deleteProved:deletionProved(o,events)})),auth:a.auth.map(o=>({...o,deleteProved:deletionProved(o,events)}))};
}
export function assertCampaignDeadline(snapshot,now) {
  assert(Number.isSafeInteger(now)&&Number.isSafeInteger(snapshot.start.at),'TERMINAL_CLOCK');
  assert.equal(snapshot.deadline,snapshot.start.at+120*60000,'TERMINAL_DEADLINE_RESET');
  assert(now>=snapshot.lastAt&&snapshot.lastAt<=snapshot.deadline&&now<snapshot.deadline,'TERMINAL_HARD_DEADLINE');
  return {startedAt:snapshot.start.at,deadline:snapshot.deadline,checkedAt:now,elapsedMs:now-snapshot.start.at};
}
function cleanupOperation(input,init,inventory) {
  const u=new URL(String(input)),method=(init.method??'GET').toUpperCase();assert.equal(u.origin,ORIGIN);
  assert(!u.search&&!u.username&&!u.password&&!u.hash&&!u.pathname.includes('%'),'RECOVERY_URL');
  const auth=inventory.auth.find(a=>u.pathname==='/auth/v1/admin/users/'+a.id);
  if(auth){assert(['GET','DELETE'].includes(method),'RECOVERY_AUTH_METHOD');if(method==='DELETE')assert.deepEqual(JSON.parse(init.body),{should_soft_delete:false});return {kind:method==='GET'?'auth-readback':'auth-delete',id:auth.id,path:u.pathname,method};}
  const b=inventory.objects.find(o=>u.pathname==='/storage/v1/object/'+o.bucket&&method==='DELETE');
  if(b){const data=JSON.parse(init.body);assert.deepEqual(Object.keys(data),['prefixes']);assert.equal(data.prefixes.length,1);const o=inventory.objects.find(o=>o.bucket===b.bucket&&o.key===data.prefixes[0]);assert(o,'RECOVERY_EXACT_DELETE');return {kind:'object-delete',...o,path:u.pathname,method};}
  const o=inventory.objects.find(o=>u.pathname==='/storage/v1/object/list/'+o.bucket&&method==='POST'&&JSON.parse(init.body).prefix===prefix(o.key));
  assert(o,'RECOVERY_REQUEST_NOT_OWNED');const data=JSON.parse(init.body);
  assert.deepEqual(data,{prefix:prefix(o.key),limit:10,offset:0,sortBy:{column:'name',order:'asc'}});
  return {kind:'object-readback',bucket:o.bucket,prefix:data.prefix,path:u.pathname,method};
}
export function createRecoveryTransport({guard,inventory,dispatch,persist,clock=Date.now}) {
  assert.equal(guard.snapshot().active,inventory.lane,'RECOVERY_ACTIVE_LANE');
  assert(typeof dispatch==='function'&&typeof persist==='function');let ordinal=0,fatal=false;
  const fatalCheck=()=>assert(!fatal,'RECOVERY_FATAL_LATCH');
  const send=async(input,init={})=>{
    fatalCheck();let op,c;
    try{assertCampaignDeadline(guard.snapshot(),clock());op=cleanupOperation(input,init,inventory);c=guard.claim({lane:inventory.lane,kind:'cloud',phase:'cleanup',actionId:'recovery-'+inventory.lane+'-'+(++ordinal)});}
    catch(error){fatal=true;throw error;}
    const row={runId:guard.runId,actionId:c.actionId,...op,phase:'cleanup',startedAt:new Date(c.at).toISOString()};
    try {
      persist({type:'PREPARED',...row});
      const r=await dispatch(input,{...init,redirect:'error',signal:AbortSignal.timeout(15000)});
      assert(r instanceof Response&&!r.redirected,'RECOVERY_RESPONSE');row.status=r.status;
      assert(![401,403].includes(r.status)&&r.status<500,'RECOVERY_AUTH_OR_PROVIDER_FAILURE');guard.settle(c.actionId,r.status);
      persist({type:'RESULT',...row,status:r.status,endedAt:new Date(clock()).toISOString()});return r;
    }catch(error){
      fatal=true;if(guard.snapshot().pending.some(p=>p.actionId===c.actionId))guard.settle(c.actionId,row.status??0);
      guard.fail('REMOTE_RECOVERY_FAILED');persist({type:'FAILURE',...row,status:row.status??0});throw error;
    }
  };
  return Object.assign(send,{fatalCheck});
}
async function removeAuth(sdk,a) {
  if(!a.deleteProved){const d=await sdk.auth.admin.deleteUser(a.id);assert(d.error===null||d.error?.status===404,'RECOVERY_AUTH_DELETE');}
  const r=await sdk.auth.admin.getUserById(a.id);assert.equal(r.data?.user,null);assert.equal(r.error?.status,404,'RECOVERY_AUTH_ABSENCE');
}
async function removeObject(sdk,o) {
  if(!o.deleteProved){const d=await sdk.storage.from(o.bucket).remove([o.key]);assert.equal(d.error,null,'RECOVERY_OBJECT_DELETE');}
  const r=await sdk.storage.from(o.bucket).list(prefix(o.key),{limit:10,offset:0});assert.equal(r.error,null);assert(Array.isArray(r.data));
  assert(!r.data.some(row=>row.name===o.key.slice(o.key.lastIndexOf('/')+1)),'RECOVERY_OBJECT_ABSENCE');
}
export async function recoverOwnedResources({inventory,sdk,persist,fatalCheck=()=>{}}) {
  const proof={lane:inventory.lane,auth:[],objects:[],uncertainAuth:inventory.uncertainAuth,issues:[],halted:false,verdict:'NOT_RUN',fullDay137Acceptance:false};
  for(const [kind,resources,remove]of [['auth',inventory.auth,removeAuth],['objects',inventory.objects,removeObject]]) {
    for(const resource of resources) {
      const row={...resource,remaining:null};proof[kind].push(row);persist(proof);
      try{fatalCheck();await remove(sdk,resource);fatalCheck();row.remaining=0;}catch{proof.issues.push({kind,resource,error:'RECOVERY_DELETE_OR_READBACK_FAILED'});try{fatalCheck();}catch{proof.halted=true;}}
      persist(proof);
      if(proof.halted){proof.verdict='BLOCKED_EXACT_OWNED_RECOVERY';persist(proof);return proof;}
    }
  }
  proof.verdict=proof.issues.length||proof.uncertainAuth.length?'BLOCKED_EXACT_OWNED_RECOVERY':'PASS_EXACT_OWNED_REMOTE_RECOVERY';persist(proof);return proof;
}
