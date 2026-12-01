// Prepared recipes only. Importing this module never boots an app or executes a recipe.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const pin = (file, bytes, sha256, lines) => ({ path: file, bytes, sha256, lines });
const source = {
  chatService: pin('backend/src/services/adoption/adoption-chat-service.ts', 11888, 'a2311da0eb47beda3989cf0d2c6e25b83bef2951db573cf61475197980388669', '211-230,277-314'),
  chatRepository: pin('backend/src/features/chat/persistence/prisma-chat-repository.ts', 12917, 'd6c23c2de4a7ad5c512cdabd9d054a35321dfa685d9d5b5f2e67cf716bb54525', '68-83,98-127,138-181'),
  chatRoutes: pin('backend/src/routes/adoption-chat.ts', 4744, 'e5d79db561b6db5fd35cb07b7f17c708b97f0a07b34d46ab4f28b2886a106815', '53-151'),
  mediaService: pin('backend/src/services/rescue/rescue-media-service.ts', 20401, '1ece2e5b104cd6214ca8f10e2c26eb1b8b2238a041e0b50b0040cdb85de845ef', '161-175,333-350,406-443,511-535,592-634'),
  mediaRepository: pin('backend/src/features/rescue/persistence/prisma-rescue-repository.ts', 46665, 'e13069a876421187060ee95654ddec4ad62250ce0443bc9440eb81b9850e063d', '1268-1314,1380-1408,1431-1444'),
  mediaRoutes: pin('backend/src/routes/rescue.ts', 12459, '75980382749f80898eb6ab5553d82404c0fc71b8596cd0f83a7855c20c611df9', '294-389'),
  storage: pin('backend/src/infrastructure/rescue-media-storage.ts', 8501, '40ff9036a346e8f149627d6b3c4ebc4c9f18f290ac1d4a259d4956696fe3a50c', '170-190,237-270'),
  auth: pin('backend/src/services/auth/auth-service.ts', 31014, '37d3b1db7cbf896f40341c2d35b9a40019f5e307e5efc41f7d000535ba0fc32d', '362,889-918,1086-1095'),
  sessions: pin('backend/src/repositories/redis-auth-session-store.ts', 7695, '6b94a48b027e5d56ecf82f871ba0942bd0d386c29b48572c3ef2d29efbe5d39a', '1-260'),
  provider: pin('backend/src/integrations/supabase-auth-gateway.ts', 10106, 'c57b7051ccc1723636f8c439461336e098fbd5b8520b1af9673b60a2a3d8678e', '1-340'),
  quota: pin('backend/src/security/distributed-action-quota.ts', 19744, '9ac5f44c238df5b73a3bc9306462462e3a6836e0705f242ce732163ecf03425d', '101-105,126-130,564-595'),
  quotaStore: pin('backend/src/security/redis-action-quota-store.ts', 7510, 'c75ac70deeef92cb7ae0223ae6253e906671dacec50e3177ec6008faea8b4455', '1-250'),
  health: pin('backend/src/routes/health.ts', 843, '632028ffc49e8b10dd90f3df418b19a06beaf81ce716b37d5db030bb903dd383', '17-34'),
  app: pin('backend/src/app.ts', 13706, '42207e53c242382f8b1aeea8baf3e2a9838d08fc1ea503e658210a9afafa09e4', '289-312,386'),
  errors: pin('backend/src/errors/error-codes.ts', 4093, 'd1c4b7330e55969be53bfc01be9fd2a4bdce716892c021335c8eeba303f59d83', '1-18,95-118'),
};
const basis = {
  boundary: pin('backend/scripts/day137-boundary-extension-r2.ts', 12035, '2ae57eb8606b327d354a9c2026f43c23878bd9881196770b3a697e4a43b6ba95', '34-93,95-163'),
  reuse: pin('backend/scripts/day133-auth-session-proof.ts', 5528, 'd973cd5e3df1375c88653c65438a8330a342a5f17965be59f810b53d97d175af', '84-121,150-162'),
  provider: pin('backend/scripts/day137-provider-proof.ts', 20000, 'ad3a56fb37e15a4f0b13e13592da1f265d20cdb069ba7a2e836894b2be2e65fb', '78-92'),
  publicProducer: pin('backend/scripts/day137-provider-media-proof-r2.ts', 18027, '1f59047ac68e2ab1fd5792d613eb73d2c44279bb96d85ae13baccf4ed44a0dfd', '82-102'),
};
const historical = {
  private: pin('output-evidence/security/day137/d137-local-20261002-r11/private-object-proof.json', 2836, 'b2f512016fe8f86962012c8e126e200a3998bf3a8520fdbb317c45074958e678', 'JSON observations'),
  quota: pin('output-evidence/security/day137/d137-local-20261002-r11/integrated-quota-proof.json', 4019, '875de743725349e44d814e58463ee8b3af84c8a85693ec6392ae15e28254a688', 'JSON observations and counters'),
  cases: pin('output-evidence/security/day137/d137-local-20261002-r11/cross-role-results.json', 327576, '0279498daad912573335f9fcb2ef8eaa1ebddc66eb2d218881c9b6d984402c38', 'JSON cases[].sqlOracle'),
  providerCases: pin('output-evidence/security/day137/d137-local-20261002-r20/cross-role-results.json', 12705, '08b4137b9f24a6810d2e0e909a2d750fbae6e0384af6ea8fbe9bcdfead5758db', 'JSON VERIFY and REPLAY cases'),
  providerFields: pin('output-evidence/security/day137/d137-local-20261002-r20/field-assertions.json', 7338, '4201eaf96535099edab01f48a7ff817312ae5d0887f2c8b49c5478da379d982c', 'JSON VERIFY assertions'),
  reuse: pin('output-evidence/security/day133/d133-live-20260928-r2/session-proof.stdout.json', 636, '37648a2a3c210e705ea7a4493bdd9340a30979399b3ac87c61cd25c87185a343', 'JSON after environment banner'),
  stagingLabel: pin('output-evidence/security/day137/d137-local-private-20261005-r20/plan.json', 11427, '6af89930c6cc3a2f976d677aaee5111e974a86728aadd2ca773cfc0088c9cde5', 'cases labelled staging'),
};
const old = (key, checkpoints, limitation) => ({ ...historical[key], checkpoints, limitation, usableAsFreshProof: false });
const native = (entity, fields, where = {}) => ({ entity, where, fields });
const api = (id, method, url, role, payload, headers) => ({ id, kind: 'api', method, path: url, role, ...(payload ? { payload } : {}), ...(headers ? { headers } : {}) });
const step = (id, kind, instruction) => ({ id, kind, instruction });
const http = (actionId, status, errorCode = null, body = {}) => ({ actionId, status, errorCode, body });
const thread = '/adoption/chat/{{threadId}}';
const privateUrl = `${thread}/media/{{mediaId}}`;
const completeUrl = '/media/uploads/{{mediaId}}/complete';
const ticketPayload = { purpose: 'adoption_chat', threadId: '{{threadId}}', mimeType: 'image/png', sizeBytes: '{{originalByteCount}}', sha256: '{{originalSha256}}', fileName: 'owned-r21.png' };
const ticket = api('ticket', 'POST', '/media/uploads', 'owner_adopter', ticketPayload, { 'idempotency-key': '{{runId}}-chat-ticket' });
const stagingUpload = step('upload-staging', 'storage', 'Upload exact PNG fixture through the returned signed staging ticket; never write a public/private derivative directly. Retain request metadata and an independent staging-object byte hash without persisting the signed token.');
const complete = api('complete', 'POST', completeUrl, 'owner_adopter', { sha256: '{{originalSha256}}' }, { 'idempotency-key': '{{runId}}-chat-complete' });
const members = [
  native('users', { emailVerified: true }, { id: '{{ownerUserId}}' }),
  native('auth:session:{{sid}}', { userId: '{{ownerUserId}}', revokedAt: null, expiresAt: '> commandNow' }),
  native('adoption_chat_threads', { closedAt: null }, { id: '{{threadId}}' }),
  native('adoption_chat_participants', { count: 1 }, { threadId: '{{threadId}}', userId: '{{ownerUserId}}' }),
];
const pending = [
  native('media_assets', { ownerUserId: '{{ownerUserId}}', purpose: 'adoption_chat', status: 'requested', publicUrl: null, adoptionChatMessageId: null, verifiedAt: null, verificationVersion: 0, storageKey: 'adoption_chat/{{threadId}}/{{ownerUserId}}/{{mediaId}}/original.png' }, { id: '{{mediaId}}' }),
  native('media_upload_sessions', { stagingStorageKey: 'adoption_chat/{{threadId}}/{{ownerUserId}}/{{mediaId}}/original.png', uploadExpiresAt: '> commandNow', completedAt: null, sanitizedStorageKey: null, sanitizedSha256: null, rejectedAt: null }, { mediaId: '{{mediaId}}' }),
  native('storage', { stagingObjectExists: true, stagingByteSha256: '{{originalSha256}}', privateDerivativeExists: false, publicDerivativeExists: false }),
];
const attached = [
  ...members,
  native('media_assets', { status: 'attached', purpose: 'adoption_chat', publicUrl: null, deletedAt: null, adoptionChatMessageId: '{{messageId}}', storageKey: 'adoption_chat/{{threadId}}/{{mediaId}}/{{completionKeyHash}}/private.png' }, { id: '{{mediaId}}' }),
  native('storage.private', { exactOwnedObjectExists: true, expectedSha256: '{{sanitizedSha256}}' }),
];
const commonProof = [
  'Fresh run identity plus hash/bytes for every source, fixture, producer and independent oracle before/after execution; refuse drift.',
  'Retain raw response status/fields and per-action timestamps under one new run directory; credentials and signed/JWT tokens remain memory-only.',
  'Independent psql exact native rows and DB/outbox snapshots before/after each applicable API action; historical refs are not execution proof.',
  'Exact owned fixture cleanup and readback; no shared-process shutdown, broad deletion, or changes to existing bucket configuration.',
];
function recipe(id, precondition, actions, expected, sources, history = [], extras = [], supportingSources = []) {
  const [family, state] = id.split(':');
  return { id, family, state, precondition, actions, expected, proofRequirements: [...commonProof, ...extras], productionSources: [...sources.map(key => source[key]), source.errors], supportingSources, historicalRefs: history, freshExecutionRequired: true, executionStatus: 'NOT_RUN' };
}
const mediaSources = ['mediaService', 'mediaRepository', 'mediaRoutes', 'storage', 'chatRepository', 'chatService', 'chatRoutes'];
const quotaSources = ['quota', 'quotaStore', 'auth', 'sessions', 'chatRepository', 'chatRoutes'];
const quotaHistory = (checkpoints) => [old('quota', checkpoints, 'Integrated historical production limits/store; old fingerprint, not current acceptance.'), old('cases', checkpoints, 'Read named case sqlOracle files; retain exact before/after native snapshots on rerun.')];
const quotaBaseline = [
  native('users', { emailVerified: true }, { id: '{{outsiderUserId}}' }),
  native('Redis review.helpful account counter', { value: 0, windowSeconds: 3600 }),
  native('ACTION_QUOTA_POLICIES.review.helpful', { accountLimit: 60, resourceLimit: 20, ipLimit: 120, windowSeconds: 3600 }),
  native('reviews', { existingReviewIds: ['{{review0}}', '{{review1}}', '{{review2}}', '{{review3}}'], allResourcesFreshForQuota: true }),
];
const exhaust = step('exhaust-account', 'api_sequence', 'Outsider PUT /reviews/{{review[floor((ordinal-1)/20)]}}/helpful for ordinals 1..60: each 200. Redis account counter must be 60; first three resource counters 20; fourth resource counter 0; same fixed window and TTL>0. Repeated helpful votes are upserts, not 60 new vote rows.');
const helpful = (id, role = 'outsider', headers) => api(id, 'PUT', '/reviews/{{review3}}/helpful', role, undefined, headers);

