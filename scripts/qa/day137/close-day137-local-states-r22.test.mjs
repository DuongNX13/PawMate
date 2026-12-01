import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { validateCombined } from './close-day137-local-states-r22.mjs';
const root=path.resolve(import.meta.dirname,'../../..');
const packets=['d137-local-states-20261005-r22','d137-local-states-20261005-r22b'].map(id=>JSON.parse(fs.readFileSync(path.join(root,'output-evidence/security/day137',id,'state-results.json'),'utf8')));
test('accept exact independent 7+2 native packet references without hiding first runner failure',()=>{
  const v=validateCombined(packets,packets[0].sourceFingerprint);
  assert.equal(v.nativeCases,9); assert.equal(v.runtimeCalls,91); assert.equal(v.fullDay137Acceptance,false);
});
const mutations={
  staleRun:p=>p[0].runId='wrong', staleSource:p=>p[1].sourceFingerprint='wrong',
  wrongProducer:p=>p[1].producerHash='wrong', missingCase:p=>p[0].cases.pop(),
  duplicatedCase:p=>p[1].cases[1]=p[1].cases[0], wrongCheckpointHash:p=>p[0].cases[0].checkpointRef.sha256='wrong',
  unsafeRef:p=>p[0].cases[0].checkpointRef.path='../other.json',
  modifiedOutcome:p=>p[1].cases[0].native.activeSessionCount=1,
};
for(const [name,mutate] of Object.entries(mutations))test(`reject ${name}`,()=>{
  const p=structuredClone(packets); mutate(p); assert.throws(()=>validateCombined(p,packets[0].sourceFingerprint));
});
