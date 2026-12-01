import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTRACT_ID, LIMITS, ORIGIN, artifact, validateEnvelope, validateBudget, initializeBudget, claimRequest } from './day137-provider-budget-r26.mjs';
import { REQUIRED } from './day137-final-provider-oracle-r24c.mjs';
import { validateClosureConditions, validateExactCleanup } from './close-day137-final-provider-r26.mjs';

// All fixtures here are explicitly synthetic; no credentials, provider or services.
const at = '2026-10-06T10:00:00.000Z', now = Date.parse(at), runId = 'd137-final-provider-synthetic-r26';
function valid() {
  return { schemaVersion: 1, day: 137, contractId: CONTRACT_ID, runId, origin: ORIGIN,
    allowlistedProject: 'qeoowayxfqyhfcgnrfnv', requiredCaseIds: REQUIRED,
    cloudCallsMax: 45, cloudOrdinaryMax: 32, cloudCleanupReserve: 13, runtimeCallsMax: 80,
    runtimeMinutesMax: 60, maximumOwnedAuthAccounts: 5, maximumOwnedStorageObjects: 2,
    modelEvaluationCallsMax: 0, fullDay137Acceptance: false, authorityStatus: 'APPROVED_EXACT_SCOPE',
    authorityApproval: { path: 'synthetic.json', bytes: 1, sha256: 'synthetic' } };
}
function approval() { return { kind: 'direct-human-exact-scope', contractId: CONTRACT_ID, runId,
  origin: ORIGIN, limits: LIMITS, question: 'Synthetic-only test approval shape, never live authority',
  humanReply: 'Synthetic fixture, not human evidence', recordedAt: at }; }
function state(c = valid()) { return { envelopeId: c.contractId, runId: c.runId, envelopeSha256: 'test',
  startedAt: at, deadlineMs: now + 3600000, cloud: 0, runtime: 0, cleanup: 0, total: 0, phase: 'ordinary' }; }

test('positive synthetic authority shape accepted, not authorization of a real campaign', () => {
  assert.equal(validateEnvelope(valid(), approval()), true);
});
for (const [name, mutate] of [
  ['pending authority', c => c.authorityStatus = 'PENDING_FRESH_EXACT_SCOPE'],
  ['old contract namespace', c => c.contractId = 'd137-final-provider-r24'],
  ['old campaign ID', c => c.runId = 'd137-final-provider-20261006-r24'],
  ['missing case', c => c.requiredCaseIds = REQUIRED.slice(1)],
  ['increased scope', c => c.cloudCallsMax = 46],
  ['wrong project', c => c.origin = 'https://other.supabase.co'],
  ['missing approval reference', c => c.authorityApproval = null],
]) test('preflight refuses ' + name, () => { const c = valid(); mutate(c); assert.throws(() => validateEnvelope(c, approval())); });
test('approval cannot be transplanted from a prior run', () => {
  const a = approval(); a.runId = 'd137-final-provider-20261006-r24';
  assert.throws(() => validateEnvelope(valid(), a), /PRIOR_APPROVAL_NOT_REUSABLE/);
});
for (const [name, mutate] of [
  ['closed budget', s => s.closedAt = at], ['clock reset', s => s.deadlineMs++],
  ['counter corruption', s => s.total = 1], ['old namespace', s => s.envelopeId = 'd137-final-provider-r24'],
  ['negative counters', s => s.cloud = -1], ['foreign source', s => s.envelopeSha256 = 'other'],
]) test('budget refuses ' + name, () => { const s = state(); mutate(s); assert.throws(() => validateBudget(s, valid(), 'test')); });

