// Planning/source reconciliation only: never promotes old observations to PASS.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
export const roles = ['anonymous', 'owner_adopter', 'outsider', 'shelter_A', 'shelter_B'];
const member = role => ['owner_adopter', 'shelter_A'].includes(role);
const owner = role => role === 'owner_adopter';
const privateNotification = route => /\/notifications\/:notificationId/.test(route.path);
const petResource = route => route.path.startsWith('/pets/:petId');
const publicRoute = route => route.path.startsWith('/assets/') ||
  ['/health', '/ready', '/', '/auth/callback'].includes(route.path) ||
  (route.method === 'GET' && route.path.startsWith('/vets/')) ||
  (route.method === 'GET' && ['/rescue/cases', '/rescue/cases/:caseId'].includes(route.path));

export function classify(route) {
  if (route.path.startsWith('/auth/') && route.path !== '/auth/callback') return 'payload_authentication';
  if (publicRoute(route)) return 'public_read';
  if (petResource(route)) return 'pet_ownership';
  if (privateNotification(route)) return 'notification_ownership';
  if (route.path.startsWith('/adoption/chat/')) return 'thread_membership';
  if (route.path === '/adoption/listings/:listingId/requests') return 'adoption_request';
  if (/^\/rescue\/case-drafts\/:draftId/.test(route.path) || route.path.endsWith('/:caseId/status')) return 'rescue_ownership';
  if (route.path === '/media/uploads/:mediaId/complete') return 'media_ownership';
  return 'caller_scoped';
}

export function baselineStatus(route, role) {
  const category = classify(route);
  if (category === 'payload_authentication') {
    if (route.path === '/auth/register') return 201;
    if (route.path === '/auth/logout') return 204;
    if (route.path === '/auth/oauth') return 403; // Current target config: social login OFF.
    return 200;
  }
  if (category === 'public_read') return 200;
  if (role === 'anonymous') return 401;
  if (category === 'pet_ownership' && !owner(role)) return 403;
  if (category === 'notification_ownership' && !owner(role)) return 404;
  if (category === 'thread_membership' && !member(role)) return 404;
  if (category === 'rescue_ownership' && !owner(role)) return 403;
  if (category === 'media_ownership' && !owner(role)) return 404; // SQL owned lookup deliberately conceals foreign media.
  if ((category === 'adoption_request' || route.path === '/adoption/listings/:listingId/decisions') && role === 'shelter_A') return 403;
  if (route.method === 'DELETE') return 204;
  if (route.method === 'POST' && ![
    '/notifications/process-due-reminders', '/notifications/read-all',
    '/pets/:petId/reminders/:reminderId/mark-done', '/pets/:petId/reminders/:reminderId/snooze',
    '/media/uploads/:mediaId/complete', '/pets/:petId/photo',
  ].includes(route.path)) return 201;
  return 200;
}

const baselineAssertions = (route, role, expected) => {
  const ids = ['http_status', 'fresh_independent_sql'];
  if (expected >= 400) ids.push('safe_error_projection');
  if (expected >= 400 && !route.path.startsWith('/auth/')) ids.push('rejected_no_db_outbox_effect');
  if (expected < 400 && !route.path.startsWith('/auth/') && !publicRoute(route)) ids.push('caller_or_resource_binding');
  if (expected < 400 && !['GET', 'DELETE'].includes(route.method)) ids.push('persisted_effect_and_field_projection');
  if (route.path.startsWith('/rescue/cases')) ids.push('no_exact_gps_or_private_address_projection');
  if (route.path.startsWith('/adoption/chat/')) ids.push('no_legacy_public_chat_url');
  if (route.path.includes('/media/:mediaId')) ids.push('private_cache_headers', 'real_object_bytes_or_nonmember_denial');
  if (route.path.startsWith('/assets/') && expected === 200) ids.push('real_owned_fixture_file_bytes');
  if (route.path.startsWith('/auth/') && expected < 400) ids.push('no_credentials_in_evidence', 'token_or_generic_contract_shape');
  return [...new Set(ids)];
};

