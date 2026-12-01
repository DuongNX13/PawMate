// New, stricter version. Historical validators and their evidence stay immutable.
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { validateCompletion, readVerifiedReference } from './validate-day137-completion.mjs';
import { matchesRoute } from './validate-day137-pack.mjs';

const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

export function resolvePointer(value, pointer) {
  assert.equal(typeof pointer, 'string', 'POINTER_REQUIRED');
  assert(pointer.startsWith('/') && pointer.length > 1, 'NONEMPTY_POINTER_REQUIRED');
  for (const token of pointer.slice(1).split('/')) {
    assert(!/~(?![01])/u.test(token), 'INVALID_POINTER_ESCAPE');
    const key = token.replaceAll('~1', '/').replaceAll('~0', '~');
    assert(value !== null && typeof value === 'object' && Object.hasOwn(value, key), 'PROJECTION_MISSING');
    value = value[key];
  }
  assert.notEqual(value, undefined, 'UNDEFINED_PROJECTION');
  return value;
}

// Contract and fixture references must come from the separately frozen preflight,
// not be supplied by a result file. This function validates proof, not execution.
export function validateAnchoredFields({ results, contract, loadReference }) {
  const missing = [];
  let fixture;
  try {
    fixture = loadReference(contract.fixtureRef);
    assert.equal(fixture.kind, 'DAY137_EXPECTED_FIXTURE');
    assert.equal(fixture.runId, results.runId);
    assert.equal(fixture.sourceFingerprint, results.sourceFingerprint);
    assert(digest(results.sourceFingerprint));
    assert.equal(contract.sourceFingerprint, results.sourceFingerprint);
    assert(fixture.values && typeof fixture.values === 'object');
  } catch {
    return { verdict: 'PARTIAL', missingRequirementIds: (contract.requirements ?? []).map(r => r.id),
      failures: ['MISSING_OR_INVALID_FROZEN_EXPECTATION_FIXTURE'] };
  }
  const requirements = contract.requirements ?? [];
  for (const requirement of requirements) {
    const observed = results.cases.filter(c => c.requirementId === requirement.id);
    const valid = observed.some(c => {
      try {
        assert(typeof c.id === 'string' && c.id.length > 0, 'CASE_ID_REQUIRED');
        assert(typeof requirement.id === 'string' && requirement.id.length > 0, 'REQUIREMENT_ID_REQUIRED');
        assert(typeof c.url === 'string' && c.url.startsWith('/'), 'CONCRETE_REQUEST_REQUIRED');
        assert.equal(c.runId, results.runId);
        assert.equal(c.sourceFingerprint, results.sourceFingerprint);
        assert.equal(c.verdict, 'PASS');
        assert.equal(c.role, requirement.role);
        assert.equal(c.state, requirement.state);
        assert(matchesRoute(requirement, c));
        assert.equal(c.expected, requirement.expectedStatus);
        assert.equal(c.actual?.status, requirement.expectedStatus);
        const ids = requirement.assertionIds;
        const oracles = requirement.assertionOracles;
        assert(Array.isArray(ids) && ids.length > 0 && new Set(ids).size === ids.length);
        assert(Array.isArray(oracles) && oracles.length === ids.length);
        assert.deepEqual(oracles.map(o => o.id).sort(), [...ids].sort());
        assert(Array.isArray(c.fieldChecks));
        for (const oracle of oracles) {
          const fields = c.fieldChecks.filter(f => f.id === oracle.id);
          assert.equal(fields.length, 1, 'UNIQUE_FIELD_PROOF_REQUIRED');
          const field = fields[0];
          const expected = oracle.expected?.kind === 'fixture'
            ? resolvePointer(fixture.values, oracle.expected.pointer)
            : oracle.expected?.kind === 'literal' && Object.hasOwn(oracle.expected, 'value')
              ? oracle.expected.value : undefined;
          assert.notEqual(expected, undefined, 'CONTRACT_EXPECTATION_REQUIRED');
          assert(isDeepStrictEqual(field.expected, expected), 'EXPECTATION_NOT_ANCHORED');
          assert(isDeepStrictEqual(field.actual, expected), 'ACTUAL_NOT_EXPECTED');
          const proof = loadReference(field.projectionRef);
          assert.equal(proof.kind, 'DAY137_INDEPENDENT_FIELD_PROJECTION');
          assert.equal(proof.runId, results.runId);
          assert.equal(proof.caseId, c.id);
          assert.equal(proof.requirementId, requirement.id);
          assert.equal(proof.sourceFingerprint, results.sourceFingerprint);
          assert.equal(proof.role, c.role);
          assert.equal(proof.state, c.state);
          assert(matchesRoute(requirement, proof));
          // Template match alone permits Pet B evidence for a Pet A request.
          // Retain query identity too; collection filters may be semantic.
          assert.equal(proof.method, c.method, 'CONCRETE_METHOD_MISMATCH');
          assert.equal(proof.url, c.url, 'CONCRETE_REQUEST_MISMATCH');
          assert.equal(proof.status, requirement.expectedStatus);
          const source = oracle.actual?.source;
          assert(['response', 'sql_after', 'object'].includes(source), 'PROJECTION_SOURCE_REQUIRED');
          assert(digest(oracle.actual.producerSourceSha256), 'FROZEN_PRODUCER_IDENTITY_REQUIRED');
          assert.equal(proof.producerSourceSha256, oracle.actual.producerSourceSha256);
          assert.equal(proof.producerKind, source === 'sql_after' ? 'independent_sql' : source);
          assert(isDeepStrictEqual(resolvePointer(proof[source], oracle.actual.pointer), field.actual), 'OBSERVATION_NOT_BOUND_TO_PROJECTION');
        }
        return true;
      } catch { return false; }
    });
    if (!valid) missing.push(requirement.id);
  }
  return { verdict: requirements.length > 0 && missing.length === 0 ? 'PASS_ANCHORED_FIELD_PROOF' : 'PARTIAL',
    missingRequirementIds: missing, failures: [] };
}

export function validateCompletionR5(args) {
  const historical = validateCompletion(args);
  const anchored = validateAnchoredFields(args);
  const checks = historical.checks.map(check => check.id === 'all_required_resource_states_and_fields'
    ? { ...check, pass: anchored.verdict === 'PASS_ANCHORED_FIELD_PROOF' } : check);
  return { ...historical, checks, verdict: checks.every(c => c.pass) ? 'PASS' : 'PARTIAL',
    missingRequirementIds: anchored.missingRequirementIds, anchoredFields: anchored,
    runtimeAcceptance: false, note: 'Anchored artifact proof only; not new API/SQL execution or security sign-off.' };
}

export function validateFrozenCompletionR5(root, args, frozenContractRef) {
  // Never read a contract reference from a runtime result or allow a caller to
  // substitute an unverified loader in the disk-backed acceptance entrypoint.
  const contract = readVerifiedReference(root, frozenContractRef);
  return validateCompletionR5({ ...args, contract, loadReference: ref => readVerifiedReference(root, ref) });
}
