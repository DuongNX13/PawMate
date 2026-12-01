import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAnchoredFields, validateCompletionR5, resolvePointer } from './validate-day137-completion-r5.mjs';
import { validateCompletion } from './validate-day137-completion.mjs';

const fingerprint = 'a'.repeat(64), producer = 'b'.repeat(64);
const templateValidator = process.env.D137_COMPLETION_MUTATION === 'TEMPLATE_ONLY'
  ? (await import(process.env.D137_COUNTERFACTUAL_MODULE)).validateAnchoredFields : validateAnchoredFields;
const fixture = () => {
  const results = { runId: 'synthetic-local-not-product', sourceFingerprint: fingerprint, cases: [{
    id: 'synthetic-observation', runId: 'synthetic-local-not-product', sourceFingerprint: fingerprint,
    requirementId: 'synthetic-state', method: 'GET', url: '/pets/synthetic', role: 'owner_adopter', state: 'baseline',
    expected: 200, actual: { status: 200 }, verdict: 'PASS', fieldChecks: [{ id: 'owner_binding',
      expected: 'synthetic-owner', actual: 'synthetic-owner', projectionRef: 'projection' }] }] };
  const contract = { sourceFingerprint: fingerprint, fixtureRef: 'fixture', requirements: [{
    id: 'synthetic-state', method: 'GET', path: '/pets/:id', role: 'owner_adopter', state: 'baseline', expectedStatus: 200,
    assertionIds: ['owner_binding'], assertionOracles: [{ id: 'owner_binding', expected: { kind: 'fixture', pointer: '/owner/id' },
      actual: { source: 'sql_after', pointer: '/pet/ownerId', producerSourceSha256: producer } }] }],
    baselineRowCount: 1, resourceStateContractComplete: true, unresolved: [] };
  const proofs = { fixture: { kind: 'DAY137_EXPECTED_FIXTURE', runId: results.runId, sourceFingerprint: fingerprint,
    values: { owner: { id: 'synthetic-owner' } } }, projection: { kind: 'DAY137_INDEPENDENT_FIELD_PROJECTION',
    runId: results.runId, caseId: results.cases[0].id, requirementId: 'synthetic-state', sourceFingerprint: fingerprint,
    role: 'owner_adopter', state: 'baseline', method: 'GET', url: '/pets/synthetic', status: 200,
    producerKind: 'independent_sql', producerSourceSha256: producer, sql_after: { pet: { ownerId: 'synthetic-owner' } } } };
  return { results, contract, proofs, loadReference: key => { assert(Object.hasOwn(proofs, key)); return proofs[key]; } };
};

