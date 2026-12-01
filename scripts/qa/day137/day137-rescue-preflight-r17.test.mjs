import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildRescueLocalPlan, roles } from './day137-rescuelocal-plan-r17.mjs';
import { validateRescueLocalCase, rescueRowsQuery, rescueDto } from './day137-rescuelocal-oracle-r17.mjs';
import { snapshotContract } from './day137-public-sql-r8b.mjs';
import { initializeBudget, claimRequest } from '../../../backend/scripts/day137-rescuelocal-budget-r17.mjs';
const f = { users: Object.fromEntries(roles.slice(1).map(r => [r,r])), draft:'draft', sourceDraft:'source', case:'case', missingId:'missing' };
const plan=buildRescueLocalPlan(f),schema=fs.readFileSync('backend/prisma/schema.prisma','utf8'),contract=snapshotContract(schema);
test('290 recipes,40 distinct baselines,376 calls; auth,flag and CAS precedence',()=>{
  assert.equal(plan.length,290);assert.equal(plan.filter(p=>p.baseline).length,40);assert.equal(new Set(plan.map(p=>p.id)).size,290);
  assert.equal(4+plan.reduce((n,p)=>n+p.expectedStatuses.length+(p.state==='revoked'&&p.role!=='anonymous'?1:0),0),376);
  assert.deepEqual(plan.find(p=>p.kind==='update'&&p.state==='concurrent'&&p.role==='owner_adopter').expectedStatuses,[200,409]);
  assert.equal(plan.find(p=>p.kind==='publish'&&p.state==='flag-off'&&p.role==='anonymous').expectedErrors[0],'RESCUE_012');
  assert.equal(plan.find(p=>p.kind==='detail'&&p.state==='revoked'&&p.role==='owner_adopter').expectedStatuses[0],200);
});
function positive(){
  const p=plan.find(p=>p.kind==='detail'&&p.baseline&&p.role==='owner_adopter'),identity={id:p.id,runId:'synthetic-oracle',sourceFingerprint:'source',producerHash:'producer',method:p.method,url:p.url,role:p.role,state:p.state};
  const c={id:f.case,owner_user_id:f.users.owner_adopter,source_draft_id:f.sourceDraft,pet_name:'Synthetic',species:'dog',status:'missing',version:1,lost_at:'2026-09-01T00:00:00Z',area_label:'Test area',approximate_latitude:10.7775,approximate_longitude:106.6995,privacy_radius_meters:500,comment_count:0,identifying_features:'Collar',behavior_hint:null,breed_or_color:null,age_label:null,created_at:'2026-09-01T00:00:00Z',updated_at:'2026-09-01T00:00:00Z'};
  const rows={rescue_case_drafts:[{id:f.draft,owner_user_id:f.users.owner_adopter,version:1,published_at:null,discarded_at:null}],rescue_cases:[c],rescue_case_private_locations:[{case_id:f.case,owner_user_id:f.users.owner_adopter,latitude:10.7769,longitude:106.7009}],rescue_comments:[],rescue_status_events:[],media_assets:[],outbox_events:[],idempotency_records:[]};
  const state=Object.fromEntries(contract.tables.map(t=>[t,{count:rows[t]?.length??0,contentHash:'same'}]));
  return {planned:p,actual:identity,raw:{...identity,responses:[{status:200,cacheControl:'no-store',body:{data:rescueDto(c,rows,f.users.owner_adopter,true)}}]},sql:{...identity,query:contract.query,command:['psql','-c',contract.query],rowQuery:rescueRowsQuery,rowCommand:['psql','-c',rescueRowsQuery],before:state,after:structuredClone(state),rowsBefore:rows,rowsAfter:structuredClone(rows),startedDb:'2026-10-05T00:00:00Z',endedDb:'2026-10-05T00:00:01Z'},fixture:f,runId:identity.runId,sourceFingerprint:identity.sourceFingerprint,producerHash:identity.producerHash,schema};
}
test('positive native DTO contract then privacy,identity,CAS and SQL negative controls',()=>{
  const v=validateRescueLocalCase(positive());assert.equal(v.verdict,'PASS',JSON.stringify(v.errors));
  for(const mutate of [s=>s.raw.responses[0].body.data.exactLocation={latitude:10.7769,longitude:106.7009},s=>s.raw.responses[0].body.data.viewerPermissions.canViewPrivateContact=true,s=>s.raw.runId='stale',s=>s.sql.after.users.contentHash='changed',s=>s.raw.responses[0].body.data.version=2,s=>s.sql.rowsBefore.rescue_case_private_locations[0].latitude=0,s=>s.raw.responses[0].cacheControl='public']){
    const s=positive();mutate(s);assert.equal(validateRescueLocalCase(s).verdict,'PARTIAL');
  }
});
test('fixed550/30min envelope and five-minute cleanup reserve',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pawmate-d137-r17-')),p=path.join(dir,'envelope.json');
  try{fs.writeFileSync(p,JSON.stringify({day:137,cloudCallsMax:0,modelEvaluationCallsMax:0,runtimeCallsMax:550,runtimeMinutesMax:30}));initializeBudget(p,1000);assert.equal(claimRequest(p,1001).total,1);assert.throws(()=>claimRequest(p,1000+25*60000),/CLEANUP_RESERVE/);}finally{assert(dir.startsWith(path.join(os.tmpdir(),'pawmate-d137-r17-')));fs.rmSync(dir,{recursive:true});}
});
