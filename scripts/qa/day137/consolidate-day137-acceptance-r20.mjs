import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const evidence = 'output-evidence/security/day137/';
const slices = [
  ['PET_HEALTH_REMINDER', 'd137-local-persist-20261002-r6c', 'validate-day137-persistence-r7b.mjs'],
  ['PREFERENCES', 'd137-local-prefs-20261002-r7', 'validate-day137-preferences-r7.mjs'],
  ['NOTIFICATION_VET_WEB', 'd137-local-public-20261002-r8', 'validate-day137-public-r8.mjs'],
  ['NOTIFICATION_VET_WEB', 'd137-local-notifications-20261002-r9b', 'day137-notifications-oracle-r9b.mjs'],
  ['PET_HEALTH_REMINDER', 'd137-local-petrest-20261002-r10b', 'day137-petrest-oracle-r10.mjs'],
  ['NOTIFICATION_VET_WEB', 'd137-local-vetlocal-20261005-r13b', 'day137-vetlocal-oracle-r11.mjs'],
  ['AUTH', 'd137-local-authlocal-20261005-r14', 'day137-authlocal-oracle-r14.mjs'],
  ['ADOPTION_CHAT', 'd137-local-adoptionlocal-20261005-r15b', 'day137-adoptionlocal-oracle-r15.mjs'],
  ['ADOPTION_CHAT', 'd137-local-chatlocal-20261005-r16', 'day137-chatlocal-oracle-r16.mjs'],
  ['ADOPTION_CHAT', 'd137-local-chatlocal-20261005-r16d', 'day137-chatlocal-oracle-r16.mjs'],
  ['RESCUE', 'd137-local-rescuelocal-20261005-r17', 'day137-rescuelocal-oracle-r17.mjs'],
  ['PRIVATE_MEDIA', 'd137-local-private-20261005-r20', 'day137-mediabytes-oracle-r18.mjs'],
];

export function validateConsolidatedContract(c) {
  assert.equal(c.schemaVersion, 1);
  assert.equal(c.baseline.length, 325);
  assert.equal(new Set(c.baseline.map(x => x.id)).size, 325);
  assert.equal(c.stateObligations.length, 59);
  assert.equal(new Set(c.stateObligations.map(x => x.id)).size, 59);
  for (const row of c.baseline) {
    assert(row.source.length && row.expectedStatus >= 200);
    assert(row.assertionIds.length && row.status !== 'PASS');
    assert(['EXISTING_BINDING_TO_VALIDATE', 'NATIVE_PACKET_REQUIRED'].includes(row.status));
    if (row.status === 'EXISTING_BINDING_TO_VALIDATE') assert(row.binding);
    else assert(row.requiredCheckpoints.length);
  }
  for (const row of c.stateObligations) {
    assert(row.precondition && row.requiredOracle);
    assert(Array.isArray(row.recipes));
    assert(['RECIPE_BOUND_NOT_ACCEPTED', 'NEW_RECIPE_REQUIRED'].includes(row.status));
    if (row.status === 'RECIPE_BOUND_NOT_ACCEPTED') assert(row.recipes.length);
  }
  assert.equal(c.fullDay137Acceptance, false);
  assert.equal(c.resourceStateContractComplete,
    c.stateObligations.every(x => x.status === 'RECIPE_BOUND_NOT_ACCEPTED'));
  return true;
}