export function buildStateContract(matrix, readSource) {
  assert.deepEqual(matrix.roles, roles);
  const routes = matrix.rows.filter(row => row.role === 'anonymous');
  assert(routes.length > 0 && new Set(routes.map(r => `${r.method} ${r.path}`)).size === routes.length, 'EMPTY_OR_DUPLICATE_ROUTE');
  const requirements = [];
  for (const [index, route] of routes.entries()) {
    const source = readSource(route.source);
    assert(source.includes(route.path), `MISSING_SOURCE_ROUTE:${route.path}`);
    const sourceRef = { path: route.source, line: route.line, sha256: hash(Buffer.from(source)) };
    const append = (role, state, expected, assertionIds, fixture, readiness = 'LOCAL_READY') => {
      requirements.push({ id: `D137-C${String(index + 1).padStart(3, '0')}-${role}-${state}`,
        method: route.method, path: route.path, role, state, expectedStatus: expected,
        assertionIds, fixture, readiness, basis: [sourceRef], execution: 'NOT_RUN' });
    };
    for (const role of roles) {
      const expected = baselineStatus(route, role);
      let fixture = 'existing synthetic resource; payload valid; target flags enabled; quota below limit';
      let readiness = 'LOCAL_READY';
      if (classify(route) === 'payload_authentication') {
        fixture = 'Bearer header is caller context only, NOT the auth target. Login/refresh/logout use declared payload-owned fixture identity.';
        if (route.path === '/auth/register') fixture = 'existing verified fixture email; generic duplicate-registration response; no provider call';
        if (route.path === '/auth/resend-verification') fixture = 'existing verified fixture email; generic response; no provider call';
        if (route.path === '/auth/verify-email') readiness = 'BLOCKED_REAL_PROVIDER_OTP_REQUIRED';
        if (route.path === '/auth/oauth') fixture = 'valid supported provider string, socialLoginEnabled=false; no external provider call';
      }
      if (expected < 400 && (route.path.startsWith('/assets/') || route.path.endsWith('/photo') || route.path.endsWith('/photos'))) readiness = 'OWNED_LOCAL_FILE_SETUP_REQUIRED';
      if (expected < 400 && (route.path.startsWith('/media/uploads') || route.path.includes('/media/:mediaId'))) readiness = 'REAL_STORAGE_PROOF_REQUIRED';
      if (route.path === '/media/uploads') fixture = 'valid rescue_case purpose; exact owner/quota/storage binding; no private-chat purpose assumed';
      append(role, 'baseline', expected, baselineAssertions(route, role, expected), fixture, readiness);
      if (!publicRoute(route) && classify(route) !== 'payload_authentication' && role !== 'anonymous') {
        append(role, 'revoked_bearer', 401, ['http_status', 'fresh_independent_sql', 'rejected_no_db_outbox_effect'],
          'real Redis session revoked; no change to production flags');
      }
      if (route.path.startsWith('/rescue/')) append(role, 'runtime_flag_off', 503,
        ['http_status', 'feature_error_RESCUE_012', 'fresh_independent_sql', 'rejected_no_db_outbox_effect'],
        'separate test app, rescueBrowse=false and rescueCreate=false; no production config edit');
    }
  }
  // State families supplement, never replace, the 325 baseline rows.
  const stateFamilies = [
    { id: 'PET_HEALTH_REMINDER', states: ['missing', 'deleted', 'wrong_parent', 'invalid_owned_payload', 'scheduled', 'snoozed', 'done'], oracle: 'independent SQL ownership/status/soft-delete and outbox effect count' },
    { id: 'PREFERENCES', states: ['defaults', 'updated', 'stale_version', 'concurrent_CAS', 'foreign_identity_in_body'], oracle: 'owner field, CAS version +1 exactly once, losing request no extra effect' },
    { id: 'ADOPTION_CHAT', states: ['available', 'unavailable', 'self_request', 'idempotent_replay', 'payload_conflict', 'concurrent_request', 'nonmember', 'membership_revoked', 'read_state'], oracle: 'request/thread/participants/message/outbox atomicity, no legacy public URL' },
    { id: 'PRIVATE_MEDIA', states: ['staging', 'verified', 'wrong_thread', 'nonmember', 'expired', 'revoked', 'direct_public_bypass', 'cleaned'], oracle: 'real object bytes hash, cache headers, SQL membership, deletion readback' },
    { id: 'RESCUE', states: ['draft', 'stale_version', 'published', 'missing_case', 'comment_replay', 'status_changed', 'invalid_transition', 'flag_off'], oracle: 'private exact GPS SQL vs public DTO, CAS, idempotency and status/outbox count' },
    { id: 'AUTH', states: ['verified_login', 'unverified', 'invalid_credentials', 'expired', 'revoked', 'refresh_reuse', 'provider_verified', 'social_disabled'], oracle: 'real Redis active sessions/revoked TTL; explicit provider proof, no raw credentials saved' },
    { id: 'QUOTA', states: ['below_threshold', 'threshold_plus_one', 'account_isolation', 'spoofed_forwarded_ip', 'idempotent_no_double_charge', 'store_unavailable'], oracle: 'integrated production guard + Redis counters/TTL + SQL no rejected effects' },
    { id: 'NOTIFICATION_VET_WEB', states: ['empty', 'missing', 'dismissed', 'invalid_filter', 'helpful_toggle', 'report_replay', 'asset_missing', 'readiness_unavailable'], oracle: 'caller collection projection, real file bytes, SQL and safe service status' },
  ];
  return { schemaVersion: 1, kind: 'DAY137_SOURCE_STATE_CONTRACT', sourceFingerprint: matrix.sourceFingerprint,
    routeCount: routes.length, baselineRowCount: routes.length * roles.length, roles,
    resourceStateContractComplete: false, stateFamilies, requirements,
    unresolved: ['State families still require concrete payload/expected-field/SQL bindings before acceptance.',
      'Real verify-email provider boundary cannot be replaced by a malformed-token or mock-only case.',
      'Caller context labels are fixture identities, not an invented shelter/admin RBAC role.',
      'Expired/corrupt owned media can intentionally transition to rejected; concrete state oracle must permit only that source-defined mutation, unlike unauthorized writes.'],
    contractCorrections: [{ route: 'POST /adoption/listings/:listingId/decisions', role: 'shelter_A', previousGenericExpected: 201, expected: 403, basis: 'PrismaAdoptionRepository.recordDecision throws self_listing when listing.shelterId equals adopterUserId; adoption-service maps it to ADOPTION_005 HTTP403. Raw r13 denial unchanged.' }, { route: 'POST /media/uploads/:mediaId/complete', previousGenericExpected: 403, expected: 404, basis: 'PrismaRescueRepository.findOwnedMediaUpload returns undefined for foreign owner; RescueMediaService.completeUpload maps missing/foreign to MEDIA_004 HTTP404.' }, { route: 'POST /pets/:petId/photo', previousGenericExpected: 201, expected: 200, basis: 'backend/src/routes/pets.ts:225 handler returns data without reply.code(201); source reconciled before local photo execution.' }],
    note: 'SOURCE_RECONCILED_DRAFT_NOT_EXECUTED. No NOT_RUN row is N/A or PASS.' };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(import.meta.dirname, '../../..');
  const runId = process.argv[2];
  assert(/^d137-preflight-[a-z0-9-]{6,40}$/.test(runId ?? ''), 'RUN_ID');
  const folder = path.join(root, 'output-evidence/security/day137', runId);
  assert(!fs.existsSync(folder), 'IMMUTABLE_RUN');
  const entryRoot = path.join(root, 'output-evidence/security/day137/d137-entry-20261001-r1');
  const entry = JSON.parse(fs.readFileSync(path.join(entryRoot, 'contract.json')));
  const manifest = JSON.parse(fs.readFileSync(path.join(entryRoot, 'source-manifest.json')));
  for (const ref of [...manifest.files, entry.dependency]) {
    const bytes = fs.readFileSync(path.join(root, ref.path));
    assert.equal(bytes.length, ref.bytes, `SOURCE_SIZE:${ref.path}`);
    assert.equal(hash(bytes), ref.sha256, `SOURCE_HASH:${ref.path}`);
  }
  const matrix = JSON.parse(fs.readFileSync(path.join(entryRoot, 'route-role-matrix.json')));
  const contract = buildStateContract({ ...matrix, sourceFingerprint: entry.sourceFingerprint }, p => fs.readFileSync(path.join(root, p), 'utf8'));
  fs.mkdirSync(folder, { recursive: true });
  const generatorPath = 'scripts/qa/day137/build-day137-state-contract-r5.mjs';
  const generatorBytes = fs.readFileSync(path.join(root, generatorPath));
  fs.writeFileSync(path.join(folder, 'state-contract.json'), JSON.stringify({ ...contract, runId,
    generator: { path: generatorPath, bytes: generatorBytes.length, sha256: hash(generatorBytes) },
    capturedAt: new Date().toISOString() }, null, 2) + '\n');
  console.log(JSON.stringify({ runId, protectedFiles: manifest.files.length, baselineRows: contract.baselineRowCount,
    requiredProofRows: contract.requirements.length, executableContractComplete: false, runtimeCalls: 0 }));
}