function withTemp(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'day137-r26-test-'));
  try { return fn(dir); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
function install(root, c = valid()) {
  const relative = 'output-evidence/security/day137/synthetic-r26', folder = path.join(root, relative);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(root, 'basis.txt'), 'synthetic-only');
  const basis = artifact(root, 'basis.txt');
  fs.writeFileSync(path.join(root, 'source.json'), JSON.stringify({ sourceFingerprint: 'fixture', files: [basis] }));
  fs.writeFileSync(path.join(root, 'approval.json'), JSON.stringify(approval()));
  Object.assign(c, { sourceFingerprint: 'fixture', sourceManifest: artifact(root, 'source.json'),
    refs: [basis], authorityApproval: artifact(root, 'approval.json') });
  const file = path.join(folder, 'contract.json'); fs.writeFileSync(file, JSON.stringify(c)); return file;
}
test('fresh start is exclusive and cleanup terminal even with leftover capacity', () => withTemp(root => {
  const file = install(root); initializeBudget(file, now, root);
  assert.throws(() => initializeBudget(file, now + 1, root));
  claimRequest(file, 'cloud', true, now + 2);
  assert.throws(() => claimRequest(file, 'cloud', false, now + 3), /CLEANUP_IS_TERMINAL/);
  assert.throws(() => claimRequest(file, 'runtime', false, now + 3), /CLEANUP_IS_TERMINAL/);
}));
test('pending authority has no clock or process side effect', () => withTemp(root => {
  const c = valid(); c.authorityStatus = 'PENDING_FRESH_EXACT_SCOPE';
  const file = install(root, c); assert.throws(() => initializeBudget(file, now, root), /FRESH_AUTHORITY_REQUIRED/);
  assert.equal(fs.existsSync(path.join(path.dirname(file), 'request-budget.json')), false);
}));
test('hash drift, expired reserve and cap overspend are rejected without reset', () => withTemp(root => {
  const file = install(root); initializeBudget(file, now, root);
  for (let i = 0; i < 32; i++) claimRequest(file, 'cloud', false, now + 1);
  assert.throws(() => claimRequest(file, 'cloud', false, now + 1), /REQUEST_BUDGET/);
  assert.throws(() => claimRequest(file, 'runtime', false, now + 2), /CLEANUP_IS_TERMINAL/);
  claimRequest(file, 'cloud', true, now + 3);
  const c = JSON.parse(fs.readFileSync(file)); c.scope = 'tamper'; fs.writeFileSync(file, JSON.stringify(c));
  assert.throws(() => claimRequest(file, 'cloud', true, now + 1), /ENVELOPE_CHANGED/);
}));
test('expired ordinary reserve fails and latches, without spending cleanup reserve', () => withTemp(root => {
  const file=install(root);initializeBudget(file,now,root);
  assert.throws(()=>claimRequest(file,'runtime',false,now+3000000),/CLEANUP_RESERVE/);
  const state=JSON.parse(fs.readFileSync(path.join(path.dirname(file),'request-budget.json')));
  assert.equal(state.phase,'cleanup');assert.equal(state.total,0);assert(state.firstFailure);
  claimRequest(file,'cloud',true,now+3000001);
}));
test('new provider clock is clipped to the parent and cannot reset or omit it',()=>withTemp(root=>{
  const parent={startedAt:new Date(now-1).toISOString(),absoluteDeadline:new Date(now+1200000).toISOString(),fullDay137Acceptance:false};
  fs.writeFileSync(path.join(root,'parent.json'),JSON.stringify(parent));
  const c=valid();c.parentContract=artifact(root,'parent.json');
  const file=install(root,c);initializeBudget(file,now,root);
  const state=JSON.parse(fs.readFileSync(path.join(path.dirname(file),'request-budget.json')));
  assert.equal(state.deadlineMs,now+1200000);assert.equal(state.parentDeadlineMs,state.deadlineMs);
  const parentClock=process.env.DAY137_PROVIDER_PARENT_COUNTERFACTUAL==='1'
    ? (s,c,h)=>validateBudget(s,{...c,parentContract:undefined},h) : validateBudget;
  assert.equal(parentClock(state,c,state.envelopeSha256,parent),true);
  assert.throws(()=>validateBudget({...state,deadlineMs:now+3600000},c,state.envelopeSha256,parent),/CLOCK_RESET/);
  assert.throws(()=>validateBudget(state,c,state.envelopeSha256),/PARENT/);
  claimRequest(file,'runtime',false,now+1,root);
  assert.throws(()=>claimRequest(file,'cloud',false,now+600000,root),/CLEANUP_RESERVE/);
  claimRequest(file,'cloud',true,now+600001,root);
  fs.writeFileSync(path.join(root,'parent.json'),JSON.stringify({...parent,note:'changed after initialization'}));
  assert.throws(()=>claimRequest(file,'cloud',true,now+600002,root),/ARTIFACT_HASH_DRIFT/);
}));

