import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const inventoryPath = path.join(
  root,
  'output-evidence/security/day135/entry-20260928-r2/route-inventory-current.json',
);
const canonicalCasesPath = path.join(
  root,
  'output-evidence/security/day-130/run-20260921-145048-r9/day130-case-manifest-v1.json',
);
const supplementPath = path.join(
  root,
  'docs/qa/security/day135/DAY135_DENOMINATOR_SUPPLEMENT_20260928.json',
);
const outputPath = path.join(
  root,
  'docs/qa/security/day135/DAY135_ENDPOINT_AUTHORIZATION_MATRIX_20260928.json',
);

const readJson = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf8'));
const routeKey = (method, routePath) => `${method.toUpperCase()} ${routePath}`;

const evidenceBySource = {
  'backend/src/routes/adoption-chat.ts': [
    'backend/tests/adoption-chat.routes.test.ts',
    'backend/tests/adoption-chat.service.test.ts',
    'backend/tests/adoption-backend.feature.test.ts',
  ],
  'backend/src/routes/adoption.ts': [
    'backend/tests/adoption.routes.test.ts',
    'backend/tests/adoption.service.test.ts',
    'backend/tests/adoption-backend.feature.test.ts',
  ],
  'backend/src/routes/auth.ts': [
    'backend/tests/auth.routes.test.ts',
    'backend/tests/auth.service.test.ts',
    'backend/tests/day131.security.test.ts',
    'backend/tests/day133.route-quota.test.ts',
  ],
  'backend/src/routes/health.ts': [
    'backend/tests/health.test.ts',
    'backend/tests/day131.security.test.ts',
  ],
  'backend/src/routes/notifications.ts': [
    'backend/tests/reminder.routes.test.ts',
    'backend/tests/process-due-reminders-job.test.ts',
  ],
  'backend/src/routes/pets.ts': [
    'backend/tests/pet.routes.test.ts',
    'backend/tests/pet.service.contract.test.ts',
    'backend/tests/reminder.routes.test.ts',
  ],
  'backend/src/routes/preferences.ts': [
    'backend/tests/preference.routes.test.ts',
    'backend/tests/preference.service.test.ts',
  ],
  'backend/src/routes/rescue.ts': [
    'backend/tests/rescue.routes.test.ts',
    'backend/tests/rescue.write.routes.test.ts',
    'backend/tests/rescue.feature-flags.test.ts',
    'backend/tests/rescue.media.service.test.ts',
  ],
  'backend/src/routes/vets.ts': [
    'backend/tests/vet.routes.test.ts',
    'backend/tests/review.routes.test.ts',
    'backend/tests/vet.contract.test.ts',
  ],
  'backend/src/routes/web.ts': [
    'backend/tests/auth.routes.test.ts',
  ],
};

const publicRoute = (route) =>
  route.path === '/' ||
  route.path === '/auth/callback' ||
  route.path === '/health' ||
  route.path === '/ready' ||
  route.path.startsWith('/auth/') ||
  route.path.startsWith('/assets/') ||
  (route.method === 'GET' && route.path.startsWith('/vets')) ||
  (route.method === 'GET' && route.path.startsWith('/rescue/cases'));