test('positive fixture is reachable, not product execution', () => assert.equal(validateAnchoredFields(fixture()).verdict, 'PASS_ANCHORED_FIELD_PROOF'));
test('regression matching wrong expected and actual cannot pass', () => {
  const x = fixture(); x.results.cases[0].fieldChecks[0].expected = 'foreign-owner';
  x.results.cases[0].fieldChecks[0].actual = 'foreign-owner';
  const observed = process.env.D137_COMPLETION_MUTATION === 'LEGACY_EQUAL_ONLY'
    ? x.results.cases[0].fieldChecks.every(f => f.expected === f.actual) : validateAnchoredFields(x).verdict === 'PASS_ANCHORED_FIELD_PROOF';
  assert.equal(observed, false, 'LEGACY_EQUAL_ONLY_MATCHING_WRONG_OWNER');
});
test('regression same-pattern different-resource projection cannot pass', () => {
  const x = fixture(); x.proofs.projection.url = '/pets/unrelated-resource';
  assert.equal(templateValidator(x).verdict, 'PARTIAL', 'TEMPLATE_ONLY_FOREIGN_RESOURCE');
});
const negatives = {
  no_fixture: x => { x.contract.fixtureRef = 'missing'; },
  wrong_fixture_run: x => { x.proofs.fixture.runId = 'foreign'; },
  wrong_fixture_source: x => { x.proofs.fixture.sourceFingerprint = 'f'.repeat(64); },
  stale_contract: x => { x.contract.sourceFingerprint = 'f'.repeat(64); },
  missing_oracle: x => { delete x.contract.requirements[0].assertionOracles; },
  duplicate_assertion: x => { x.contract.requirements[0].assertionIds.push('owner_binding'); },
  duplicate_field: x => { x.results.cases[0].fieldChecks.push(x.results.cases[0].fieldChecks[0]); },
  no_expectation: x => { x.contract.requirements[0].assertionOracles[0].expected = {}; },
  missing_fixture_pointer: x => { x.contract.requirements[0].assertionOracles[0].expected.pointer = '/unknown'; },
  missing_projection: x => { x.results.cases[0].fieldChecks[0].projectionRef = 'missing'; },
  matching_forged_projection: x => { x.proofs.projection.sql_after.pet.ownerId = 'foreign-owner'; },
  observation_not_sql_value: x => { x.proofs.projection.sql_after.pet.ownerId = null; },
  wrong_proof_case: x => { x.proofs.projection.caseId = 'foreign'; },
  wrong_proof_source: x => { x.proofs.projection.sourceFingerprint = 'f'.repeat(64); },
  wrong_proof_role: x => { x.proofs.projection.role = 'outsider'; },
  wrong_proof_route: x => { x.proofs.projection.url = '/health/synthetic'; },
  wrong_proof_query: x => { x.proofs.projection.url = '/pets/synthetic?owner=foreign'; },
  missing_case_id: x => { x.results.cases[0].id = ''; x.proofs.projection.caseId = ''; },
  wrong_producer: x => { x.proofs.projection.producerSourceSha256 = 'f'.repeat(64); },
  response_is_not_sql: x => { x.proofs.projection.producerKind = 'response'; },
  wrong_status: x => { x.proofs.projection.status = 404; },
  wrong_observation_run: x => { x.results.cases[0].runId = 'foreign'; },
  wrong_state: x => { x.results.cases[0].state = 'deleted'; },
  empty_requirements: x => { x.contract.requirements = []; },
};
for (const [name, mutate] of Object.entries(negatives)) test(`rejects ${name}`, () => {
  const x = fixture(); mutate(x); assert.equal(validateAnchoredFields(x).verdict, 'PARTIAL');
});
test('literal expectation anchored by contract, not result', () => {
  const x = fixture(); x.contract.requirements[0].assertionOracles[0].expected = { kind: 'literal', value: 'synthetic-owner' };
  assert.equal(validateAnchoredFields(x).verdict, 'PASS_ANCHORED_FIELD_PROOF');
  x.results.cases[0].fieldChecks[0].expected = 'foreign-owner'; x.results.cases[0].fieldChecks[0].actual = 'foreign-owner';
  assert.equal(validateAnchoredFields(x).verdict, 'PARTIAL');
});
test('JSON pointer preserves null, escapes and exact types; rejects inherited/invalid paths', () => {
  assert.equal(resolvePointer({ 'a/b': { '~': null } }, '/a~1b/~0'), null);
  assert.throws(() => resolvePointer({}, '/toString'));
  assert.throws(() => resolvePointer({}, '/a~2b'));
  assert.throws(() => resolvePointer({}, ''));
  assert.throws(() => resolvePointer({ x: undefined }, '/x'));
  assert.throws(() => resolvePointer(null, '/x'));
});
test('full completion cannot regain legacy field PASS after anchored rejection', () => {
  const x = fixture();
  // Missing storage/quota remain PARTIAL independently. Isolate the field check.
  const args = { ...x, base: { execution: { verdict: 'PASS' }, cleanup: { verdict: 'PASS' },
    acceptance: { requiredRoleRows: 1, missingTargetRows: 0 } }, supplemental: {} };
  assert.equal(validateCompletion(args).checks.find(c => c.id === 'all_required_resource_states_and_fields').pass, true);
  assert.equal(validateCompletionR5(args).checks.find(c => c.id === 'all_required_resource_states_and_fields').pass, true);
  x.results.cases[0].fieldChecks[0].expected = 'foreign-owner'; x.results.cases[0].fieldChecks[0].actual = 'foreign-owner';
  assert.equal(validateCompletion(args).checks.find(c => c.id === 'all_required_resource_states_and_fields').pass, true);
  const strict = validateCompletionR5(args);
  assert.equal(strict.checks.find(c => c.id === 'all_required_resource_states_and_fields').pass, false);
  assert.equal(strict.verdict, 'PARTIAL');
});
