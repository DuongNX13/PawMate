import test from 'node:test';import assert from 'node:assert/strict';
import {loadFrozenPersistenceSlice,validatePersistenceSlice,validatePersistenceCampaign} from './validate-day137-persistence-r7.mjs';
import {validatePersistenceSlice as old} from './validate-day137-persistence-r6.mjs';
const slice=exclusive=>loadFrozenPersistenceSlice(process.cwd(),`output-evidence/security/day137/d137-local-persist-20261002-${exclusive?'r6e':'r6c'}`);
const wrong='00000000-0000-4000-8000-000000000777';
function mutated(exclusive,mutation) {
  const s=slice(exclusive),load=s.loadReference;
  const c=s.results.cases.find(x=>x.id.includes('PET-GET')&&x.role==='owner_adopter'&&x.state==='active');
  const rawRef=load(c.fieldChecks.find(x=>x.id.startsWith('sql_after:')).projectionRef).rawSqlRef;
  s.loadReference=ref=>{const doc=load(ref);if(ref.path===rawRef.path)mutation(doc);return doc;};
  return {...s,requireExclusive:exclusive};
}
test('both frozen positives and combined campaign remain valid',()=>{for(const ex of [false,true])assert.equal(validatePersistenceSlice({...slice(ex),requireExclusive:ex}).verdict,'PASS_PERSISTENCE_SLICE');assert.equal(validatePersistenceCampaign(slice(false),slice(true)).verdict,'PASS_PERSISTENCE_CAMPAIGN');});
test('counterfactual SQL UUID mutation accepted by old validator is now rejected',()=>{for(const ex of [false,true]){const s=mutated(ex,d=>{d.query=d.query.replace(/id='[^']+'/u,`id='${wrong}'`);d.command[d.command.length-1]=d.query;});assert.equal(old(s).verdict,'PASS_PERSISTENCE_SLICE');assert.equal(validatePersistenceSlice(s).verdict,'PARTIAL');}});
test('wrong SQL table with coherent command rejected',()=>{const s=mutated(false,d=>{d.query=d.query.replace('FROM pets','FROM reminders');d.command[d.command.length-1]=d.query;});assert.equal(validatePersistenceSlice(s).verdict,'PARTIAL');});
test('exclusive target UUID and stale fixture headers rejected',()=>{assert.equal(validatePersistenceSlice(mutated(true,d=>d.targetId=wrong)).verdict,'PARTIAL');const s=slice(false),load=s.loadReference;s.loadReference=ref=>{const d=load(ref);if(ref.path===s.plan.fixtureRef.path)d.runId='wrong';return d;};assert.equal(validatePersistenceSlice(s).verdict,'PARTIAL');});