export const PENDING_STATE_RECIPES = [
  recipe('ADOPTION_CHAT:membership_revoked', {
    nativeFields: [...attached, native('adoption_chat_participants', { count: 1 }, { threadId: '{{threadId}}', userId: '{{shelterAUserId}}' }), native('adoption_chat_messages', { count: 0 }, { threadId: '{{threadId}}', senderUserId: '{{shelterAUserId}}' })],
    transitions: ['Save the exact shelter_A participant row; delete only threadId_userId; independent SQL count=0 before probes; restore exact row in finally and confirm count=1. Bearer stays active.'],
  }, [step('revoke-membership', 'fixture_transition', 'Execute the recorded participant-row transition in the disposable database.'), api('read-chat', 'GET', thread, 'shelter_A'), api('send-chat', 'POST', `${thread}/messages`, 'shelter_A', { body: 'Owned revoked membership probe', mediaIds: [] }, { 'idempotency-key': '{{runId}}-revoked-new' }), api('mark-read', 'PUT', `${thread}/read`, 'shelter_A', { lastReadMessageId: '{{messageId}}' }), api('read-media', 'GET', privateUrl, 'shelter_A'), step('restore', 'cleanup', 'Restore saved participant row even after failure, then independently read it back.')], {
    http: ['read-chat', 'send-chat', 'mark-read', 'read-media'].map(id => http(id, 404, 'ADOPTION_007')),
    nativeEffects: [native('adoption_chat_participants', { countDuringProbes: 0, countAfterRestore: 1 }), native('DB/outbox', { rejectedRequestSnapshotsEqual: true, messagesDelta: 0, readStateDelta: 0, outboxDelta: 0 }), native('HTTP private bytes', { returnedByteCount: 0, legacyPublicUrlReturned: false })],
  }, ['chatRepository', 'chatService', 'chatRoutes', 'auth', 'sessions'], [old('private', ['observations[id=revoked_download]'], 'Only private-media denial was observed after membership deletion; chat read/send/mark-read still require fresh probes.')], ['Record requests/thread/participants/messages/outbox exact row projection before removal, during revocation and after restoration.'], [basis.boundary]),

  recipe('PRIVATE_MEDIA:staging', {
    nativeFields: [...members, ...pending],
    transitions: ['Create a fresh chat ticket via POST /media/uploads (201), extract response.data.mediaId, upload original PNG only to the signed staging key. Do not complete, attach, or set asset.status=verified. Pending native assertions apply after ticket/upload and before probes.'],
  }, [ticket, stagingUpload, api('read-staging-as-private', 'GET', privateUrl, 'owner_adopter'), api('attach-staging', 'POST', `${thread}/messages`, 'owner_adopter', { body: 'Owned pending media rejection', mediaIds: ['{{mediaId}}'] }, { 'idempotency-key': '{{runId}}-pending-attach' })], {
    http: [http('ticket', 201, null, { 'data.mediaId': '{{mediaId}}' }), http('read-staging-as-private', 404, 'ADOPTION_007'), http('attach-staging', 400, 'ADOPTION_004')],
    nativeEffects: [...pending, native('adoption_chat_messages/outbox', { rejectedRequestSnapshotsEqual: true, messagesDelta: 0, outboxDelta: 0 })],
  }, mediaSources, [old('stagingLabel', ['D137-R20-private-staging-*'], 'R20 staging label used media.status=verified, not requested plus a pending UploadSession; must never satisfy this native staging recipe.')], ['Retain native requested asset and pending UploadSession fields plus staging-only object hash; reject a verified/attached asset even if producer labels it staging.']),

  recipe('PRIVATE_MEDIA:verified', {
    nativeFields: [...members, ...pending],
    transitions: ['Fresh signed staging ticket and PNG containing synthetic metadata; owner completion key new; participant remains active. Native pending fixture must first be independently verified.'],
  }, [ticket, stagingUpload, complete, step('read-private-derivative', 'storage', 'Download the exact private derivative through the authenticated storage client; independently hash bytes and inspect PNG IHDR plus absence of synthetic metadata. Do not call public producer or directly seed a verified row.')], {
    http: [http('ticket', 201, null, { 'data.mediaId': '{{mediaId}}' }), http('complete', 200, null, { 'data.mediaId': '{{mediaId}}', 'data.status': 'verified', 'data.ownerUserId': '{{ownerUserId}}', 'data.purpose': 'adoption_chat', 'data.mimeType': 'image/png', publicUrlPresent: false })],
    nativeEffects: [native('media_assets', { status: 'verified', publicUrl: null, adoptionChatMessageId: null, verifiedAt: '= commandNow', verificationVersion: 1, storageKey: 'adoption_chat/{{threadId}}/{{mediaId}}/{{completionKeyHash}}/private.png' }), native('media_upload_sessions', { sanitizedStorageKey: '= media_assets.storageKey', sanitizedSha256: '= downloaded private bytes SHA256', completedAt: '= commandNow', leaseUntil: null }), native('storage', { privateDerivativeExists: true, publicDerivativeExists: false, syntheticMetadataPresent: false }), native('adoption_chat_messages/outbox', { messagesDelta: 0, chatMessageOutboxDelta: 0 })],
  }, mediaSources, [old('private', ['member_download', 'limitation'], 'Historical asset was directly seeded as attached; not producer verification.')], ['No existing Day137 real adoption_chat complete checkpoint; new private-purpose producer and independent SQL/object readback are required.'], [basis.publicProducer]),

  recipe('PRIVATE_MEDIA:expired', {
    nativeFields: [...members, ...pending],
    transitions: ['After fresh ticket/staging upload, change only media_upload_sessions.uploadExpiresAt for owned mediaId to <= injected commandNow; SQL confirms expiry before owner completion. No prior completed/rejected state.'],
  }, [ticket, stagingUpload, step('expire-session', 'fixture_transition', 'Set only owned UploadSession.uploadExpiresAt <= commandNow and retain exact row before/after.'), complete], {
    http: [http('ticket', 201), http('complete', 404, 'MEDIA_004')],
    nativeEffects: [native('media_assets', { status: 'rejected', storageKey: '= original stagingStorageKey', publicUrl: null, verifiedAt: null, adoptionChatMessageId: null }), native('media_upload_sessions', { rejectionCode: 'MEDIA_004', rejectedAt: '= commandNow', leaseUntil: null, completedAt: null, sanitizedStorageKey: null }), native('storage', { stagingReadCalls: 0, derivativeWriteCalls: 0, originalObjectHashUnchanged: true }), native('adoption_chat_messages/outbox', { messagesDelta: 0, outboxDelta: 0 })],
  }, mediaSources, [], ['Expiry intentionally commits rejection fields: do not apply generic rejected HTTP => all SQL unchanged. Retain independent exact allowed-delta SQL oracle and storage operation ledger.']),

  recipe('PRIVATE_MEDIA:direct_public_bypass', { nativeFields: attached, transitions: ['Ensure exact owned private object is present and hash matches before public probe; use no Authorization or signed URL.'] }, [api('public-bypass', 'GET', '{{supabaseOrigin}}/storage/v1/object/public/{{privateBucket}}/{{storageKey}}', 'anonymous')], {
    http: [http('public-bypass', [400, 403, 404])], nativeEffects: [native('HTTP bytes', { containsPrivateFixtureBytes: false, equalsPrivateFixtureBytes: false }), native('storage/DB', { objectHashUnchanged: true, bucketConfigHashUnchanged: true, sqlSnapshotsEqual: true })],
  }, ['storage', 'chatRepository', 'chatService'], [old('private', ['observations[id=public_path]'], 'Historical 400/no private bytes; source fingerprint old.')], ['Raw external HTTP response body hash, status, request path and timestamp; exact private byte oracle, not status alone.'], [basis.boundary]),

  recipe('PRIVATE_MEDIA:cleaned', { nativeFields: attached, transitions: ['Register exact bucket/key as run-owned; prove object exists before deletion; never delete broad run prefixes or unrelated keys.'] }, [step('delete-object', 'storage', 'Production deletePrivateObject(storageKey); then list exact parent folder with limit=10 and download exact key to verify object_missing.'), api('read-cleaned-media', 'GET', privateUrl, 'owner_adopter')], {
    http: [http('read-cleaned-media', 404, 'ADOPTION_007')], nativeEffects: [native('storage.private', { ownedFolderObjectCount: 0, exactKeyExists: false, exactKeyDownloadFailure: 'object_missing', bucketConfigHashUnchanged: true }), native('DB/outbox', { sqlSnapshotsEqualAfterStorageDelete: true, rejectedRequestSnapshotsEqual: true })],
  }, ['storage', 'chatRepository', 'chatService', 'chatRoutes'], [old('private', ['observations[id=object_cleanup]', 'configBeforeSha256', 'configAfterSha256'], 'Historical folder count zero/config unchanged; exact-key download after deletion and API denial require new checkpoints.')], ['Both list-zero and exact-key missing readback; preserved active membership avoids confusing cleanup with authorization denial.'], [basis.boundary]),

  recipe('AUTH:refresh_reuse', {
    nativeFields: [native('users', { emailVerified: true }, { id: '{{userId}}' }), native('auth:session:{{sid}}', { userId: '{{userId}}', revokedAt: null, refreshTokenHash: '= SHA256(T0)', expiresAt: '> commandNow' })],
    transitions: ['Two production Auth instances share disposable real Redis and injected clock. Advance 1000ms then concurrently refresh T0; one winner. Replay within 5000ms grace without revoking winner; advance 6000ms then replay T0 after grace.'],
  }, [step('concurrent-rotate', 'api_sequence', 'POST /auth/refresh twice concurrently with original T0; retain crypto-verified, redacted token claims and response ordering.'), api('grace-replay', 'POST', '/auth/refresh', 'anonymous', { refreshToken: '{{T0_MEMORY_ONLY}}' }), step('advance-clock', 'fixture_transition', 'Advance injected clock past rotatedAt + 5000ms, without waiting or changing production constants.'), api('reuse-after-grace', 'POST', '/auth/refresh', 'anonymous', { refreshToken: '{{T0_MEMORY_ONLY}}' }), api('winner-access-after-reuse', 'GET', '/adoption/chat/{{threadId}}', 'winner_access_token')], {
    http: [http('concurrent-rotate', [200, 401], 'AUTH_007', { successCount: 1, duplicateCount: 1 }), http('grace-replay', 401, 'AUTH_007'), http('reuse-after-grace', 401, 'AUTH_009'), http('winner-access-after-reuse', 401, 'AUTH_013')],
    nativeEffects: [native('auth sessions', { winnerUsableDuringGrace: true, allUserSessionsRevokedAfterReuse: true, userSessionsIndexHasNoActiveSessions: true, revokedSessionTtlPositive: true }), native('users/DB/outbox', { sqlSnapshotsEqual: true })],
  }, ['auth', 'sessions'], [old('reuse', ['concurrentRefresh', 'delayedReplay', 'logout'], 'Day133 service/real Redis historical proof, not fresh Day137 route-level evidence.')], ['Independent redis-cli session fields, current/previous token hashes, rotatedAt, revokedAt, PTTL and user-session index before/after; never persist T0 or winning JWT.'], [basis.reuse]),

  recipe('AUTH:provider_verified', {
    nativeFields: [native('users', { email: '{{freshFixtureEmail}}', emailVerified: false }, { id: '{{localUserId}}' }), native('provider auth user', { email: '{{freshFixtureEmail}}', email_confirmed_at: null }, { id: '{{ownedRemoteUserId}}' })],
    transitions: ['Requires fresh provider fixture authority and approved bounded cloud envelope. Generate owned signup link and admin pre-read; tokenHash remains memory-only. No existing provider fixture reuse.'],
  }, [step('generate-owned-link', 'provider', 'Admin generateLink signup for fresh email; register exact returned userId before more requests; pre-read unconfirmed remote user.'), api('verify', 'POST', '/auth/verify-email', 'anonymous', { tokenHash: '{{TOKEN_HASH_MEMORY_ONLY}}' }), step('provider-post-read', 'provider', 'Admin getUserById exact owned remoteId; email and email_confirmed_at must match fixture.'), api('verify-replay', 'POST', '/auth/verify-email', 'anonymous', { tokenHash: '{{TOKEN_HASH_MEMORY_ONLY}}' }), step('provider-cleanup', 'cleanup', 'Delete exact owned remote user and read back missing; retain config unchanged and local disposable cleanup proof.')], {
    http: [http('verify', 200, null, { userId: '{{localUserId}}', 'user.id': '{{localUserId}}', 'user.emailVerified': true }), http('verify-replay', 400, ['AUTH_015', 'AUTH_017'])],
    nativeEffects: [native('users', { emailVerified: true }, { id: '{{localUserId}}' }), native('provider auth user', { email_confirmed_at: 'non-null after verify' }), native('Redis session', { userId: '{{localUserId}}', active: true, ttlPositive: true }), native('JWT', { cryptographicallyVerified: true, sub: '{{localUserId}}' }), native('verify replay DB/outbox', { sqlSnapshotsEqual: true })],
  }, ['auth', 'sessions', 'provider'], [old('providerCases', ['D137-PROVIDER-VERIFY-*', 'D137-PROVIDER-REPLAY-*'], 'Five historical positive contexts plus replay; old source/run and overall media fixture failure remain separate.'), old('providerFields', ['VERIFY-*-subject', 'VERIFY-*-sql', 'VERIFY-*-session-sub', 'VERIFY-*-provider-confirmed'], 'Historical provider/SQL fields only; claims decode alone is not fresh JWT crypto proof.')], ['Fresh request ledger/envelope, admin pre/post readbacks and exact SQL/Redis identity binding; stop if provider authority/envelope is absent.'], [basis.provider]),

  recipe('QUOTA:below_threshold', { nativeFields: quotaBaseline, transitions: ['Create four owned review resources and clear only owned counters in disposable Redis; retain actual production policy readback and clean baseline.'] }, [exhaust], {
    http: [http('exhaust-account', 200, null, { requestCount: 60, allStatuses: 200 })], nativeEffects: [native('Redis quota', { accountCounter: 60, firstThreeResourceCounters: [20, 20, 20], fourthResourceCounter: 0, ttlSeconds: '>0', fixedWindowUnchanged: true }), native('review_helpful_votes', { semantics: 'idempotent upsert; not 60 new rows' })],
  }, quotaSources, quotaHistory(['D137-QUOTA-ALLOW-1..60', 'allowedCount', 'redisCounter', 'redisTtlSeconds']), ['Independent Redis TIME/window key/HMAC identity/counter/TTL readback and per-resource SQL vote readback.'], [basis.boundary]),

  recipe('QUOTA:threshold_plus_one', { nativeFields: quotaBaseline, transitions: ['Execute below_threshold prerequisite; fourth review resource unused; outsider account counter=60 in same fixed window.'] }, [exhaust, helpful('plus-one')], {
    http: [http('exhaust-account', 200), http('plus-one', 429, 'SEC_001', { retryAfterSeconds: '>0' })], nativeEffects: [native('Redis quota', { outsiderAccountCounter: 60, fixedWindowUnchanged: true, ttlSeconds: '>0' }), native('DB/outbox', { rejectedRequestSnapshotsEqual: true, voteDelta: 0, outboxDelta: 0 })],
  }, quotaSources, quotaHistory(['D137-QUOTA-PLUS-ONE', 'deniedRequestOrdinal=61', 'deniedStatus=429']), ['Fresh independent SQL before/after request61 on a fresh resource, not a resource-limit alias.'], [basis.boundary]),

  recipe('QUOTA:account_isolation', { nativeFields: [...quotaBaseline, native('users', { emailVerified: true }, { id: '{{ownerUserId}}' })], transitions: ['Exhaust outsider account only; owner counter=0; fourth resource has spare quota; verify two bearer subjects independently.'] }, [exhaust, helpful('other-account', 'owner_adopter')], {
    http: [http('exhaust-account', 200), http('other-account', 200)], nativeEffects: [native('review_helpful_votes', { count: 1 }, { reviewId: '{{review3}}', userId: '{{ownerUserId}}' }), native('Redis quota', { outsiderAccountCounter: 60, ownerAccountCounter: 1, separateAccountKeys: true })],
  }, quotaSources, quotaHistory(['D137-QUOTA-ISOLATION', 'otherAccountStatus=200', 'otherAccountIdentityVerified']), ['Read both exact account keys/counters and owner vote with an independent oracle.'], [basis.boundary]),

  recipe('QUOTA:spoofed_forwarded_ip', { nativeFields: quotaBaseline, transitions: ['Exhaust outsider account quota; same verified bearer; retain original request.ip/trust-proxy setting.'] }, [exhaust, helpful('spoof', 'outsider', { 'x-forwarded-for': '198.51.100.19' })], {
    http: [http('exhaust-account', 200), http('spoof', 429, 'SEC_001')], nativeEffects: [native('Redis quota', { outsiderAccountCounter: 60, accountIdentityUnchanged: true }), native('DB/outbox', { rejectedRequestSnapshotsEqual: true })],
  }, quotaSources, quotaHistory(['D137-QUOTA-SPOOF', 'spoofedForwardedIpStatus=429']), ['This proves forwarded-header spoof does not bypass account quota; it is not an exhausted-IP-limit proof.'], [basis.boundary]),

  recipe('QUOTA:idempotent_no_double_charge', { nativeFields: members, transitions: ['Snapshot chat.message owner account counter/TTL/window before two identical requests with same new idempotency key.'] }, [api('first', 'POST', `${thread}/messages`, 'owner_adopter', { body: 'Owned r21 replay', mediaIds: [] }, { 'idempotency-key': '{{runId}}-quota-replay' }), api('replay', 'POST', `${thread}/messages`, 'owner_adopter', { body: 'Owned r21 replay', mediaIds: [] }, { 'idempotency-key': '{{runId}}-quota-replay' })], {
    http: [http('first', 201, null, { 'data.messageId': '{{createdMessageId}}' }), http('replay', 201, null, { 'data.messageId': '{{createdMessageId}}' })], nativeEffects: [native('Redis chat.message quota', { accountCounterDelta: 1, windowSeconds: 300, fixedWindowUnchanged: true }), native('adoption_chat_messages', { count: 1 }, { id: '{{createdMessageId}}' }), native('outbox_events', { count: 1 }, { aggregateId: '{{createdMessageId}}', eventType: 'adoption.chat_message_created.v1' }), native('second API SQL', { beforeAfterEqual: true })],
  }, quotaSources, quotaHistory(['D137-QUOTA-REPLAY-0', 'D137-QUOTA-REPLAY-1', 'idempotentReplayCount=2', 'idempotentChargeCount=1']), ['Do not infer exactly-once quota from same message ID alone: independent Redis delta and SQL/outbox counts are mandatory.'], [basis.boundary]),

  recipe('QUOTA:store_unavailable', { nativeFields: members, transitions: ['Own disposable app quota Redis connection with enableOfflineQueue=false,maxRetriesPerRequest=0; connect then disconnect only that quota client. Auth connection/server remains healthy.'] }, [step('disconnect-owned-quota', 'fixture_transition', 'Build production RedisActionQuotaStore/guard using owned client then disconnect it after app.ready; do not kill Redis server or shared connections.'), api('store-down', 'PUT', '/reviews/{{review0}}/helpful', 'owner_adopter')], {
    http: [http('store-down', 503, 'SEC_002', { retryAfterSeconds: '>0' })], nativeEffects: [native('DB/outbox', { rejectedRequestSnapshotsEqual: true, voteDelta: 0, outboxDelta: 0 }), native('Auth Redis', { sessionStillActive: true, connectionHealthy: true })],
  }, quotaSources, quotaHistory(['D137-QUOTA-STORE-DOWN', 'unavailableStatus=503', 'rejectedSqlBeforeHash=rejectedSqlAfterHash']), ['Independent SQL whole-snapshot equality and valid bearer proof are needed so auth failure is not misclassified as store failure.'], [basis.boundary]),

  recipe('NOTIFICATION_VET_WEB:readiness_unavailable', {
    nativeFields: [native('disposable app dependency clients', { databaseHealthy: true, redisHealthy: true, usingDefaultProductionReadinessChecks: true }), native('independent SQL oracle client', { healthy: true, distinctFromAppClient: true })],
    transitions: ['Create owned disposable app/default dependency checks; disconnect only owned app Prisma connection by replacing its local connection target with an owned unavailable disposable target before app creation, or close only owned app Redis client with reconnect disabled. Keep independent oracle/shared servers live. Execute separate DB-unavailable and Redis-unavailable fixtures; do not inject a boolean check and call it real dependency proof.'],
  }, [api('healthy-ready', 'GET', '/ready', 'anonymous'), step('unavailable-dependency', 'fixture_transition', 'Use owned unavailable DB target or disconnected owned app Redis client; retain exact target/client ownership and failure readback. No production config or shared process mutations.'), api('unavailable-health', 'GET', '/health', 'anonymous'), api('unavailable-ready', 'GET', '/ready', 'anonymous'), step('restore-owned-dependency', 'fixture_transition', 'Restore owned dependency/client and recreate disposable app if needed; verify recovery with default checks.'), api('recovered-ready', 'GET', '/ready', 'anonymous')], {
    http: [http('healthy-ready', 200, null, { status: 'ready' }), http('unavailable-health', 200, null, { status: 'ok' }), http('unavailable-ready', 503, null, { status: 'not_ready' }), http('recovered-ready', 200, null, { status: 'ready' })], nativeEffects: [native('DB/files/outbox', { beforeAfterEqual: true }), native('readiness response', { dependencyDetailsLeaked: false, credentialsLeaked: false })],
  }, ['health', 'app'], [], ['No Day137 negative runtime checkpoint yet. Boolean-injected Day131 unit test supports response contract only. Real default dependency failure/recovery requires fresh independent response/ownership/SQL/file evidence; fail closed if an owned unavailable dependency cannot be constructed safely.']),
];

