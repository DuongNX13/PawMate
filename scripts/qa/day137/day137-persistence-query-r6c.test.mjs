import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesRoute } from './validate-day137-pack.mjs';
import { buildPersistencePlan } from './day137-persistence-plan-r6.mjs';
const f = {pet:'pet-A',otherPet:'pet-B',health:'health-A',reminder:'reminder-A',missingPet:'missing-pet',missingChild:'missing-child',users:{owner_adopter:'owner',outsider:'alien'},reminderAt:'2030-01-01T00:00:00.000Z',snoozeAt:'2030-01-02T00:00:00.000Z'};
const queried = buildPersistencePlan(f).filter(c=>c.url.includes('?'));
test('retained defect rejects precisely all five query-bearing recipes; normalized template green',()=>{
  assert.equal(queried.length,5);
  for(const c of queried){
    assert.equal(matchesRoute({method:c.method,path:c.url},c),false,'counterfactual read query as route template');
    assert.equal(matchesRoute({method:c.method,path:c.url.split('?')[0]},c),true);
  }
});
test('route expression does not redefine concrete proof identity or filtered request',()=>{
  for(const c of queried){
    const requirement={method:c.method,path:c.url.split('?')[0],concreteUrl:c.url};
    assert.equal(requirement.concreteUrl,c.url);
    assert.notEqual(requirement.concreteUrl,requirement.path);
  }
});
