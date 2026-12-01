import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { consolidate, validateConsolidatedContract } from './consolidate-day137-acceptance-r20.mjs';
import { buildCatalog, validateCatalog } from './consolidate-day137-acceptance-r21.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const current = buildCatalog(root);
const old = consolidate(root);
const boundRow = catalog => catalog.stateObligations.find(row => row.recipes.length);
const counterfactual = process.env.DAY137_CATALOG_COUNTERFACTUAL === '1';
const validate = counterfactual ? (_root, catalog) => validateConsolidatedContract(catalog) : validateCatalog;

test('positive catalog has 305 exact bindings and 15 unexecuted concrete recipes', () => {
  assert.equal(validateCatalog(root, current), true);
  assert.equal(current.existingBindingsToValidate, 305);
  assert.equal(current.pendingBaseline, 20);
  assert.equal(current.stateObligations.filter(row => row.proposedRecipe).length, 15);
});

for (const [name, mutate] of [
  ['nonexistent recipe', row => row.recipes[0].caseId = 'NONEXISTENT'],
  ['nonexistent plan', row => row.recipes[0].plan.path = 'missing-plan.json'],
  ['nonexistent oracle', row => row.recipes[0].oracle.path = 'missing-oracle.mjs'],
  ['stale reference hash', row => row.recipes[0].plan.sha256 = '0'.repeat(64)],
  ['wrong action URL', row => row.precondition[0].url = '/unrelated'],
  ['wrong role', row => row.precondition[0].role = 'anonymous-invalid'],
  ['wrong expected status', row => row.precondition[0].expectedStatuses = [299]],
]) {
  test('rejects ' + name, () => {
    const bad = structuredClone(counterfactual ? old : current);
    mutate(boundRow(bad));
    assert.throws(() => validate(root, bad));
  });
}

test('staging cannot be supported by verified native fixture', () => {
  const bad = structuredClone(counterfactual ? old : current);
  const staging = bad.stateObligations.find(row => row.id === 'PRIVATE_MEDIA:staging');
  if (!counterfactual) {
    const previous = old.stateObligations.find(row => row.id === staging.id);
    Object.assign(staging, structuredClone(previous), { acceptanceStatus: 'NOT_ACCEPTED' });
  }
  assert.throws(() => validate(root, bad));
});

test('rejects accepted state, full-day promotion and invalid canonical identity', () => {
  for (const mutate of [
    catalog => catalog.stateObligations[0].acceptanceStatus = 'PASS',
    catalog => catalog.fullDay137Acceptance = true,
    catalog => catalog.baseline.find(row => row.binding).binding.canonicalRequirementId = 'wrong',
  ]) {
    const bad = structuredClone(current); mutate(bad);
    assert.throws(() => validateCatalog(root, bad));
  }
});
