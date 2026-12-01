import {isDeepStrictEqual as eq} from 'node:util';
import {snapshotContract} from './day137-public-sql-r8b.mjs';
// Prisma DateTime columns are PostgreSQL timestamp WITHOUT timezone, stored as UTC.
// Explicitly interpret those SQL strings as UTC, never as Windows local time.
export const iso=v=>v===null||v===undefined?undefined:new Date(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(v)?v+'Z':v).toISOString();
const sqlMs=v=>Date.parse(iso(v));
export function projectNotification(r){
  return Object.fromEntries(Object.entries({id:r.id,userId:r.user_id,petId:r.pet_id??undefined,reminderId:r.reminder_id??undefined,type:r.type,title:r.title,body:r.body,readAt:iso(r.read_at),deliveredAt:iso(r.delivered_at),dismissedAt:iso(r.dismissed_at),createdAt:iso(r.created_at)}).filter(([,v])=>v!==undefined));
}
export function validateNotificationsCase({planned:p,actual:c,raw:r,sql:s,fixture:f,runId,sourceFingerprint,producerHash,schema}){
  const errors=[];let assertions=0;const check=(v,k)=>{assertions++;if(!v)errors.push(k);};
  for(const x of [c,r,s])check(x.id===p.id&&x.runId===runId&&x.sourceFingerprint===sourceFingerprint&&x.producerHash===producerHash&&x.role===p.role&&x.method===p.method&&x.url===p.url&&x.state===p.state,'IDENTITY');
  const contract=snapshotContract(schema);check(s.query===contract.query&&s.command?.at(-1)===contract.query,'FULL_SQL_QUERY');
  check(eq(Object.keys(s.before).sort(),[...contract.tables].sort())&&eq(Object.keys(s.after).sort(),[...contract.tables].sort()),'SQL_TABLE_SET');
  check(s.rowQuery===`SELECT jsonb_build_object('notifications',(SELECT coalesce(jsonb_agg(row_to_json(n) ORDER BY id),'[]') FROM notifications n),'reminders',(SELECT coalesce(jsonb_agg(row_to_json(m) ORDER BY id),'[]') FROM reminders m));`&&s.rowCommand?.at(-1)===s.rowQuery,'EXACT_ROW_QUERY');
  check(r.responses.length===(p.repeat?2:1),'RESPONSE_CARDINALITY');
  check(r.responses.every(x=>x.status===p.expectedStatus),'STATUS');
  check(Date.parse(s.endedDb)>=Date.parse(s.startedDb),'DATABASE_WINDOW');
  check(s.before.outbox_events.count===s.after.outbox_events.count&&eq(s.before.outbox_events,s.after.outbox_events),'OUTBOX_UNCHANGED');
  for(const t of contract.tables)if(!['notifications','reminders'].includes(t))check(eq(s.before[t],s.after[t]),'OTHER_TABLE:'+t);
  const beforeN=s.rowsBefore.notifications,afterN=s.rowsAfter.notifications,beforeM=s.rowsBefore.reminders,afterM=s.rowsAfter.reminders;
  check(beforeN.every(n=>Object.values(f.users).includes(n.user_id))&&beforeM.every(m=>Object.values(f.users).includes(m.created_by_user_id)),'FIXTURE_OWNER_SET');
  const expectedN=Object.entries(f.notifications).flatMap(([role,ids])=>p.kind==='list'&&p.state==='empty'&&role===(p.role==='anonymous'?'owner_adopter':p.role)?[]:ids);
  check(eq(beforeN.map(n=>n.id).sort(),[...expectedN].sort()),'EXACT_SEEDED_NOTIFICATION_IDS');
  check(eq(beforeM.map(m=>m.id).sort(),Object.values(f.reminders).flat().sort()),'EXACT_SEEDED_REMINDER_IDS');
  for(const n of beforeN){const role=Object.keys(f.notifications).find(role=>f.notifications[role].includes(n.id)),i=role===undefined?-1:f.notifications[role].indexOf(n.id);check(role!==undefined&&n.user_id===f.users[role]&&n.pet_id===f.pets[role]&&n.title===`Title fixture ${role} ${i}`&&n.body===`Body fixture ${role} ${i}`&&n.type==='reminder_due','SEEDED_NOTIFICATION_BINDING');}
  for(const m of beforeM){const role=Object.keys(f.reminders).find(role=>f.reminders[role].includes(m.id)),i=role===undefined?-1:f.reminders[role].indexOf(m.id);check(role!==undefined&&m.created_by_user_id===f.users[role]&&m.pet_id===f.pets[role]&&m.title===`Due fixture ${role} ${i}`&&m.note===`Body fixture ${role} ${i}`&&m.repeat_rule==='none','SEEDED_REMINDER_BINDING');}
  check(s.before.notifications.count===beforeN.length&&s.after.notifications.count===afterN.length&&s.before.reminders.count===beforeM.length&&s.after.reminders.count===afterM.length,'ROW_ARRAY_COUNTERS');
  const user=f.users[p.role],response=r.responses[0],body=response.body;
  const unchanged=()=>{check(eq(beforeN,afterN),'NOTIFICATION_ROWS_UNCHANGED');check(eq(beforeM,afterM),'REMINDER_ROWS_UNCHANGED');check(eq(s.before,s.after),'ALL_HASHES_UNCHANGED');};
  if(p.expectedStatus>=400){
    unchanged();for(const x of r.responses){const b=x.body;check(b.success===false&&typeof b.requestId==='string'&&typeof b.error?.message==='string','SAFE_ERROR');check(Object.keys(b).every(k=>['success','error','requestId'].includes(k))&&Object.keys(b.error??{}).every(k=>['code','message','field'].includes(k)),'ERROR_KEYS');check(!('data' in b),'NO_ERROR_DATA');}return {verdict:errors.length?'PARTIAL':'PASS',errors,assertions};
  }
  check(eq(Object.keys(body),['data']),'NATIVE_SUCCESS_ENVELOPE');
  if(p.kind==='list'){
    unchanged();const all=beforeN.filter(n=>n.user_id===user&&n.dismissed_at===null),sorted=all.filter(n=>p.state!=='unread_only'||n.read_at===null).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
    const limit=p.state==='pagination'?1:20,page=sorted.slice(0,limit),data=body.data;
    check(eq(data.items,page.map(projectNotification)),'EXACT_CALLER_COLLECTION');check(data.total===sorted.length&&data.unreadCount===all.filter(n=>n.read_at===null).length&&data.limit===limit,'COLLECTION_COUNTERS');check(data.nextCursor===(sorted.length>limit?page.at(-1).id:undefined),'CURSOR');
  }else if(['read','dismiss','read_all'].includes(p.kind)){
    check(eq(beforeM,afterM),'REMINDERS_UNCHANGED');check(beforeN.length===afterN.length,'ROW_COUNT_NO_INSERT');
    const targets=p.kind==='read_all'?beforeN.filter(n=>n.user_id===user&&n.dismissed_at===null&&n.read_at===null):beforeN.filter(n=>n.id===p.targetId);
    check(p.kind==='read_all'||targets.length===1&&targets[0].user_id===user,'CONCRETE_TARGET');
    const field=p.kind==='dismiss'?'dismissed_at':'read_at';
    for(const before of beforeN){const after=afterN.find(n=>n.id===before.id);check(!!after,'ROW_PRESERVED');if(!after)continue;
      const changes=targets.some(t=>t.id===before.id)&&(p.kind==='dismiss'||before.read_at===null);
      if(changes){check(after[field]!==null&&sqlMs(after[field])>=Date.parse(s.startedDb)-1&&sqlMs(after[field])<=Date.parse(s.endedDb)+1,'TIMED_STATE_UPDATE');const expected={...before,[field]:after[field]};check(eq(expected,after),'ONLY_STATE_CHANGED');}else check(eq(before,after),'NON_TARGET_OR_IDEMPOTENT_ROW');
    }
    if(p.kind==='read_all')check(body.data.updatedCount===targets.length,'UPDATED_COUNT');else check(eq(body.data,projectNotification(afterN.find(n=>n.id===p.targetId))),'EXACT_RESPONSE_ROW');
    check(eq(s.before.reminders,s.after.reminders),'REMINDER_HASH');
  }else{
    const targets=beforeM.filter(m=>m.created_by_user_id===user&&m.status==='scheduled'&&m.deleted_at===null&&m.next_trigger_at!==null&&sqlMs(m.next_trigger_at)<=Date.parse(s.startedDb)&&(m.snoozed_until===null||sqlMs(m.snoozed_until)<=Date.parse(s.startedDb)));
    const additions=afterN.filter(n=>!beforeN.some(b=>b.id===n.id));check(additions.length===targets.length&&afterN.length===beforeN.length+targets.length,'ONE_NOTIFICATION_PER_DUE');
    check(body.data.processedCount===targets.length&&body.data.items.length===targets.length,'PROCESSED_COUNT');
    for(const b of beforeN)check(eq(b,afterN.find(n=>n.id===b.id)),'EXISTING_NOTIFICATIONS_UNCHANGED');
    for(const b of beforeM){const a=afterM.find(m=>m.id===b.id);if(!a){check(false,'MISSING_REMINDER');continue;}if(!targets.some(t=>t.id===b.id)){check(eq(b,a),'NON_TARGET_REMINDER');continue;}
      check(a.status==='sent'&&a.next_trigger_at===null&&a.snoozed_until===null,'SENT_STATE');check(sqlMs(a.last_triggered_at)>=Date.parse(s.startedDb)-1&&sqlMs(a.last_triggered_at)<=Date.parse(s.endedDb)+1,'TRIGGER_TIME');check(eq({...b,status:'sent',next_trigger_at:null,snoozed_until:null,last_triggered_at:a.last_triggered_at,updated_at:a.updated_at},a),'ONLY_DUE_REMINDER_CHANGED');
      const added=additions.filter(n=>n.reminder_id===b.id);check(added.length===1&&added[0].user_id===user&&added[0].pet_id===b.pet_id&&added[0].title===b.title&&added[0].body===b.note&&added[0].type==='reminder_due'&&added[0].read_at===null&&added[0].dismissed_at===null,'DUE_NOTIFICATION_FIELDS');
      const api=body.data.items.find(i=>i.id===b.id);check(!!api&&api.petId===b.pet_id&&api.createdByUserId===user&&api.title===b.title&&api.status==='sent'&&api.nextTriggerAt===undefined&&api.lastTriggeredAt===iso(a.last_triggered_at),'DUE_RESPONSE_BINDING');
    }
    if(p.repeat){check(r.responses[1].body.data.processedCount===0&&eq(r.responses[1].body.data.items,[]),'SECOND_PROCESS_IDEMPOTENT');check(eq(s.afterFirst,s.after)&&eq(s.rowsAfterFirst,s.rowsAfter),'SECOND_ZERO_EFFECT');}
  }
  return {verdict:errors.length?'PARTIAL':'PASS',errors,assertions};
}