const classify = (route) => {
  const isPublic = publicRoute(route);
  const isWrite = !['GET'].includes(route.method);
  const isPetFamily =
    route.path.startsWith('/pets') || route.path.startsWith('/assets/pet-photos');
  const isNotification = route.path.startsWith('/notifications');
  const isPreference = route.path.startsWith('/me/');
  const isAdoption = route.path.startsWith('/adoption/');
  const isRescue =
    route.path.startsWith('/rescue/') || route.path.startsWith('/media/');
  const isVet =
    route.path.startsWith('/vets') ||
    route.path.startsWith('/reviews') ||
    route.path.startsWith('/assets/review-photos');

  let roleRule = 'Public endpoint; no authenticated role grants additional data.';
  let ownershipSource = 'Not applicable; public/coarse response only.';
  let inputPolicy = 'No client field may select an owner, role, or privileged state.';
  let statePolicy = 'Stateless public read or authentication transition validated by the service.';
  let responsePolicy = 'Exact allowlisted DTO/error envelope; no secret, stack, host, or credential detail.';
  let featureFlag = 'none';

  if (isPetFamily) {
    roleRule = route.path.startsWith('/assets/')
      ? 'Public immutable pet-photo bytes only; object path is validated and contains no private owner fields.'
      : 'Authenticated user may access only pets and nested health/reminder resources they own.';
    ownershipSource = route.path.startsWith('/assets/')
      ? 'Validated public storage key derived by the server.'
      : 'Verified bearer userId plus persisted Pet.ownerUserId; nested IDs are re-bound to the owned pet.';
    inputPolicy = isWrite
      ? 'Body is parsed into an explicit DTO allowlist; ownerUserId, createdByUserId, status and storage keys are server-owned.'
      : 'Path/query identifiers are bounded and cannot override the verified caller.';
    statePolicy = 'Soft-delete and nested-resource state are checked before reads or writes; invalid ownership is denied without mutation.';
    responsePolicy = 'Owner-scoped DTO or public image bytes only; storage internals and other users data are excluded.';
  } else if (isNotification) {
    roleRule = 'Authenticated user may read or mutate only their own notifications and due reminders.';
    ownershipSource = 'Verified bearer userId is passed to every notification/reminder service operation.';
    inputPolicy = 'Pagination/filter values are bounded; notificationId cannot replace caller scope; the HTTP due trigger is user-scoped.';
    statePolicy = 'Read, dismiss, read-all and due processing preserve ownership and idempotent state transitions.';
    responsePolicy = 'Only caller-scoped notification DTOs and safe processing counts are returned.';
  } else if (isPreference) {
    roleRule = 'Authenticated user may read or replace only their own preference resources.';
    ownershipSource = 'Verified bearer userId; client cannot submit an owner identifier.';
    inputPolicy = 'Explicit notification/privacy DTO allowlists with bounded enum/boolean values.';
    statePolicy = 'Upsert is scoped to the verified user and cannot alter another user or role.';
    responsePolicy = 'No-store owner DTO only; repository/internal metadata is excluded.';
  } else if (isAdoption) {
    roleRule = route.path.includes('/chat/')
      ? 'Current persisted thread participant only; outsider and revoked participant are denied.'
      : 'Authenticated adopter/shelter action is allowed only when persisted listing/request ownership and state match.';
    ownershipSource = route.path.includes('/chat/')
      ? 'Verified bearer userId plus current AdoptionChatParticipant membership read at request time.'
      : 'Verified bearer userId plus persisted AdoptionListing.shelterId, request.adopterUserId and request/listing state.';
    inputPolicy = isWrite
      ? 'Explicit command DTO; caller-supplied owner, shelter, participant, role or server state is ignored/rejected.'
      : 'Cursor/filter/path values are validated and do not select authorization identity.';
    statePolicy = 'Listing/request/thread state, idempotency and transition legality are checked before side effects.';
    responsePolicy = route.path.includes('/media/')
      ? 'Exact private bytes with private/no-store/nosniff; inaccessible objects collapse to a non-enumerating error.'
      : 'Participant/owner-scoped DTO with no storage key, hidden contact or unrelated request data.';
  } else if (isRescue) {
    const isPublicRead =
      route.method === 'GET' &&
      (route.path === '/rescue/cases' || route.path === '/rescue/cases/:caseId');
    roleRule = isPublicRead
      ? 'Public projection; a valid optional bearer may add only viewer-specific permissions.'
      : 'Authenticated caller; draft/status ownership or media-purpose authorization is rechecked server-side.';
    ownershipSource = isPublicRead
      ? 'Persisted public case projection; optional verified userId cannot unlock private fields.'
      : 'Verified bearer userId plus persisted draft/case/media owner and purpose/thread binding.';
    inputPolicy = isWrite
      ? 'Explicit command/media DTO, bounded size/type and idempotency key; owner/status/storage path are server-derived.'
      : 'Bounded cursor/filter/path validation; invalid optional bearer is treated as anonymous.';
    statePolicy = 'Feature flag is checked before auth/quota/service work; transition, replay, expiry and current ownership are validated.';
    responsePolicy = 'No-store allowlisted public/owner DTO; exact location, private contact, staging key and hashes are excluded.';
    featureFlag = route.path.startsWith('/media/')
      ? 'purpose-dependent rescueBrowse/rescueCreate; adoption_chat remains available'
      : route.path.includes('case-drafts')
        ? 'rescueCreate'
        : 'rescueBrowse';
  } else if (isVet) {
    const publicVetRead = route.method === 'GET';
    roleRule = publicVetRead
      ? 'Public vet/review projection or public review image bytes.'
      : 'Authenticated caller; review/helpful/report actions are scoped to the verified user.';
    ownershipSource = publicVetRead
      ? 'Persisted public directory/review record and validated public asset key.'
      : 'Verified bearer userId plus persisted review ownership and duplicate/report/helpful state.';
    inputPolicy = isWrite
      ? 'Explicit rating/content/photo/helpful/report DTO allowlist; reviewer identity, aggregate and moderation state are server-owned.'
      : 'Search/nearby/filter/pagination/path values are bounded and normalized.';
    statePolicy = 'Duplicate review, helpful toggle, report threshold and moderation transitions are enforced atomically.';
    responsePolicy = 'Public vet/review DTO or image bytes only; reporter identity, storage internals and hidden moderation data are excluded.';
  }

  if (route.path.startsWith('/auth/')) {
    roleRule = route.path === '/auth/logout'
      ? 'Authenticated session owner only.'
      : 'Public identity transition protected by validation, quota and enumeration-safe errors.';
    ownershipSource = route.path === '/auth/logout'
      ? 'Verified access token/session identity.'
      : 'Provider/server-verified identity; never a caller-submitted userId or role.';
    inputPolicy = 'Strict credential/provider-token DTO and global body bounds; role/session/key metadata are server-owned.';
    statePolicy = 'Verification, lockout, refresh rotation, replay and logout revocation are checked before issuing or revoking tokens.';
    responsePolicy = 'Stable enumeration-safe auth envelope; password hashes, refresh hashes, provider secrets and key material are never returned.';
  }

  if (route.path === '/health') {
    responsePolicy = 'Exact coarse {status: ok}; no dependency detail.';
  }
  if (route.path === '/ready') {
    statePolicy = 'Fresh database and Redis readiness are evaluated for each request.';
    responsePolicy = 'Exact coarse ready/not_ready body; no connection, host, stack or credential detail.';
  }

  return {
    authClass: isPublic
      ? route.path.startsWith('/rescue/cases')
        ? 'public_optional_bearer'
        : 'public'
      : 'bearer_access_token',
    roleRule,
    ownershipSource,
    inputPolicy,
    statePolicy,
    responsePolicy,
    featureFlag,
    ssrfApplicability:
      'N/A: route accepts no caller-controlled outbound destination; configured provider/storage endpoints are not derived from request URL fields.',
  };
};

