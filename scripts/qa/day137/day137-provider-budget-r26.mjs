import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { REQUIRED } from './day137-final-provider-oracle-r24c.mjs';

export const CONTRACT_ID = 'd137-final-provider-r26';
export const ORIGIN = 'https://qeoowayxfqyhfcgnrfnv.supabase.co';
export const LIMITS = Object.freeze({ cloud: 45, ordinary: 32, cleanup: 13, runtime: 80, minutes: 60, auth: 5, objects: 2 });
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const ROOT = path.resolve(import.meta.dirname, '../../..');

export function artifact(root, relative) {
  assert(typeof relative === 'string' && !path.isAbsolute(relative) && !relative.split(/[\\/]/).includes('..'), 'UNSAFE_REFERENCE');
  const resolved = path.resolve(root, relative);
  assert(resolved.startsWith(path.resolve(root) + path.sep), 'REFERENCE_OUTSIDE_ROOT');
  const bytes = fs.readFileSync(resolved);
  return { path: relative, bytes: bytes.length, sha256: sha(bytes) };
}

export function verifyReference(root, ref) {
  assert.deepEqual(artifact(root, ref.path), ref, 'ARTIFACT_HASH_DRIFT');
}

export function validateEnvelope(c, approval = null, parent = null) {
  assert.equal(c.schemaVersion, 1); assert.equal(c.day, 137);
  assert.equal(c.contractId, CONTRACT_ID, 'WRONG_CONTRACT_ID');
  assert(/^d137-final-provider-[a-z0-9-]{6,32}-r26$/.test(c.runId), 'FRESH_RUN_ID_REQUIRED');
  assert.equal(c.origin, ORIGIN); assert.equal(c.allowlistedProject, 'qeoowayxfqyhfcgnrfnv');
  assert.deepEqual(c.requiredCaseIds, REQUIRED);
  assert.deepEqual([c.cloudCallsMax, c.cloudOrdinaryMax, c.cloudCleanupReserve, c.runtimeCallsMax,
    c.runtimeMinutesMax, c.maximumOwnedAuthAccounts, c.maximumOwnedStorageObjects, c.modelEvaluationCallsMax],
  [45, 32, 13, 80, 60, 5, 2, 0], 'SCOPE_CAP_DRIFT');
  assert.equal(c.fullDay137Acceptance, false);
  assert.equal(c.authorityStatus, 'APPROVED_EXACT_SCOPE', 'FRESH_AUTHORITY_REQUIRED');
  assert(approval && c.authorityApproval, 'APPROVAL_ARTIFACT_REQUIRED');
  assert.equal(approval.kind, 'direct-human-exact-scope');
  assert.equal(approval.contractId, c.contractId); assert.equal(approval.runId, c.runId, 'PRIOR_APPROVAL_NOT_REUSABLE');
  assert.deepEqual(approval.limits, LIMITS); assert.equal(approval.origin, c.origin);
  assert(typeof approval.question === 'string' && approval.question.trim().length > 0);
  assert(typeof approval.humanReply === 'string' && approval.humanReply.trim().length > 0);
  assert(Number.isFinite(Date.parse(approval.recordedAt)));
  if (c.parentContract) {
    assert(parent, 'PARENT_CONTRACT_REQUIRED');
    assert.equal(parent.fullDay137Acceptance, false);
    assert(Number.isFinite(Date.parse(parent.startedAt)) && Number.isFinite(Date.parse(parent.absoluteDeadline)));
    assert(Date.parse(parent.absoluteDeadline) > Date.parse(parent.startedAt), 'PARENT_CLOCK');
  }
  return true;
}

export function loadEnvelope(envelopePath, root = ROOT) {
  const rel = path.relative(root, envelopePath).replaceAll('\\', '/');
  assert(rel.startsWith('output-evidence/security/day137/') && !rel.split('/').includes('..'), 'UNSAFE_ENVELOPE');
  const c = JSON.parse(fs.readFileSync(envelopePath, 'utf8'));
  // Authority is validated before any clock/service/provider side effect.
  if (c.authorityStatus !== 'APPROVED_EXACT_SCOPE') validateEnvelope(c);
  verifyReference(root, c.authorityApproval);
  const approval = JSON.parse(fs.readFileSync(path.join(root, c.authorityApproval.path), 'utf8'));
  let parent = null;
  if (c.parentContract) {
    verifyReference(root, c.parentContract);
    parent = JSON.parse(fs.readFileSync(path.join(root, c.parentContract.path), 'utf8'));
  }
  validateEnvelope(c, approval, parent);
  assert(Array.isArray(c.refs) && c.refs.length > 0);
  assert.equal(new Set(c.refs.map(r => r.path)).size, c.refs.length, 'DUPLICATE_REFERENCE');
  c.refs.forEach(r => verifyReference(root, r));
  verifyReference(root, c.sourceManifest);
  const source = JSON.parse(fs.readFileSync(path.join(root, c.sourceManifest.path), 'utf8'));
  assert.equal(source.sourceFingerprint, c.sourceFingerprint);
  source.files.forEach(r => verifyReference(root, r));
  return { contract: c, approval, parent, root, envelopeRef: artifact(root, rel) };
}