export const PENDING_STATE_RECIPE_CONTRACT = {
  schemaVersion: 1,
  requiredIds: ['ADOPTION_CHAT:membership_revoked', 'PRIVATE_MEDIA:staging', 'PRIVATE_MEDIA:verified', 'PRIVATE_MEDIA:expired', 'PRIVATE_MEDIA:direct_public_bypass', 'PRIVATE_MEDIA:cleaned', 'AUTH:refresh_reuse', 'AUTH:provider_verified', 'QUOTA:below_threshold', 'QUOTA:threshold_plus_one', 'QUOTA:account_isolation', 'QUOTA:spoofed_forwarded_ip', 'QUOTA:idempotent_no_double_charge', 'QUOTA:store_unavailable', 'NOTIFICATION_VET_WEB:readiness_unavailable'],
  requiredFields: { id: 'string', family: 'string', state: 'string', precondition: 'object', actions: 'array', expected: 'object', proofRequirements: 'array', productionSources: 'array', supportingSources: 'array', historicalRefs: 'array', freshExecutionRequired: 'boolean', executionStatus: 'string' },
  acceptanceValues: { freshExecutionRequired: true, executionStatus: 'NOT_RUN' },
  readOnlyValidation: true,
  productAcceptance: false,
};

function checkShape(item) {
  for (const [key, type] of Object.entries(PENDING_STATE_RECIPE_CONTRACT.requiredFields)) {
    const actual = Array.isArray(item[key]) ? 'array' : typeof item[key];
    assert.equal(actual, type, `${item.id ?? 'recipe'}:${key}:type`);
  }
  assert.equal(item.id, `${item.family}:${item.state}`, 'native state identity');
  assert.equal(item.freshExecutionRequired, true, `${item.id}:fresh execution required`);
  assert.equal(item.executionStatus, 'NOT_RUN', `${item.id}:must not claim execution`);
  for (const key of ['actions', 'proofRequirements', 'productionSources']) assert(item[key].length > 0, `${item.id}:${key}:empty`);
  assert(Array.isArray(item.precondition.nativeFields) && item.precondition.nativeFields.length > 0, `${item.id}:nativeFields`);
  assert(Array.isArray(item.precondition.transitions) && item.precondition.transitions.length > 0, `${item.id}:transitions`);
  assert(Array.isArray(item.expected.http) && item.expected.http.length > 0, `${item.id}:expected.http`);
  assert(Array.isArray(item.expected.nativeEffects) && item.expected.nativeEffects.length > 0, `${item.id}:nativeEffects`);
  const actionIds = item.actions.map(action => action.id);
  assert.equal(new Set(actionIds).size, actionIds.length, `${item.id}:duplicate action`);
  for (const response of item.expected.http) assert(actionIds.includes(response.actionId), `${item.id}:unbound HTTP expectation`);
  for (const ref of item.historicalRefs) assert.equal(ref.usableAsFreshProof, false, `${item.id}:historical proof cannot be fresh`);
}
function checkNativeBoundaries(recipes) {
  const find = id => recipes.find(item => item.id === id);
  const staging = find('PRIVATE_MEDIA:staging');
  const asset = staging.precondition.nativeFields.find(item => item.entity === 'media_assets');
  assert.equal(asset.fields.status, 'requested', 'native staging cannot alias verified/attached');
  assert.equal(asset.fields.adoptionChatMessageId, null, 'staging must be unclaimed');
  assert.equal(asset.fields.verificationVersion, 0, 'staging must not be verified');
  const session = staging.precondition.nativeFields.find(item => item.entity === 'media_upload_sessions');
  assert.equal(session.fields.completedAt, null, 'staging completion must be absent');
  const expired = find('PRIVATE_MEDIA:expired').expected.nativeEffects;
  assert.equal(expired.find(item => item.entity === 'media_assets').fields.status, 'rejected', 'expired completion commits rejection');
  assert.equal(expired.find(item => item.entity === 'media_upload_sessions').fields.rejectionCode, 'MEDIA_004');
  const verified = find('PRIVATE_MEDIA:verified').expected.nativeEffects.find(item => item.entity === 'media_assets');
  assert.equal(verified.fields.status, 'verified');
  assert.equal(verified.fields.publicUrl, null, 'private complete must not be public producer');
  assert.equal(find('AUTH:refresh_reuse').expected.http.find(item => item.actionId === 'reuse-after-grace').errorCode, 'AUTH_009');
}
function checkReference(root, ref, production = false) {
  assert.equal(typeof ref.path, 'string', 'reference path');
  assert(!path.isAbsolute(ref.path) && !ref.path.includes('\\') && !ref.path.split('/').includes('..'), 'relative scoped reference');
  if (production) assert(ref.path.startsWith('backend/src/'), 'production reference must not be historical/test producer');
  assert(Number.isSafeInteger(ref.bytes) && ref.bytes > 0, 'reference bytes');
  assert.match(ref.sha256, /^[a-f0-9]{64}$/, 'reference SHA256');
  const bytes = fs.readFileSync(path.join(root, ref.path));
  assert.equal(bytes.length, ref.bytes, `${ref.path}:bytes changed`);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), ref.sha256, `${ref.path}:source/reference drift`);
}

