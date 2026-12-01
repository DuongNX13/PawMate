import test from 'node:test';
import assert from 'node:assert/strict';
import { sha256, validatePack, matchesRoute } from './validate-day137-pack.mjs';
const state = { users: { count: 1, contentHash: 'a'.repeat(32) } };
const fixture = () => ({ contract: { sourceFingerprint: 'fixture-fingerprint', roles: ['anonymous'], localEnvelope: { maxApiRequests: 800 } },
  results: { runId: 'synthetic-validator-fixture-not-product-evidence', sourceFingerprint: 'fixture-fingerprint', requestCount: 1,
    cases: [{ id: 'synthetic-001', runId: 'synthetic-validator-fixture-not-product-evidence', sourceFingerprint: 'fixture-fingerprint', role: 'anonymous', method: 'GET', url: '/pets/fixture', expected: 401, actual: { status: 401 }, basis: 'synthetic validator contract', reviewer: 'unit-fixture', startedAt: '2026-10-01T00:00:00Z', endedAt: '2026-10-01T00:00:01Z', precondition: { fixtureUsers: { owner: 'fixture' }, beforeSqlHash: sha256(JSON.stringify(state)) }, sqlOracle: 'synthetic-001-sql.json', verdict: 'PASS' }] },
  routes: [{ method: 'GET', path: '/pets/:petId' }], db4: { success: true, numPassedTestSuites: 4, numPassedTests: 10, numPendingTests: 0, numFailedTests: 0 }, sourceIntact: true, provenanceIntact: true, runnerExit: 0, sourceTableNames: ['users'],
  cleanup: { processOwned: true, postgresStopped: true, portReleased: true, dataRemoved: true, redisStopped: true, redisPortReleased: true },
  fixtureCleanup: { runId: 'synthetic-validator-fixture-not-product-evidence', remainingRows: 0, redisRemaining: 0, sqlAfter: { users: { count: 0 } } },
  loadOracle: () => ({ runId: 'synthetic-validator-fixture-not-product-evidence', id: 'synthetic-001', before: structuredClone(state), after: structuredClone(state) }),
  supplemental: { privateObjectProof: true, quotaProof: true, resourceStateContractReviewed: true },
});
test('valid synthetic pack is accepted (not an executed product case)', () => assert.equal(validatePack(fixture()).acceptance.verdict, 'PASS'));
const mutations = {
  wrong_source: x => { x.results.sourceFingerprint = 'stale'; },
  wrong_run: x => { x.results.cases[0].runId = 'another-run'; },
  missing_sql: x => { x.loadOracle = () => { throw new Error('missing'); }; },
  stale_fixture_sql: x => { x.results.cases[0].precondition.beforeSqlHash = 'stale'; },
  skipped_db: x => { x.db4.numPendingTests = 1; },
  source_drift: x => { x.sourceIntact = false; },
  harness_drift: x => { x.provenanceIntact = false; },
  nonzero_case: x => { x.results.cases[0].verdict = 'FAIL'; },
  runner_nonzero_with_all_cases_green: x => { x.runnerExit = 1; },
  missing_runner_exit: x => { x.runnerExit = undefined; },
  unexpected_status: x => { x.results.cases[0].actual.status = 200; },
  missing_case: x => { x.results.cases = []; },
  rejected_write_effect: x => { x.loadOracle = () => ({ runId: x.results.runId, id: 'synthetic-001', before: state, after: { users: { count: 2, contentHash: 'b'.repeat(32) } } }); },
};
for (const [name, mutate] of Object.entries(mutations)) test(`rejects ${name}`, () => { const x = fixture(); mutate(x); assert.notEqual(validatePack(x).acceptance.verdict, 'PASS'); });
for (const key of ['postgresStopped', 'redisPortReleased', 'dataRemoved']) test(`cleanup fails without ${key}`, () => { const x = fixture(); x.cleanup[key] = false; assert.equal(validatePack(x).cleanup.verdict, 'FAIL'); assert.notEqual(validatePack(x).acceptance.verdict, 'PASS'); });
test('flag-off evidence cannot cover target-enabled row', () => { const x = fixture(); x.results.cases[0].id = 'D137-FLAG-0-anonymous'; assert.equal(validatePack(x).acceptance.missingTargetRows, 1); });
test('missing Storage proof stays PARTIAL even with green APIs', () => { const x = fixture(); x.supplemental.privateObjectProof = false; assert.equal(validatePack(x).acceptance.verdict, 'PARTIAL'); });
test('route matching is anchored and method-sensitive', () => { assert(matchesRoute({ method: 'GET', path: '/pets/:id' }, { method: 'GET', url: '/pets/abc?limit=1' })); assert(!matchesRoute({ method: 'GET', path: '/pets/:id' }, { method: 'GET', url: '/pets/abc/reminders' })); });
test('counterfactual: green cases plus nonzero final exit cannot pass', () => {
  const x = fixture(); x.runnerExit = 1;
  const result = validatePack(x);
  // Controlled restoration of the pre-fix validator bug: ignoring final exit.
  const preFixChecks = result.execution.checks.filter(c => c.id !== 'final_runner_exit_zero');
  assert(preFixChecks.every(c => c.pass), 'mutation must reproduce the blind spot');
  assert.equal(result.execution.verdict, 'FAIL');
});