export function validateBudget(s, c, envelopeHash, parent = null) {
  assert.equal(s.envelopeId, c.contractId); assert.equal(s.runId, c.runId);
  assert.equal(s.envelopeSha256, envelopeHash, 'ENVELOPE_CHANGED');
  assert(!s.closedAt && s.newRequestsAllowed !== false, 'CLOSED_ENVELOPE');
  const started = Date.parse(s.startedAt);
  if (c.parentContract) {
    assert(parent, 'PARENT_CONTRACT_REQUIRED');
    assert(started >= Date.parse(parent.startedAt) && started < Date.parse(parent.absoluteDeadline), 'PARENT_CLOCK');
    assert.equal(s.parentDeadlineMs, Date.parse(parent.absoluteDeadline), 'PARENT_CLOCK');
    assert.equal(s.deadlineMs, Math.min(started + 3600000, s.parentDeadlineMs), 'CLOCK_RESET_FORBIDDEN');
  } else assert.equal(s.deadlineMs, started + 3600000, 'CLOCK_RESET_FORBIDDEN');
  for (const key of ['cloud', 'runtime', 'cleanup', 'total']) assert(Number.isSafeInteger(s[key]) && s[key] >= 0);
  assert.equal(s.total, s.cloud + s.runtime, 'COUNT_CORRUPTION');
  assert(s.cloud <= 45 && s.runtime <= 80 && s.cleanup <= 13 && s.cleanup <= s.cloud);
  assert(['ordinary', 'cleanup'].includes(s.phase));
  return true;
}

export function initializeBudget(envelopePath, now = Date.now(), root) {
  const { contract: c, parent, envelopeRef } = loadEnvelope(envelopePath, root);
  const parentDeadlineMs = parent ? Date.parse(parent.absoluteDeadline) : undefined;
  const deadlineMs = Math.min(now + 3600000, parentDeadlineMs ?? Infinity);
  assert((!parent || now >= Date.parse(parent.startedAt)) && deadlineMs - now > 600000, 'INSUFFICIENT_CLEANUP_RESERVE');
  const out = path.join(path.dirname(envelopePath), 'request-budget.json');
  fs.writeFileSync(out, JSON.stringify({ envelopeId: c.contractId, runId: c.runId,
    envelopeSha256: envelopeRef.sha256, startedAt: new Date(now).toISOString(), deadlineMs, parentDeadlineMs,
    total: 0, cloud: 0, runtime: 0, cleanup: 0, phase: 'ordinary' }, null, 2) + '\n', { flag: 'wx' });
  return out;
}

export function claimRequest(envelopePath, kind = 'runtime', cleanup = false, now = Date.now(), root = ROOT) {
  const bytes = fs.readFileSync(envelopePath);
  const c = JSON.parse(bytes), p = path.join(path.dirname(envelopePath), 'request-budget.json');
  const s = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (c.parentContract) verifyReference(root, c.parentContract);
  const parent = c.parentContract ? JSON.parse(fs.readFileSync(path.join(root, c.parentContract.path), 'utf8')) : null;
  validateBudget(s, c, sha(bytes), parent);
  try {
    assert(['runtime', 'cloud'].includes(kind)); assert(!cleanup || kind === 'cloud');
    assert(cleanup || s.phase === 'ordinary', 'CLEANUP_IS_TERMINAL');
    assert(now >= Date.parse(s.startedAt) && now < s.deadlineMs - (cleanup ? 0 : 600000), 'CLEANUP_RESERVE');
    const cap = kind === 'cloud' ? (cleanup ? 45 : 32) : 80;
    assert(s[kind] < cap && (!cleanup || s.cleanup < 13), 'REQUEST_BUDGET');
    s[kind]++; s.total++;
    if (cleanup) { s.cleanup++; s.phase = 'cleanup'; }
    s.updatedAt = new Date(now).toISOString();
    fs.writeFileSync(p, JSON.stringify(s, null, 2) + '\n');
    return s;
  } catch (error) {
    s.phase = 'cleanup'; s.firstFailure ??= { reason: String(error), at: new Date(now).toISOString() };
    fs.writeFileSync(p, JSON.stringify(s, null, 2) + '\n'); throw error;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  if (process.argv[2] === 'start') console.log(initializeBudget(process.argv[3]));
  else if (process.argv[2] === 'preflight') {
    const { contract, envelopeRef } = loadEnvelope(process.argv[3]);
    console.log(JSON.stringify({ verdict: 'PASS_APPROVED_FRESH_CONTRACT_ONLY', runId: contract.runId,
      envelope: envelopeRef, newRequestsDispatched: 0, fullDay137Acceptance: false }));
  } else throw new Error('Unknown command');
}