export function consolidate(root) {
  const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
  const ref = p => {
    const b = fs.readFileSync(path.join(root, p));
    return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') };
  };
  const verify = r => {
    const actual = ref(r.path);
    assert.equal(actual.bytes, r.bytes, 'REFERENCE_SIZE:' + r.path);
    assert.equal(actual.sha256, r.sha256, 'REFERENCE_HASH:' + r.path);
  };
  const source = read(evidence + 'd137-completion-20261005-r13/source-manifest.json');
  source.files.forEach(verify);
  const draft = read(evidence + 'd137-preflight-20261002-r6/state-contract.json');
  const remaining = read(evidence + 'd137-provider-reconciliation-20261005-r19/remaining-work.json');
  const bindings = new Map();
  const visited = new Set();
  const walk = p => {
    if (visited.has(p)) return;
    visited.add(p);
    const packet = read(p);
    for (const b of packet.bindings ?? []) {
      assert(!bindings.has(b.canonicalRequirementId), 'DUPLICATE_CANONICAL_BINDING');
      for (const r of [b.response, b.sql]) if (r?.path) verify(r);
      bindings.set(b.canonicalRequirementId, { ...b, bindingManifest: ref(p) });
    }
    for (const [key, value] of Object.entries(packet)) {
      if (key.startsWith('previous') && value?.path?.endsWith('canonical-bindings.json')) {
        verify(value); walk(value.path);
      }
    }
  };
  walk(evidence + 'd137-rescuelocal-20261005-r17/canonical-bindings.json');
  assert.equal(bindings.size, 300);
  const checkpointSets = {
    '/adoption/chat/:threadId/media/:mediaId': ['native headers Cache-Control/Pragma/Vary/nosniff',
      'exact media/member row projection', 'bytes SHA/count for members; no bytes for denied roles',
      '28-table and native row no-effects', 'owned object cleanup'],
    '/auth/verify-email': ['real provider token/verified-user boundary', 'complete token-free DTO projection',
      'cryptographic JWT claims/expiry', 'Redis session identity/user-index/TTL', 'owned account deletion/readback'],
    '/media/uploads': ['caller-bound full ticket DTO', 'upload-session/media row fields and expiry',
      'no object before signed upload', 'anonymous safe denial/no effects'],
    '/media/uploads/:mediaId/complete': ['owner-only completion full DTO', 'upload-session sanitization/status/effect',
      'real original and derivative bytes/metadata removal', 'foreign/anonymous denial/no effects', 'owned cleanup'],
    '/vets/:vetId/reviews/photos': ['valid production-configured provider path', 'full DTO/caller-bound safe path',
      'native bytes SHA/count', 'one owned object/no SQL changes', 'owned deletion/readback'],
  };
  const baseline = draft.requirements.filter(r => r.state === 'baseline').map(r => {
    for (const s of r.basis) assert.equal(ref(s.path).sha256, s.sha256, 'LIVE_ROUTE_DRIFT');
    const binding = bindings.get(r.id);
    return { id: r.id, method: r.method, path: r.path, role: r.role,
      expectedStatus: r.expectedStatus, fixture: r.fixture, assertionIds: r.assertionIds,
      source: r.basis, status: binding ? 'EXISTING_BINDING_TO_VALIDATE' : 'NATIVE_PACKET_REQUIRED',
      ...(binding ? { binding } : { requiredCheckpoints: checkpointSets[r.path] }) };
  });
  assert.deepEqual(baseline.filter(r => !r.binding).map(r => r.id).sort(), remaining.rows.map(r => r.id).sort());
  const recipes = slices.flatMap(([family, folder, oracle]) => {
    const planPath = evidence + folder + '/plan.json';
    const packet = read(planPath);
    const oraclePath = 'scripts/qa/day137/' + oracle;
    return (packet.cases ?? packet).map(p => ({ family, recipe: p,
      plan: ref(planPath), oracle: ref(oraclePath), state: p.state,
      expectedStatuses: p.expectedStatuses ?? [p.expectedStatus] }));
  });
  // Exact declared aliases, not fuzzy label matching or inference of execution.
  const aliases = {
    PET_HEALTH_REMINDER: { missing: ['parent_missing', 'child_missing', 'missing'], deleted: ['parent_deleted', 'child_deleted', 'deleted'], wrong_parent: ['child_wrong_parent'] },
    ADOPTION_CHAT: { available: ['baseline'], self_request: ['baseline'], idempotent_replay: ['replay'], payload_conflict: ['conflict'], concurrent_request: ['concurrent'], nonmember: ['baseline'], read_state: ['stale', 'replay'] },
    PRIVATE_MEDIA: { wrong_thread: ['wrong-thread'], nonmember: ['baseline'] },
    RESCUE: { draft: ['baseline'], published: ['baseline'], stale_version: ['stale'], missing_case: ['missing'], comment_replay: ['replay'], status_changed: ['baseline'], invalid_transition: ['closed', 'invalid'], flag_off: ['flag-off'] },
    AUTH: { verified_login: ['baseline'], invalid_credentials: ['invalid'], social_disabled: ['baseline'] },
    NOTIFICATION_VET_WEB: { helpful_toggle: ['voted'], report_replay: ['duplicate'], asset_missing: ['missing'] },
  };
  const kindFilters = {
    'AUTH:verified_login': p => p.kind === 'login',
    'AUTH:invalid_credentials': p => p.kind === 'login',
    'AUTH:social_disabled': p => p.kind === 'oauth',
    'ADOPTION_CHAT:self_request': p => p.role === 'shelter_A' && ['request', 'decision'].includes(p.kind),
    'ADOPTION_CHAT:nonmember': p => p.template?.startsWith('/adoption/chat/') && ['outsider', 'shelter_B'].includes(p.role),
    'ADOPTION_CHAT:read_state': p => p.kind === 'read',
    'PRIVATE_MEDIA:nonmember': p => ['outsider', 'shelter_B'].includes(p.role),
    'RESCUE:draft': p => p.kind === 'draft', 'RESCUE:published': p => p.kind === 'publish',
    'RESCUE:comment_replay': p => p.kind === 'comment', 'RESCUE:status_changed': p => p.kind === 'status',
    'RESCUE:invalid_transition': p => p.kind === 'status',
    'NOTIFICATION_VET_WEB:asset_missing': p => p.kind === 'asset',
    'NOTIFICATION_VET_WEB:report_replay': p => p.kind === 'report',
  };
  const stateObligations = draft.stateFamilies.flatMap(f => f.states.map(state => {
    const names = aliases[f.id]?.[state] ?? [state];
    const filter = kindFilters[f.id + ':' + state] ?? (() => true);
    const matched = recipes.filter(r => r.family === f.id && names.includes(r.state) && filter(r.recipe));
    return { id: f.id + ':' + state, family: f.id, state,
      precondition: matched.length ? matched.map(r => ({ caseId: r.recipe.id, role: r.recipe.role,
        method: r.recipe.method, url: r.recipe.url, payload: r.recipe.payload ?? null,
        recipeState: r.state, expectedStatuses: r.expectedStatuses, plan: r.plan }))
        : 'Requires a concrete fixture/transition recipe before execution; never counts as N/A or PASS',
      requiredOracle: f.oracle, recipes: matched.map(r => ({ caseId: r.recipe.id, plan: r.plan, oracle: r.oracle })),
      status: matched.length ? 'RECIPE_BOUND_NOT_ACCEPTED' : 'NEW_RECIPE_REQUIRED' };
  }));
  const result = { schemaVersion: 1, kind: 'DAY137_CONSOLIDATED_REQUIREMENT_CATALOG',
    sourceFingerprint: source.sourceFingerprint, baseline, stateObligations,
    resourceStateContractComplete: stateObligations.every(r => r.recipes.length),
    fullDay137Acceptance: false, closedAttempts: ['R18', 'R18b'],
    mandatoryExit: ['all applicable baseline/state predicates accepted', 'DB4 no skip',
      'private media/verification/quota/flag isolation', 'cleanup/provenance', 'security signoff/delta D113–126'],
    qualityPolicy: { coverage: '>=80% before merge; branch gap retained separately',
      buildLintTestsAudit: 'required relevant evidence', lsp: 'tool availability, not a D137 acceptance oracle' } };
  validateConsolidatedContract(result);
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(import.meta.dirname, '../../..');
  const out = path.join(root, evidence, 'd137-contract-20261005-r20');
  assert(!fs.existsSync(out), 'IMMUTABLE_RUN');
  const c = consolidate(root);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'acceptance-contract.json'), JSON.stringify(c, null, 2) + '\n', { flag: 'wx' });
  const negatives = [x => x.baseline.pop(), x => x.baseline[0].status = 'PASS',
    x => x.stateObligations.pop(), x => x.resourceStateContractComplete = !c.resourceStateContractComplete,
    x => x.fullDay137Acceptance = true];
  for (const mutate of negatives) { const bad = structuredClone(c); mutate(bad);
    assert.throws(() => validateConsolidatedContract(bad)); }
  const summary = { verdict: 'PASS_CATALOG_VALIDATION_NOT_PRODUCT_ACCEPTANCE',
    baseline: c.baseline.length, oldBindingsToValidate: c.baseline.filter(x => x.binding).length,
    pendingBaseline: c.baseline.filter(x => !x.binding).length,
    declaredStates: c.stateObligations.length, statesWithRecipe: c.stateObligations.filter(x => x.recipes.length).length,
    stillNeedRecipe: c.stateObligations.filter(x => !x.recipes.length).map(x => x.id),
    positiveControls: 1, negativeControls: negatives.length, fullDay137Acceptance: false };
  fs.writeFileSync(path.join(out, 'validation.json'), JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(summary));
}