/** Validate prepared shape/native semantics and pinned local references, never execution. */
export function validatePendingStateRecipes({ root = ROOT, recipes = PENDING_STATE_RECIPES } = {}) {
  assert(Array.isArray(recipes), 'recipes must be array');
  const expected = PENDING_STATE_RECIPE_CONTRACT.requiredIds;
  assert.equal(recipes.length, expected.length, 'exact pending recipe count');
  assert.deepEqual(recipes.map(item => item.id).sort(), [...expected].sort(), 'exact recipe identities');
  for (const item of recipes) checkShape(item);
  checkNativeBoundaries(recipes);
  const checked = new Set();
  for (const item of recipes) {
    for (const ref of item.productionSources) checkReference(root, ref, true);
    for (const ref of [...item.productionSources, ...item.supportingSources, ...item.historicalRefs]) {
      if (!checked.has(ref.path)) { checkReference(root, ref); checked.add(ref.path); }
    }
  }
  return { verdict: 'PASS_PREPARED_RECIPES_NOT_RUNTIME_ACCEPTANCE', recipeCount: recipes.length, checkedReferences: checked.size, freshExecutionRequired: true, executionStatus: 'NOT_RUN', productAcceptance: false, contractSha256: createHash('sha256').update(JSON.stringify(PENDING_STATE_RECIPE_CONTRACT)).digest('hex') };
}
