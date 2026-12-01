import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { consolidate } from './consolidate-day137-acceptance-r20.mjs';
import { PENDING_STATE_RECIPES, validatePendingStateRecipes } from './day137-pending-state-recipes-r21.mjs';

const evidence = 'output-evidence/security/day137/';
export function artifact(root, relative) {
  assert.equal(typeof relative, 'string');
  assert(!path.isAbsolute(relative) && !relative.split(/[\\/]/).includes('..'), 'UNSAFE_REFERENCE');
  const bytes = fs.readFileSync(path.join(root, relative));
  return { path: relative, bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex') };
}

function checkReference(root, reference) {
  assert.equal(typeof reference?.bytes, 'number', 'REFERENCE_SIZE_REQUIRED');
  assert.match(reference.sha256, /^[a-f0-9]{64}$/, 'REFERENCE_HASH_REQUIRED');
  assert.deepEqual(artifact(root, reference.path), reference, 'REFERENCE_DRIFT');
}

function read(root, relative) {
  return JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
}

function checkRecipeBinding(root, row, binding) {
  checkReference(root, binding.plan);
  checkReference(root, binding.oracle);
  const packet = read(root, binding.plan.path);
  const cases = packet.cases ?? packet;
  assert(Array.isArray(cases), 'PLAN_CASES_REQUIRED');
  const matches = cases.filter(candidate => candidate.id === binding.caseId);
  assert.equal(matches.length, 1, 'RECIPE_MISSING_OR_DUPLICATED');
  const recipe = matches[0];
  const precondition = row.precondition.find(candidate => candidate.caseId === binding.caseId);
  assert(precondition, 'PRECONDITION_BINDING_REQUIRED');
  for (const key of ['role', 'method', 'url']) {
    assert.equal(precondition[key], recipe[key], 'RECIPE_IDENTITY:' + key);
  }
  assert.equal(precondition.recipeState, recipe.state, 'RECIPE_STATE_DRIFT');
  assert.deepEqual(precondition.expectedStatuses,
    recipe.expectedStatuses ?? [recipe.expectedStatus], 'RECIPE_ORACLE_DRIFT');
  // R20's label was "staging", but the native fixture status was verified.
  // Do not relabel frozen observations or promote label-only state coverage.
  assert.notEqual(row.id, 'PRIVATE_MEDIA:staging', 'NATIVE_STAGING_PREDICATE_NOT_PROVEN');
}

export function validateCatalog(root, catalog) {
  assert.equal(catalog.schemaVersion, 2);
  assert.equal(catalog.baseline.length, 325);
  assert.equal(new Set(catalog.baseline.map(row => row.id)).size, 325);
  assert.equal(catalog.stateObligations.length, 59);
  assert.equal(new Set(catalog.stateObligations.map(row => row.id)).size, 59);
  for (const row of catalog.baseline) {
    assert(row.source.length && row.assertionIds.length && row.expectedStatus >= 200);
    for (const source of row.source) {
      assert.equal(artifact(root, source.path).sha256, source.sha256, 'SOURCE_DRIFT');
    }
    assert(['EXISTING_BINDING_TO_VALIDATE', 'NATIVE_PACKET_REQUIRED'].includes(row.status));
    if (row.binding) {
      assert.equal(row.status, 'EXISTING_BINDING_TO_VALIDATE');
      assert.equal(row.binding.canonicalRequirementId, row.id, 'CANONICAL_IDENTITY');
      for (const key of ['sql', 'bindingManifest']) checkReference(root, row.binding[key]);
      // Persistence R6 stores the raw response in its anchored recipe packet,
      // not a standalone response file. Preserve that schema and validation status.
      checkReference(root, row.binding.response ?? row.binding.recipe);
    } else assert(row.requiredCheckpoints.length, 'MISSING_NATIVE_CHECKPOINTS');
  }
  for (const row of catalog.stateObligations) {
    assert(row.precondition && row.requiredOracle);
    assert.equal(row.acceptanceStatus, 'NOT_ACCEPTED');
    if (row.status === 'RECIPE_BOUND_NOT_ACCEPTED') {
      assert(row.recipes.length && Array.isArray(row.precondition));
      row.recipes.forEach(binding => checkRecipeBinding(root, row, binding));
    } else {
      assert.equal(row.status, 'CONCRETE_RECIPE_NOT_EXECUTED');
      assert.equal(row.recipes.length, 0);
      assert.equal(row.proposedRecipe.id, row.id);
    }
  }
  validatePendingStateRecipes({ root,
    recipes: catalog.stateObligations.filter(row => row.proposedRecipe).map(row => row.proposedRecipe) });
  assert.equal(catalog.existingBindingsToValidate, catalog.baseline.filter(row => row.binding).length);
  assert.equal(catalog.pendingBaseline, 325 - catalog.existingBindingsToValidate);
  assert.equal(catalog.declaredStateRecipeInventoryComplete, true);
  assert.equal(catalog.resourceStateContractComplete, false);
  assert.equal(catalog.fullDay137Acceptance, false);
  return true;
}

export function buildCatalog(root) {
  const catalog = consolidate(root);
  catalog.schemaVersion = 2;
  const closure = evidence + 'd137-private-media-20261005-r20/canonical-bindings.json';
  const packet = read(root, closure);
  assert.equal(packet.sourceFingerprint, catalog.sourceFingerprint);
  for (const binding of packet.bindings) {
    const row = catalog.baseline.find(row => row.id === binding.canonicalRequirementId);
    assert(row && !row.binding, 'DUPLICATE_OR_UNKNOWN_NEW_BINDING');
    row.binding = { ...binding, bindingManifest: artifact(root, closure) };
    row.status = 'EXISTING_BINDING_TO_VALIDATE';
    delete row.requiredCheckpoints;
  }
  validatePendingStateRecipes({ root, recipes: PENDING_STATE_RECIPES });
  for (const row of catalog.stateObligations) {
    row.acceptanceStatus = 'NOT_ACCEPTED';
    const proposed = PENDING_STATE_RECIPES.find(recipe => recipe.id === row.id);
    if (proposed) {
      row.supersededLabelOnlyRecipes = row.recipes;
      row.recipes = [];
      row.precondition = proposed.precondition;
      row.proposedRecipe = proposed;
      row.status = 'CONCRETE_RECIPE_NOT_EXECUTED';
    }
  }
  catalog.existingBindingsToValidate = catalog.baseline.filter(row => row.binding).length;
  catalog.pendingBaseline = 325 - catalog.existingBindingsToValidate;
  catalog.declaredStateRecipeInventoryComplete = true;
  catalog.resourceStateContractComplete = false;
  catalog.bindingLimitations = [
    'A recipe binding is not product acceptance or native-state proof',
    'R20 staging label describes verified fixture; preserved historical labels are not state coverage',
    'Public bypass R11 observation is historical only; R20 direct public-path probe was not executed',
    'All 59 states require predicate/effect review and final-source native acceptance',
  ];
  validateCatalog(root, catalog);
  return catalog;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(import.meta.dirname, '../../..');
  const out = path.join(root, evidence, 'd137-contract-20261005-r21');
  assert(!fs.existsSync(out), 'IMMUTABLE_RUN');
  const catalog = buildCatalog(root);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'acceptance-contract.json'), JSON.stringify(catalog, null, 2) + '\n', { flag: 'wx' });
  const summary = { verdict: 'PASS_REFERENCE_VALIDATION_NOT_PRODUCT_ACCEPTANCE',
    baseline: 325, existingBindingsToValidate: catalog.existingBindingsToValidate,
    pendingBaseline: catalog.pendingBaseline, states: 59,
    existingRecipeBindings: catalog.stateObligations.filter(row => row.recipes.length).length,
    concreteRecipesNotExecuted: catalog.stateObligations.filter(row => row.proposedRecipe).length,
    resourceStateContractComplete: false, fullDay137Acceptance: false };
  fs.writeFileSync(path.join(out, 'validation.json'), JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(summary));
}
