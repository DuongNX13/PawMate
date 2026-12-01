import { isDeepStrictEqual as eq } from 'node:util';
import { createHash } from 'node:crypto';
import { snapshotContract } from './day137-public-sql-r8b.mjs';
import { iso } from './day137-notifications-oracle-r9b.mjs';
const sha = s => createHash('sha256').update(s).digest('hex');
const tables = ['adoption_listings', 'adoption_requests', 'adoption_chat_threads', 'adoption_chat_participants', 'adoption_chat_messages', 'media_assets', 'outbox_events', 'idempotency_records'];
export const chatRowsQuery = `SELECT jsonb_build_object(${tables.map(t => `'${t}',(SELECT coalesce(jsonb_agg(row_to_json(t) ORDER BY row_to_json(t)::text),'[]') FROM ${t} t)`).join(',')});`;
export function projectChatMessage(m, media) {
  return { messageId: m.id, threadId: m.thread_id, senderUserId: m.sender_user_id, body: m.body, media: media.filter(a => a.adoption_chat_message_id === m.id).sort((a,b) => (a.position ?? 0) - (b.position ?? 0)).map(a => ({ mediaId: a.id, ownerUserId: a.owner_user_id, purpose: a.purpose, mimeType: a.mime_type, sizeBytes: Number(a.size_bytes), sha256: a.sha256, status: a.status, ...(a.width !== null ? { width: a.width } : {}), ...(a.height !== null ? { height: a.height } : {}), ...(a.duration_seconds !== null ? { durationSeconds: Number(a.duration_seconds) } : {}), createdAt: iso(a.created_at), ...(a.status === 'attached' && a.public_url === null && a.storage_key === `adoption_chat/${m.thread_id}/${a.id}/${a.sha256}/private.jpg` ? { downloadPath: `/adoption/chat/${m.thread_id}/media/${a.id}` } : {}) })), createdAt: iso(m.created_at), updatedAt: iso(m.updated_at) };
}
export function validateChatLocalCase({ planned:p, actual:c, raw:r, sql:s, fixture:f, runId, sourceFingerprint, producerHash, schema }) {
  let assertions=0; const errors=[], check=(v,n)=>{assertions++;if(!v)errors.push(n);};
  for(const x of [c,r,s])check(x.id===p.id&&x.runId===runId&&x.sourceFingerprint===sourceFingerprint&&x.producerHash===producerHash&&x.method===p.method&&x.url===p.url&&x.role===p.role&&x.state===p.state,'IDENTITY');
  const contract=snapshotContract(schema), B=s.rowsBefore,A=s.rowsAfter,user=f.users[p.role];
  check(s.query===contract.query&&s.command.at(-1)===contract.query&&s.rowQuery===chatRowsQuery&&s.rowCommand.at(-1)===chatRowsQuery,'EXACT_SQL_QUERY');
  check(eq(Object.keys(s.before).sort(),[...contract.tables].sort())&&eq(Object.keys(s.after).sort(),[...contract.tables].sort()),'FULL_TABLE_SET');
  check(eq(r.responses.map(x=>x.status),p.expectedStatuses),'STATUSES');check(Date.parse(s.endedDb)>=Date.parse(s.startedDb),'DB_TIME');
  for(const t of tables)check(B[t].length===s.before[t].count&&A[t].length===s.after[t].count,'ROW_COUNT:'+t);
  const thread=B.adoption_chat_threads.find(x=>x.id===f.thread),participant=B.adoption_chat_participants.find(x=>x.thread_id===f.thread&&x.user_id===user);
  check(thread?.request_id===f.request&&thread.adopter_user_id===f.users.owner_adopter&&thread.shelter_id===f.users.shelter_A&&Boolean(thread.closed_at)===(p.state==='closed'),'FIXTURE_THREAD_BINDING');
  check(B.adoption_chat_participants.length===2&&B.adoption_chat_participants.some(x=>x.user_id===f.users.owner_adopter&&x.role==='adopter')&&B.adoption_chat_participants.some(x=>x.user_id===f.users.shelter_A&&x.role==='shelter'),'FIXTURE_PARTICIPANTS');
  check(eq(B.adoption_chat_messages.map(x=>x.id).sort(),p.state==='empty'?[]:[...f.messages].sort())&&B.adoption_chat_messages.every(x=>x.thread_id===f.thread&&x.body===`Seed ${f.messages.indexOf(x.id)+1}`&&x.sender_user_id===f.users[f.messages.indexOf(x.id)===1?'shelter_A':'owner_adopter']),'FIXTURE_MESSAGES');
  check(B.idempotency_records.length===0&&B.outbox_events.length===0,'CLEAN_WRITE_PRECONDITION');
  const success=r.responses.find(x=>x.status<400),write=!!success&&p.kind==='message',read=!!success&&p.kind==='read';
  const changed=write?['adoption_chat_messages','adoption_chat_threads','media_assets','outbox_events','idempotency_records']:read?['adoption_chat_participants']:[];
  for(const t of contract.tables)if(!changed.includes(t))check(eq(s.before[t],s.after[t]),'UNCHANGED_TABLE:'+t);
  const time=v=>Date.parse(iso(v))>=Date.parse(s.startedDb)-1&&Date.parse(iso(v))<=Date.parse(s.endedDb)+1;
  for(let i=0;i<r.responses.length;i++){
    const x=r.responses[i],body=x.body;
    if(x.status>=400){check(body.success===false&&body.error?.code===p.expectedErrors[i]&&typeof body.requestId==='string'&&typeof body.error?.message==='string','SAFE_TYPED_ERROR');check(Object.keys(body).every(k=>['success','error','requestId'].includes(k))&&Object.keys(body.error).every(k=>['code','message','field'].includes(k)),'SAFE_ERROR_KEYS');continue;}
    check(x.cacheControl==='no-store','CACHE_PRIVACY');
    check(eq(Object.keys(body).sort(),p.kind==='thread'?['data','pageInfo','thread']:['data']),'EXACT_ENVELOPE');
    if(p.kind==='thread'){
      const desc=[...B.adoption_chat_messages].sort((a,b)=>Number(b.sequence_no)-Number(a.sequence_no)),limit=p.state==='pagination'?1:20,page=desc.slice(0,limit),more=desc.length>limit;
      const unread=desc.filter(m=>m.sender_user_id!==user&&Number(m.sequence_no)>Number(participant.last_read_sequence)).length;
      check(eq(body.data,[...page].reverse().map(m=>projectChatMessage(m,B.media_assets))),'EXACT_MESSAGE_PROJECTION');
      check(eq(body.thread,{threadId:f.thread,requestId:f.request,participantRole:participant.role,lastReadAt:iso(participant.last_read_at),unreadCount:unread,...(thread.closed_at?{closedAt:iso(thread.closed_at)}:{})}),'EXACT_THREAD_PRIVACY_UNREAD');
      check(eq(Object.keys(body.pageInfo).sort(),['hasMore','limit','nextCursor'])&&body.pageInfo.limit===limit&&body.pageInfo.hasMore===more&&(more?typeof body.pageInfo.nextCursor==='string':body.pageInfo.nextCursor===null),'PAGE_INFO');
      if(more){const last=page.at(-1);check(eq(JSON.parse(Buffer.from(body.pageInfo.nextCursor,'base64url').toString()),{version:1,threadId:f.thread,position:{sequence:String(last.sequence_no),createdAt:iso(last.created_at),messageId:last.id}}),'CURSOR_THREAD_LAST_ROW');}
    }else if(p.kind==='read'){
      const self=A.adoption_chat_participants.find(x=>x.thread_id===f.thread&&x.user_id===user),target=B.adoption_chat_messages.find(x=>x.id===p.payload.throughMessageId),advance=Number(target.sequence_no)>Number(participant.last_read_sequence);
      const expected={...participant,...(advance?{last_read_at:target.created_at,last_read_sequence:target.sequence_no,updated_at:self.updated_at}:{})};
      check(eq(self,expected)&&(!advance||time(self.updated_at)),'EXACT_MONOTONIC_SELF_READ');
      check(eq(B.adoption_chat_participants.filter(x=>x.user_id!==user),A.adoption_chat_participants.filter(x=>x.user_id!==user)),'OTHER_PARTICIPANT_UNCHANGED');
      check(eq(body.data,{threadId:f.thread,lastReadAt:iso(self.last_read_at),unreadCount:B.adoption_chat_messages.filter(m=>m.sender_user_id!==user&&Number(m.sequence_no)>Number(self.last_read_sequence)).length}),'EXACT_READ_STATE');
    }
  }
  if(write){
    const data=success.body.data,m=A.adoption_chat_messages.find(x=>!B.adoption_chat_messages.some(y=>y.id===x.id)),ev=A.outbox_events[0],rec=A.idempotency_records[0],afterThread=A.adoption_chat_threads.find(x=>x.id===f.thread);
    check(A.adoption_chat_messages.length===B.adoption_chat_messages.length+1&&m?.id===data.messageId&&m.thread_id===f.thread&&m.sender_user_id===user&&m.body===p.payload.body.trim()&&time(m.created_at)&&m.created_at===m.updated_at&&Number(m.sequence_no)>Math.max(0,...B.adoption_chat_messages.map(x=>Number(x.sequence_no))),'ONE_BOUND_MESSAGE');
    check(eq(data,projectChatMessage(m,A.media_assets)),'EXACT_WRITE_PROJECTION');
    check(B.adoption_chat_messages.every(old=>A.adoption_chat_messages.some(x=>eq(x,old))),'OLD_MESSAGES_UNCHANGED');
    check(eq(afterThread,{...thread,updated_at:m.created_at})&&A.adoption_chat_threads.length===B.adoption_chat_threads.length,'ONLY_THREAD_TIMESTAMP');
    check(A.media_assets.length===B.media_assets.length,'MEDIA_CARDINALITY');
    for(const old of B.media_assets){const current=A.media_assets.find(x=>x.id===old.id),attached=p.payload.mediaIds.includes(old.id);check(attached?eq(current,{...old,adoption_chat_message_id:m.id,position:p.payload.mediaIds.indexOf(old.id),status:'attached',updated_at:current.updated_at})&&old.owner_user_id===user&&old.status==='verified'&&time(current.updated_at):eq(current,old),'ATOMIC_MEDIA_OWNER_ATTACH');}
    check(A.outbox_events.length===1&&ev?.topic==='adoption.chat'&&ev.event_type==='adoption.chat_message_created.v1'&&ev.aggregate_type==='adoption_chat_message'&&ev.aggregate_id===m.id&&ev.actor_user_id===user&&ev.dedupe_key===`adoption.chat_message_created.v1:${m.id}`&&eq(ev.payload,{messageId:m.id,threadId:f.thread,requestId:f.request,senderUserId:user,recipientUserId:f.users[p.role==='owner_adopter'?'shelter_A':'owner_adopter'],mediaCount:p.payload.mediaIds.length})&&ev.occurred_at===m.created_at&&ev.available_at===m.created_at&&ev.processed_at===null&&ev.attempts===0,'EXACT_ONE_OUTBOX');
    check(A.idempotency_records.length===1&&rec?.user_id===user&&rec.method==='POST'&&rec.normalized_path===p.url&&rec.key_hash===sha(p.idempotencyKey)&&rec.request_hash===sha(JSON.stringify({body:p.payload.body.trim(),mediaIds:p.payload.mediaIds}))&&rec.response_status===201&&eq(rec.response_body,data)&&time(rec.created_at)&&Date.parse(iso(rec.expires_at))-Date.parse(iso(rec.created_at))===86400000,'EXACT_IDEMPOTENCY_SCOPE_TTL');
    for(const x of r.responses.filter(x=>x.status===201))check(eq(x.body,success.body),'REPLAY_CONCURRENT_SINGLE_OUTCOME');
  }
  return {verdict:errors.length?'PARTIAL':'PASS',errors,assertions};
}