function cleanupFixture() {
  const roles = ['anonymous', 'owner_adopter', 'outsider', 'shelter_A', 'shelter_B'];
  const ids = roles.map((_, i) => 'remote-' + i), emails = roles.map((_, i) => runId + '-verify-' + i + '@pawmate.test');
  const completed = { canonicalRequirementId: 'D137-C054-owner_adopter-baseline', native: {
    uploadSession: { staging_storage_key: 'owned/original.png' }, expectedStorageKey: 'pet_profile/owned/public.png' } };
  const packet = { runId, cases: [...roles.map((role, i) => ({ canonicalRequirementId: 'D137-C011-' + role + '-baseline',
    actions: [{ role }], native: { provider: { userId: ids[i], email: emails[i] } } })), completed] };
  const fixture = { emails, buckets: ['staging', 'public'] };
  const objects = [{ bucket: 'staging', key: 'owned/original.png' }, { bucket: 'public', key: 'pet_profile/owned/public.png' }];
  const owned = { runId, authIds: ids, objectPaths: objects };
  const cleanup = { runId, auth: ids.map(id => ({ id, remaining: 0 })), objects: objects.map(o => ({ ...o, remaining: 0 })) };
  const journal = ids.flatMap(id => [
    { runId, path: '/auth/v1/admin/users/' + id, operation: 'auth_owned_readback', method: 'GET', status: 200, cleanup: false },
    { runId, path: '/auth/v1/admin/users/' + id, operation: 'auth_owned_delete', method: 'DELETE', status: 200, cleanup: true },
    { runId, path: '/auth/v1/admin/users/' + id, operation: 'auth_owned_readback', method: 'GET', status: 404, cleanup: true },
  ]);
  return { packet, fixture, owned, cleanup, journal };
}
test('exact checkpoint ownership binds every Auth ID and object path', () => {
  const x = cleanupFixture(); assert.equal(validateExactCleanup(x.packet, x.fixture, x.owned, x.cleanup, x.journal), true);
});
for (const [name, mutate] of [
  ['self-consistent foreign ID', x => { x.owned.authIds[0] = 'foreign'; x.cleanup.auth[0].id = 'foreign'; }],
  ['wrong object bucket', x => { x.owned.objectPaths[0].bucket = 'other'; x.cleanup.objects[0].bucket = 'other'; }],
  ['missing original readback', x => x.journal.shift()],
  ['remaining fixture', x => x.cleanup.auth[0].remaining = 1],
]) test('cleanup rejects ' + name, () => { const x = cleanupFixture(); mutate(x); assert.throws(() => validateExactCleanup(x.packet, x.fixture, x.owned, x.cleanup, x.journal)); });
test('full closer refuses partial packet and closed historical envelope', () => {
  assert.throws(() => validateClosureConditions({ budget: { ...state(), closedAt: at }, journal: [], cleanup: {}, native: {}, runner: {}, now }));
  assert.throws(() => validateClosureConditions({ budget: { ...state(), cloud: 34, runtime: 16, total: 50, cleanup: 10 }, journal: [], cleanup: {}, native: { nativeCases: 7 }, runner: { apiExit: 1 }, now }));
});
function closureFixture() {
  const journal = [];
  const append = (operation, count, cleanup = false, status = 200) => {
    for (let i = 0; i < count; i++) journal.push({ ordinal: journal.length + 1, operation,
      headersRedacted: true, cleanup, status, startedAt: at, endedAt: at });
  };
  for (const [op, n] of [['auth_generate_owned_no_email', 5], ['auth_verify_owned', 10],
    ['auth_owned_readback', 5], ['bucket_read_only', 3], ['owned_signed_ticket', 4],
    ['owned_original_upload', 1], ['owned_download', 2], ['owned_derivative_upload', 1], ['owned_object_delete', 1]]) append(op, n);
  append('auth_owned_delete', 5, true); append('auth_owned_readback', 5, true, 404);
  append('owned_object_delete', 1, true); append('owned_objects_readback', 2, true);
  const ids = Array.from({ length: 5 }, (_, i) => ({ id: 'synthetic-' + i, remaining: 0 }));
  return { budget: { ...state(), cloud: 45, runtime: 24, cleanup: 13, total: 69, phase: 'cleanup' },
    journal, cleanup: { verdict: 'PASS_EXACT_OWNED_CLEANUP', cloudCalls: 45, auth: ids,
      objects: [{ remaining: 0 }, { remaining: 0 }] },
    native: { nativeCases: 15, verdict: 'PASS_FIFTEEN_NATIVE_CASE_ORACLES_ONLY' },
    runner: { apiExit: 0 }, now: now + 1000 };
}
test('complete synthetic closure-condition fixture passes; it is never native evidence', () => {
  assert.equal(validateClosureConditions(closureFixture()).fullDay137Acceptance, false);
});
for (const [name, mutate] of [
  ['late closure', x => x.now = x.budget.deadlineMs],
  ['missing provider call', x => x.journal.pop()],
  ['credential-bearing header', x => x.journal[0].headersRedacted = false],
  ['collector/producer exit nonzero', x => x.runner.apiExit = 1],
  ['insufficient packet', x => x.native.nativeCases = 14],
]) test('full closer rejects ' + name, () => { const x = closureFixture(); mutate(x); assert.throws(() => validateClosureConditions(x)); });
test('wiring uses corrected timestamp oracle, new budget and bounded process wait', () => {
  const root = path.resolve(import.meta.dirname, '../../..'), read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
  const producer = read('backend/scripts/day137-final-provider-proof-r26.ts'), runner = read('scripts/qa/day137/Invoke-Day137FinalProvider-r26.ps1');
  assert(producer.includes("'../../scripts/qa/day137/day137-provider-budget-r26.mjs'"));
  assert(producer.includes('day137-final-provider-oracle-r24c.mjs'));
  assert(runner.includes('WaitForExit(30000)') && runner.includes('ConvertFrom-Json -DateKind String'));
  assert(runner.indexOf('$budget preflight') < runner.indexOf('$budget start'));
  assert(runner.includes('close-day137-final-provider-r26.mjs'));
});
