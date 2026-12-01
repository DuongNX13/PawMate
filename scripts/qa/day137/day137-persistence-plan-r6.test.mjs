import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPersistencePlan, expectedRowFields } from './day137-persistence-plan-r6.mjs';
const f = { pet: 'pet-A', otherPet: 'pet-B', health: 'health-A', reminder: 'reminder-A', missingPet: 'pet-missing', missingChild: 'child-missing', users: { owner_adopter: 'owner', outsider: 'alien' }, reminderAt: '2030-01-01T00:00:00.000Z', snoozeAt: '2030-01-02T00:00:00.000Z' };
const plan = buildPersistencePlan(f);
test('unique applicable recipes, five roles and seven named state families', () => {
  assert.equal(new Set(plan.map(c => c.id)).size, plan.length);
  for (const role of ['anonymous', 'owner_adopter', 'outsider', 'shelter_A', 'shelter_B']) assert(plan.some(c => c.role === role));
  for (const state of ['parent_missing','parent_deleted','child_wrong_parent','invalid_owned_payload','scheduled','snoozed','done']) assert(plan.some(c => c.state === state));
});
test('parent guard precedes resource lookup; anonymous never gets resource existence', () => {
  for (const c of plan) {
    if (c.role === 'anonymous') assert.equal(c.expectedStatus, 401);
    else if (c.parent !== 'active') assert.equal(c.error, 'PET_005');
    else if (c.role !== 'owner_adopter') assert.equal(c.error, 'PET_006');
  }
});
test('foreign payload does not define expected owner or parent', () => {
  for (const c of plan.filter(c => c.expectedStatus < 300 && c.table !== 'pet')) {
    assert.equal(expectedRowFields(c,f).created_by_user_id, 'owner');
    assert.equal(expectedRowFields(c,f).pet_id, 'pet-A');
  }
});
test('missing concrete identity and state outcomes remain independent of actual response', () => {
  assert(plan.filter(c => c.resource === 'missing').every(c => c.url.includes('child-missing')));
  const done = plan.find(c => c.operation === 'REMINDER-DONE' && c.role === 'owner_adopter' && c.state === 'active');
  assert.deepEqual(expectedRowFields(done,f).next_trigger_at, null);
  const snooze = plan.find(c => c.operation === 'REMINDER-SNOOZE' && c.role === 'owner_adopter' && c.state === 'active');
  assert.equal(expectedRowFields(snooze,f).next_trigger_at, f.snoozeAt);
});
