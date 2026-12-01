// Complements the historical pack validator; boolean supplemental flags are not proof.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadAndValidate, matchesRoute } from './validate-day137-pack.mjs';

const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function readVerifiedReference(root, ref) {
  assert(ref && typeof ref === 'object' && typeof ref.path === 'string', 'PROOF_REFERENCE_REQUIRED');
  assert(Number.isSafeInteger(ref.bytes) && ref.bytes > 0 && /^[a-f0-9]{64}$/.test(ref.sha256), 'PROOF_IDENTITY_REQUIRED');
  const allowed = fs.realpathSync(path.join(root, 'output-evidence/security/day137'));
  const resolved = fs.realpathSync(path.resolve(root, ref.path));
  assert(resolved.startsWith(allowed + path.sep), 'PROOF_PATH_OUTSIDE_DAY137');
  const bytes = fs.readFileSync(resolved);
  assert.equal(bytes.length, ref.bytes, 'PROOF_SIZE');
  assert.equal(sha(bytes), ref.sha256, 'PROOF_HASH');
  return JSON.parse(bytes.toString('utf8'));
}

export function validateCompletion({ base, results, contract, supplemental, loadReference }) {
  const checks = [];
  const check = (id, pass) => checks.push({ id, pass: Boolean(pass) });
  check('actual_api_runner_and_cleanup', base.execution.verdict === 'PASS' && base.cleanup.verdict === 'PASS');
  check('base_route_role_coverage', base.acceptance.missingTargetRows === 0);
  check('state_contract_source', contract?.sourceFingerprint === results.sourceFingerprint);
  check('state_contract_complete', contract?.resourceStateContractComplete === true);
  check('state_contract_no_unresolved_questions', Array.isArray(contract?.unresolved) && contract.unresolved.length === 0);
  const requirements = contract?.requirements ?? [];
  check('nonempty_unique_required_states', requirements.length > 0 && new Set(requirements.map(r => r.id)).size === requirements.length);
  const baselines = requirements.filter(r => r.state === 'baseline');
  check('baseline_denominator_not_reduced', baselines.length === base.acceptance.requiredRoleRows && contract?.baselineRowCount === baselines.length);
  const missing = [];
  for (const requirement of requirements) {
    const observations = results.cases.filter(c => c.requirementId === requirement.id);
    const observed = observations.some(c => c.verdict === 'PASS' && c.role === requirement.role &&
      c.state === requirement.state && matchesRoute(requirement, c) &&
      c.expected === requirement.expectedStatus && c.actual?.status === requirement.expectedStatus &&
      requirement.assertionIds.length > 0 && requirement.assertionIds.every(id => {
        const evidence = (c.fieldChecks ?? []).find(e => e.id === id);
        return evidence && Object.hasOwn(evidence, 'expected') && Object.hasOwn(evidence, 'actual') &&
          evidence.expected !== undefined && equal(evidence.expected, evidence.actual);
      }));
    if (!observed) missing.push(requirement.id);
  }
  check('all_required_resource_states_and_fields', missing.length === 0);
  const readProof = (key, kind) => {
    let proof;
    try { proof = loadReference(supplemental?.[key]); } catch { /* Missing/corrupt evidence never passes. */ }
    check(`${key}:identity`, proof?.kind === kind && proof.runId === results.runId &&
      proof.sourceFingerprint === results.sourceFingerprint);
    return proof;
  };
  const object = readProof('privateObjectProof', 'DAY137_REAL_PRIVATE_OBJECT');
  const observations = object?.observations ?? [];
  const has = (id, predicate) => observations.some(o => o.id === id && predicate(o));
  check('storage:real_member_bytes', has('member_download', o => o.status === 200 &&
    o.byteCount > 0 && /^[a-f0-9]{64}$/.test(o.expectedSha256) && o.expectedSha256 === o.actualSha256 &&
    o.cacheControl === 'private, no-store, max-age=0' && o.vary === 'Authorization'));
  check('storage:nonmember_denied', has('nonmember_download', o => o.status === 404 && o.privateBytesReturned === 0));
  check('storage:anonymous_denied', has('anonymous_download', o => o.status === 401 && o.privateBytesReturned === 0));
  check('storage:wrong_thread_denied', has('wrong_thread_download', o => o.status === 404 && o.privateBytesReturned === 0));
  check('storage:membership_revoked', has('revoked_download', o => o.status === 404 && o.membershipPresent === false && o.privateBytesReturned === 0));
  check('storage:public_bypass_denied', has('public_path', o => [400, 403, 404].includes(o.status) && o.privateBytesReturned === 0));
  check('storage:owned_cleanup_readback', has('object_cleanup', o => o.remainingOwnedObjects === 0 && o.fixturePrefix === results.runId));
  check('storage:configuration_unchanged', Boolean(object?.configBeforeSha256) && object?.configBeforeSha256 === object?.configAfterSha256);
  const quota = readProof('quotaProof', 'DAY137_INTEGRATED_REDIS_QUOTA');
  check('quota:threshold_and_retry_after', Number.isSafeInteger(quota?.productionLimit) && quota.productionLimit > 0 &&
    quota.allowedCount === quota.productionLimit && quota.deniedRequestOrdinal === quota.productionLimit + 1 &&
    quota.deniedStatus === 429 && quota.retryAfterSeconds > 0 && quota.redisCounter === quota.productionLimit && quota.redisTtlSeconds > 0);
  check('quota:account_isolation', quota?.otherAccountStatus === 200 && quota?.otherAccountIdentityVerified === true);
  check('quota:spoofed_ip_not_bypass', quota?.spoofedForwardedIpStatus === 429);
  check('quota:idempotent_single_charge', quota?.idempotentReplayCount >= 2 && quota?.idempotentChargeCount === 1);
  check('quota:failed_closed_without_writes', quota?.unavailableStatus === 503 && quota?.rejectedSqlBeforeHash === quota?.rejectedSqlAfterHash &&
    /^[a-f0-9]{64}$/.test(quota?.rejectedSqlBeforeHash ?? ''));
  return { verdict: checks.every(c => c.pass) ? 'PASS' : 'PARTIAL', checks,
    missingRequirementIds: missing, requiredStateRows: requirements.length,
    runtimeAcceptance: false, note: 'Validator result is not itself execution or human security sign-off.' };
}

export function loadCompletion(root, runId, contractRef, supplemental = {}) {
  const base = loadAndValidate(root, runId);
  const results = JSON.parse(fs.readFileSync(path.join(root, 'output-evidence/security/day137', runId, 'cross-role-results.json')));
  const contract = readVerifiedReference(root, contractRef);
  return validateCompletion({ base, results, contract, supplemental, loadReference: ref => readVerifiedReference(root, ref) });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  throw new Error('Use loadCompletion with frozen contract and artifact references; boolean shortcuts are forbidden.');
}
