// Synthetic controls: never count as API or Android/product runtime evidence.
import fs from 'node:fs';import test from 'node:test';import assert from 'node:assert/strict';
import {buildNotificationsPlan,roles} from './day137-notifications-plan-r9.mjs';
import {snapshotContract} from './day137-public-sql-r8b.mjs';import {validateNotificationsCase} from './day137-notifications-oracle-r9.mjs';
const schema=fs.readFileSync('backend/prisma/schema.prisma','utf8'),named=roles.slice(1);
const f={users:Object.fromEntries(named.map(r=>[r,'u-'+r])),pets:Object.fromEntries(named.map(r=>[r,'p-'+r])),notifications:Object.fromEntries(named.map(r=>[r,[0,1,2].map(i=>'n-'+r+i)])),reminders:Object.fromEntries(named.map(r=>[r,[0,1,2,3].map(i=>'m-'+r+i)])),missingNotification:'missing'};
function fixture(){
  const p=buildNotificationsPlan(f).find(p=>p.kind==='list'&&p.state==='empty'&&p.role==='owner_adopter');
  const identity={id:p.id,runId:'synthetic',sourceFingerprint:'source',producerHash:'producer',role:p.role,method:p.method,url:p.url,state:p.state},stamp='2026-09-01T00:00:00Z';
  const rows={notifications:named.filter(r=>r!=='owner_adopter').flatMap(role=>f.notifications[role].map((id,i)=>({id,user_id:f.users[role],pet_id:f.pets[role],type:'reminder_due',title:`Title fixture ${role} ${i}`,body:`Body fixture ${role} ${i}`,created_at:stamp,read_at:i===1?stamp:null,dismissed_at:i===2?stamp:null}))),reminders:named.flatMap(role=>f.reminders[role].map((id,i)=>({id,created_by_user_id:f.users[role],pet_id:f.pets[role],title:`Due fixture ${role} ${i}`,note:`Body fixture ${role} ${i}`,repeat_rule:'none'})))};
  const contract=snapshotContract(schema),before=Object.fromEntries(contract.tables.map(t=>[t,{count:t==='notifications'?rows.notifications.length:t==='reminders'?16:0,contentHash:'synthetic'}]));
  const query=contract.query,rowQuery=`SELECT jsonb_build_object('notifications',(SELECT coalesce(jsonb_agg(row_to_json(n) ORDER BY id),'[]') FROM notifications n),'reminders',(SELECT coalesce(jsonb_agg(row_to_json(m) ORDER BY id),'[]') FROM reminders m));`;
  return {planned:p,actual:{...identity},raw:{...identity,responses:[{status:200,body:{success:true,data:{items:[],total:0,unreadCount:0,limit:20}}}]},sql:{...identity,query,command:['psql','-c',query],rowQuery,rowCommand:['psql','-c',rowQuery],before,after:structuredClone(before),rowsBefore:rows,rowsAfter:structuredClone(rows),startedDb:stamp,endedDb:'2026-09-01T00:00:01Z'},fixture:f,runId:identity.runId,sourceFingerprint:identity.sourceFingerprint,producerHash:identity.producerHash,schema};
}
test('90 exact recipes,25 canonical,all5 roles and owned_each positives',()=>{const p=buildNotificationsPlan(f);assert.equal(p.length,90);assert.equal(new Set(p.map(c=>c.id)).size,90);assert.equal(p.filter(c=>c.baseline).length,25);assert(p.some(c=>c.state==='owned_each'&&c.role==='shelter_B'&&c.expectedStatus===200));});
test('valid synthetic empty caller collection passes, no fake runtime claim',()=>{const v=validateNotificationsCase(fixture());assert.equal(v.verdict,'PASS',JSON.stringify(v.errors));});
test('identity,coherent SQL prefix,wrong table effects,foreign item,wrong seeded ID rejected',()=>{
  for(const change of [x=>x.raw.runId='wrong',x=>{x.sql.query='SELECT jsonb_object_agg(name,value) FROM bad;';x.sql.command[2]=x.sql.query;},x=>x.sql.after.outbox_events.count++,x=>x.raw.responses[0].body.data.items.push({id:'foreign'}),x=>x.sql.rowsBefore.notifications[0].id='unbound']){const x=fixture();change(x);assert.equal(validateNotificationsCase(x).verdict,'PARTIAL');}
});
