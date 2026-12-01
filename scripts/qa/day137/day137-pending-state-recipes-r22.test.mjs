import test from 'node:test';
import assert from 'node:assert/strict';
import { PENDING_STATE_RECIPES, validatePendingStateRecipes } from './day137-pending-state-recipes-r22.mjs';

test('mark-read recipe matches the native API, not the historical invalid key', () => {
  const recipes = structuredClone(PENDING_STATE_RECIPES);
  if (process.env.DAY137_MARK_READ_COUNTERFACTUAL === '1') {
    recipes.find(r => r.id === 'ADOPTION_CHAT:membership_revoked').actions.find(a => a.id === 'mark-read').payload = { lastReadMessageId: '{{messageId}}' };
  }
  assert.equal(validatePendingStateRecipes({ recipes }).markReadContract, 'throughMessageId');
});
test('unknown/missing mark-read keys are rejected before device or API traffic', () => {
  for (const payload of [{ lastReadMessageId: '{{messageId}}' }, {}, { throughMessageId: '{{messageId}}', unexpected: true }]) {
    const recipes = structuredClone(PENDING_STATE_RECIPES);
    recipes.find(r => r.id === 'ADOPTION_CHAT:membership_revoked').actions.find(a => a.id === 'mark-read').payload = payload;
    assert.throws(() => validatePendingStateRecipes({ recipes }), /NATIVE_MARK_READ_PAYLOAD_MISMATCH/);
  }
});
