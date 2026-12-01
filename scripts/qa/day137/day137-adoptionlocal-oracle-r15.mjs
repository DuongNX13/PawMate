import { isDeepStrictEqual as eq } from 'node:util';
import { createHash } from 'node:crypto';
import { snapshotContract } from './day137-public-sql-r8b.mjs';
import { iso } from './day137-notifications-oracle-r9b.mjs';
const sha = s => createHash('sha256').update(s).digest('hex');
const rowTables = ['adoption_listings', 'adoption_decisions', 'adoption_requests', 'adoption_chat_threads', 'adoption_chat_participants', 'media_assets', 'outbox_events', 'idempotency_records'];
export const adoptionRowsQuery = `SELECT jsonb_build_object(${rowTables.map(t => `'${t}',(SELECT coalesce(jsonb_agg(row_to_json(t) ORDER BY row_to_json(t)::text),'[]') FROM ${t} t)`).join(',')});`;
const compact = v => JSON.parse(JSON.stringify(v));
const uuid = v => typeof v === 'string' && /^[a-f0-9-]{36}$/.test(v);
export function projectAdoptionListing(l, media, detail, viewer) {
  const m = media.find(m => m.id === l.hero_media_id);
  return compact({ listingId: l.id, petName: l.pet_name, species: ['cat', 'dog'].includes(l.species) ? l.species : 'other', ageLabel: l.age_label, status: l.status, shelterId: l.shelter_id, heroMedia: { mediaId: m.id, ownerUserId: m.owner_user_id, purpose: m.purpose, mimeType: m.mime_type, sizeBytes: Number(m.size_bytes), sha256: m.sha256, status: m.status, createdAt: iso(m.created_at), publicUrl: m.public_url ?? undefined, width: m.width ?? undefined, height: m.height ?? undefined, durationSeconds: m.duration_seconds === null ? undefined : Number(m.duration_seconds) }, traits: l.traits, createdAt: iso(l.created_at), breed: l.breed || undefined, healthBadges: detail || l.health_badges.length ? l.health_badges : undefined, verificationBadges: detail || l.verification_badges.length ? l.verification_badges : undefined, ...(detail ? { viewerPermissions: { canLike: l.status === 'available' && l.shelter_id !== viewer, canRequest: l.status === 'available' && l.shelter_id !== viewer, canManageListing: l.shelter_id === viewer }, description: l.description || undefined } : {}) });
}
export function validateAdoptionLocalCase({ planned: p, actual: c, raw: r, sql: s, fixture: f, runId, sourceFingerprint, producerHash, schema }) {
  const errors = []; let assertions = 0; const check = (v, n) => { assertions++; if (!v) errors.push(n); };
  for (const x of [c, r, s]) check(x.id === p.id && x.runId === runId && x.sourceFingerprint === sourceFingerprint && x.producerHash === producerHash && x.method === p.method && x.url === p.url && x.role === p.role && x.state === p.state, 'IDENTITY');
  const contract = snapshotContract(schema);
  check(s.query === contract.query && s.command.at(-1) === contract.query && s.rowQuery === adoptionRowsQuery && s.rowCommand.at(-1) === adoptionRowsQuery, 'EXACT_SQL_QUERY');
  check(eq(Object.keys(s.before).sort(), [...contract.tables].sort()) && eq(Object.keys(s.after).sort(), [...contract.tables].sort()), 'FULL_TABLE_SET');
  check(eq(r.responses.map(x => x.status), p.expectedStatuses), 'STATUSES');
  check(Date.parse(s.endedDb) >= Date.parse(s.startedDb), 'DB_TIME');
  const B = s.rowsBefore, A = s.rowsAfter;
  for (const t of rowTables) check(B[t].length === s.before[t].count && A[t].length === s.after[t].count, 'ROW_COUNT:' + t);
  check(eq(B.adoption_listings.map(l => l.id).sort(), Object.values(f.listings).sort()), 'LISTING_FIXTURE_IDS');
  for (const [key, id] of Object.entries(f.listings)) {
    const l = B.adoption_listings.find(l => l.id === id), expected = f.listingValues[key], m = B.media_assets.find(m => m.id === l.hero_media_id);
    check(l.shelter_id === f.users[expected.role] && l.pet_name === expected.petName && l.species === expected.species && l.age_label === '2 years' && l.breed === 'Fixture breed' && l.description === 'Synthetic adoption fixture' && eq(l.traits, ['friendly']) && eq(l.health_badges, ['vaccinated']) && eq(l.verification_badges, ['verified_shelter']), 'SEED_LISTING_FIELDS');
    check(m.id === f.media[key] && m.owner_user_id === l.shelter_id && m.purpose === 'adoption_listing' && m.status === 'attached' && m.size_bytes === 123 && m.sha256 === 'a'.repeat(64) && m.public_url === `https://fixtures.invalid/${f.media[key]}.jpg`, 'SEED_MEDIA_FIELDS');
  }
  check(B.adoption_requests.every(x => Object.values(f.seedRequests).includes(x.id)), 'NO_PRIOR_RECIPE_REQUEST');
  const user = f.users[p.role], responses = r.responses, success = responses.find(x => x.status < 400), writeSuccess = !!success && ['decision', 'request'].includes(p.kind);
  const changed = writeSuccess ? p.kind === 'decision' ? ['adoption_decisions', 'idempotency_records'] : ['adoption_requests', 'adoption_chat_threads', 'adoption_chat_participants', 'outbox_events', 'idempotency_records'] : [];
  for (const t of contract.tables) if (!changed.includes(t)) check(eq(s.before[t], s.after[t]), 'UNCHANGED_TABLE:' + t);
  for (const t of changed) for (const old of B[t]) check(A[t].some(x => eq(x, old)), 'EXISTING_ROW_UNCHANGED:' + t);
  for (let i = 0; i < responses.length; i++) {
    const response = responses[i], body = response.body;
    if (response.status >= 400) {
      check(body.success === false && body.error?.code === p.expectedErrors[i] && typeof body.error.message === 'string' && typeof body.requestId === 'string', 'SAFE_TYPED_ERROR');
      check(Object.keys(body).every(k => ['success', 'error', 'requestId'].includes(k)) && Object.keys(body.error).every(k => ['code', 'message', 'field'].includes(k)), 'SAFE_ERROR_KEYS');
      continue;
    }
    check(response.cacheControl === 'no-store', 'CACHE_PRIVACY');
    check(eq(Object.keys(body).sort(), p.kind === 'list' ? ['data', 'pageInfo'] : ['data']), 'EXACT_ENVELOPE');
    if (p.kind === 'list') {
      const visible = B.adoption_listings.filter(l => l.deleted_at === null && l.status === 'available' && l.shelter_id !== user && !B.adoption_decisions.some(d => d.listing_id === l.id && d.adopter_user_id === user) && (p.state !== 'filtered' || !['cat', 'dog'].includes(l.species))).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id));
      const limit = p.state === 'pagination' ? 1 : 20, page = visible.slice(0, limit), more = visible.length > limit;
      check(eq(body.data, page.map(l => projectAdoptionListing(l, B.media_assets, false, user))), 'EXACT_CALLER_LIST');
      check(body.pageInfo.limit === limit && body.pageInfo.hasMore === more && (more ? typeof body.pageInfo.nextCursor === 'string' : body.pageInfo.nextCursor === null), 'PAGE_INFO');
      if (more) { const cursor = JSON.parse(Buffer.from(body.pageInfo.nextCursor, 'base64url').toString()); check(eq(cursor, { version: 1, filterFingerprint: sha(JSON.stringify({ species: null, ageGroup: null, latitude: null, longitude: null, distanceKm: null, sort: 'curated' })), position: { sort: 'curated', createdAt: iso(page.at(-1).created_at), listingId: page.at(-1).id } }), 'CURSOR_BOUND_FILTER_LAST_ROW'); }
    } else if (p.kind === 'detail') check(eq(body.data, projectAdoptionListing(B.adoption_listings.find(l => l.id === p.targetId), B.media_assets, true, user)), 'EXACT_DETAIL_PERMISSION');
    else if (p.kind === 'requests') {
      const expected = B.adoption_requests.filter(x => x.adopter_user_id === user).sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at) || b.id.localeCompare(a.id)).map(x => { const l = B.adoption_listings.find(l => l.id === x.listing_id), thread = B.adoption_chat_threads.find(t => t.request_id === x.id); return compact({ requestId: x.id, listingId: x.listing_id, petName: l.pet_name, status: x.status, listingAvailability: l.deleted_at !== null ? 'deleted' : l.status === 'closed' ? 'expired' : l.status === 'available' ? 'available' : 'unavailable', threadId: thread?.id, createdAt: iso(x.created_at), updatedAt: iso(x.updated_at) }); });
      check(eq(body.data, expected), 'EXACT_MY_REQUESTS_PRIVACY');
    }
  }
  if (writeSuccess) {
    const time = v => Date.parse(iso(v)) >= Date.parse(s.startedDb) - 1 && Date.parse(iso(v)) <= Date.parse(s.endedDb) + 1;
    const data = success.body.data, records = A.idempotency_records.filter(x => !B.idempotency_records.some(y => y.id === x.id));
    check(records.length === 1, 'ONE_IDEMPOTENCY_RECORD');
    const record = records[0];
    check(record.user_id === user && record.method === 'POST' && record.normalized_path === p.url && record.key_hash === sha(p.idempotencyKey) && record.response_status === 201 && eq(record.response_body, data) && time(record.created_at) && Date.parse(iso(record.expires_at)) - Date.parse(iso(record.created_at)) === 86400000, 'EXACT_IDEMPOTENCY_SCOPE_RESPONSE_TTL');
    const canonical = Object.fromEntries(Object.entries(p.payload).sort(([a], [b]) => a.localeCompare(b)));
    check(record.request_hash === sha(JSON.stringify(canonical)), 'REQUEST_PAYLOAD_HASH');
    if (p.kind === 'decision') {
      const row = A.adoption_decisions.find(x => !B.adoption_decisions.some(y => y.id === x.id));
      check(A.adoption_decisions.length === B.adoption_decisions.length + 1 && row?.listing_id === p.targetId && row.adopter_user_id === user && row.decision === 'like' && time(row.created_at) && row.created_at === row.updated_at, 'ONE_CALLER_DECISION');
      check(eq(data, { listingId: row.listing_id, adopterUserId: row.adopter_user_id, decision: row.decision, createdAt: iso(row.created_at) }), 'EXACT_DECISION_RESPONSE');
    } else {
      const row = A.adoption_requests.find(x => x.id === data.requestId), thread = A.adoption_chat_threads.find(x => x.id === data.threadId), participants = A.adoption_chat_participants.filter(x => x.thread_id === thread?.id), event = A.outbox_events.find(x => x.aggregate_id === row?.id);
      check(A.adoption_requests.length === B.adoption_requests.length + 1 && uuid(row?.id) && row.listing_id === p.targetId && row.adopter_user_id === user && row.shelter_id === f.users.shelter_A && row.status === 'submitted' && row.commitment_accepted === true && row.living_condition === p.payload.livingCondition && row.pet_experience === p.payload.petExperience && row.care_plan === p.payload.carePlan && row.note === p.payload.note && time(row.created_at) && row.created_at === row.updated_at, 'EXACT_ONE_CALLER_REQUEST');
      check(eq(data, { requestId: row.id, listingId: row.listing_id, adopterUserId: row.adopter_user_id, shelterId: row.shelter_id, livingCondition: row.living_condition, petExperience: row.pet_experience, carePlan: row.care_plan, commitmentAccepted: true, status: row.status, threadId: thread.id, createdAt: iso(row.created_at), updatedAt: iso(row.updated_at), note: row.note }), 'EXACT_REQUEST_RESPONSE');
      check(A.adoption_chat_threads.length === B.adoption_chat_threads.length + 1 && thread.request_id === row.id && thread.adopter_user_id === user && thread.shelter_id === row.shelter_id && thread.closed_at === null && thread.created_at === row.created_at && thread.updated_at === row.created_at, 'ONE_BOUND_CHAT_THREAD');
      check(A.adoption_chat_participants.length === B.adoption_chat_participants.length + 2 && participants.length === 2 && participants.some(x => x.user_id === user && x.role === 'adopter') && participants.some(x => x.user_id === row.shelter_id && x.role === 'shelter') && participants.every(x => x.last_read_sequence === 0 && x.last_read_at === row.created_at && x.created_at === row.created_at && x.updated_at === row.created_at), 'EXACT_TWO_PARTICIPANTS');
      check(A.outbox_events.length === B.outbox_events.length + 1 && event.topic === 'adoption' && event.event_type === 'adoption.request_submitted.v1' && event.aggregate_type === 'adoption_request' && event.actor_user_id === user && event.dedupe_key === `adoption.request_submitted.v1:${row.id}` && eq(event.payload, { requestId: row.id, listingId: row.listing_id, adopterUserId: user, shelterId: row.shelter_id, threadId: thread.id }) && event.occurred_at === row.created_at && event.available_at === row.created_at && event.processed_at === null && event.attempts === 0, 'EXACT_ONE_OUTBOX');
    }
    for (const response of responses.filter(x => x.status === 201)) check(eq(response.body, success.body), 'REPLAY_OR_CONCURRENT_IDENTICAL');
  }
  return { verdict: errors.length ? 'PARTIAL' : 'PASS', errors, assertions };
}
