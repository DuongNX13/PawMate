import test from 'node:test';
import assert from 'node:assert/strict';
import { PENDING_STATE_RECIPES, PENDING_STATE_RECIPE_CONTRACT, validatePendingStateRecipes } from './day137-pending-state-recipes-r21.mjs';

const clone = () => structuredClone(PENDING_STATE_RECIPES);
test('15 prepared recipes validate exact identities, native fields and pinned sources', () => {
  const recipes = clone();
  if (process.env.DAY137_RECIPE_COUNTERFACTUAL === 'staging-verified') {
    recipes.find(item => item.id === 'PRIVATE_MEDIA:staging').precondition.nativeFields.find(item => item.entity === 'media_assets').fields.status = 'verified';
  }
  const proof = validatePendingStateRecipes({ recipes });
  assert.equal(proof.verdict, 'PASS_PREPARED_RECIPES_NOT_RUNTIME_ACCEPTANCE');
  assert.equal(proof.recipeCount, 15);
  assert.equal(proof.productAcceptance, false);
  assert.equal(proof.executionStatus, 'NOT_RUN');
});
test('missing/duplicate identity and wrong exact field type fail closed', () => {
  assert.throws(() => validatePendingStateRecipes({ recipes: clone().slice(1) }), /count/);
  const duplicate = clone(); duplicate[0] = duplicate[1];
  assert.throws(() => validatePendingStateRecipes({ recipes: duplicate }), /identities/);
  const wrongType = clone(); wrongType[0].actions = {};
  assert.throws(() => validatePendingStateRecipes({ recipes: wrongType }), /actions:type/);
});
test('historical and prepared work cannot be relabelled fresh runtime PASS', () => {
  const pass = clone(); pass[0].executionStatus = 'PASS';
  assert.throws(() => validatePendingStateRecipes({ recipes: pass }), /must not claim execution/);
  const old = clone(); old[0].historicalRefs[0].usableAsFreshProof = true;
  assert.throws(() => validatePendingStateRecipes({ recipes: old }), /cannot be fresh/);
  const fresh = clone(); fresh[0].freshExecutionRequired = false;
  assert.throws(() => validatePendingStateRecipes({ recipes: fresh }), /fresh execution required/);
});
test('native staging, expiry committed rejection and private producer boundaries are protected', () => {
  const staging = clone(); staging.find(item => item.id === 'PRIVATE_MEDIA:staging').precondition.nativeFields.find(item => item.entity === 'media_assets').fields.status = 'verified';
  assert.throws(() => validatePendingStateRecipes({ recipes: staging }), /native staging/);
  const expired = clone(); expired.find(item => item.id === 'PRIVATE_MEDIA:expired').expected.nativeEffects.find(item => item.entity === 'media_assets').fields.status = 'requested';
  assert.throws(() => validatePendingStateRecipes({ recipes: expired }), /commits rejection/);
  const publicMedia = clone(); publicMedia.find(item => item.id === 'PRIVATE_MEDIA:verified').expected.nativeEffects.find(item => item.entity === 'media_assets').fields.publicUrl = 'https://example.invalid/public';
  assert.throws(() => validatePendingStateRecipes({ recipes: publicMedia }), /public producer/);
});
test('byte/hash drift and wrong production reference scope fail closed', () => {
  const drift = clone(); drift[0].productionSources[0].sha256 = '0'.repeat(64);
  assert.throws(() => validatePendingStateRecipes({ recipes: drift }), /drift/);
  const bytes = clone(); bytes[0].productionSources[0].bytes += 1;
  assert.throws(() => validatePendingStateRecipes({ recipes: bytes }), /bytes changed/);
  const scope = clone(); scope[0].productionSources[0].path = '../outside';
  assert.throws(() => validatePendingStateRecipes({ recipes: scope }), /scoped reference/);
});
test('all response expectations bind to concrete actions and definitions stay NOT_RUN', () => {
  const unbound = clone(); unbound[0].expected.http[0].actionId = 'absent';
  assert.throws(() => validatePendingStateRecipes({ recipes: unbound }), /unbound HTTP/);
  assert.deepEqual(PENDING_STATE_RECIPES.map(item => item.id).sort(), [...PENDING_STATE_RECIPE_CONTRACT.requiredIds].sort());
  assert(PENDING_STATE_RECIPES.every(item => item.freshExecutionRequired === true && item.executionStatus === 'NOT_RUN'));
});