const inventory = readJson(inventoryPath);
const canonicalCases = readJson(canonicalCasesPath).cases.filter(
  (entry) => entry.family === 'http_route_contract',
);
const supplement = readJson(supplementPath);

const canonicalSurfaceByRoute = new Map();
for (const entry of canonicalCases) {
  const key = routeKey(entry.method, entry.path);
  const previous = canonicalSurfaceByRoute.get(key);
  if (previous && previous !== entry.surfaceId) {
    throw new Error(`CONFLICTING_CANONICAL_SURFACE:${key}`);
  }
  canonicalSurfaceByRoute.set(key, entry.surfaceId);
}
for (const route of supplement.routes) {
  canonicalSurfaceByRoute.set(routeKey(route.method, route.path), route.surfaceId);
}

const rows = inventory.routes.map((route) => {
  const key = routeKey(route.method, route.path);
  const surfaceId = canonicalSurfaceByRoute.get(key);
  if (!surfaceId) throw new Error(`MISSING_SURFACE_ID:${key}`);
  const evidence = evidenceBySource[route.source];
  if (!evidence?.length) throw new Error(`MISSING_TEST_EVIDENCE:${route.source}`);
  return {
    surfaceId,
    method: route.method,
    path: route.path,
    source: `${route.source}:${route.line}`,
    ...classify(route),
    negativeEvidence: evidence,
    positiveEvidence: evidence,
    verdict: 'PENDING_FRESH_EXECUTION',
  };
});

const keys = rows.map((row) => routeKey(row.method, row.path));
const surfaceIds = rows.map((row) => row.surfaceId);
if (rows.length !== 65) throw new Error(`ROUTE_COUNT:${rows.length}`);
if (new Set(keys).size !== 65) throw new Error('DUPLICATE_ROUTE');
if (new Set(surfaceIds).size !== 65) throw new Error('DUPLICATE_SURFACE_ID');
for (const row of rows) {
  for (const field of [
    'surfaceId',
    'authClass',
    'roleRule',
    'ownershipSource',
    'inputPolicy',
    'statePolicy',
    'responsePolicy',
    'ssrfApplicability',
  ]) {
    if (typeof row[field] !== 'string' || row[field].trim() === '') {
      throw new Error(`MISSING_FIELD:${row.surfaceId}:${field}`);
    }
  }
}

const output = {
  schemaVersion: 1,
  day: 135,
  denominator: {
    routes: 65,
    canonicalDay130: 63,
    day135Supplement: 2,
    prismaModels: 28,
    inventoryFingerprint:
      '8c636ef201489f234f5ef911385a231b14088987b6feabbfd29fe0f57cfe2b39',
  },
  executionRule:
    'A row becomes PASS only after every referenced required suite passes on the final source fingerprint; this design matrix alone is not execution evidence.',
  rows: rows.sort((a, b) => a.surfaceId.localeCompare(b.surfaceId)),
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(
  JSON.stringify({ verdict: 'PASS', routeCount: rows.length, outputPath }),
);
