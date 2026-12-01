import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFrozenPersistenceSlice, validatePersistenceSlice } from './validate-day137-persistence-r6.mjs';
const root=process.cwd();
const frozen=()=>loadFrozenPersistenceSlice(root,'output-evidence/security/day137/d137-local-persist-20261002-r6c');
test('positive real frozen r6c base validates concrete path and collections',()=>{
  const proof=validatePersistenceSlice(frozen());assert.equal(proof.verdict,'PASS_PERSISTENCE_SLICE',JSON.stringify(proof.errors));
});
test('missing case/native nonzero/cleanup failure rejected independently',()=>{
  for(const change of [s=>s.results.cases.pop(),s=>s.summary.apiExit=1,s=>s.cleanup.dataRemoved=false]) {
    const s=frozen();change(s);assert.equal(validatePersistenceSlice(s).verdict,'PARTIAL');
  }
});
test('wrong concrete query, source and false exclusive completeness rejected',()=>{
  const s=frozen();s.contract.requirements.find(r=>r.concreteUrl.includes('includeDone')).concreteUrl+='&x=1';
  assert.equal(validatePersistenceSlice(s).verdict,'PARTIAL');
  const source=frozen();source.plan.sourceFingerprint='wrong';assert.equal(validatePersistenceSlice(source).verdict,'PARTIAL');
  assert.equal(validatePersistenceSlice({...frozen(),requireExclusive:true}).verdict,'PARTIAL');
});
test('F1 wrong list owner/empty collection nonempty reject even if reported total passes',()=>{
  for(const empty of [false,true]) {
    const s=frozen(); const load=s.loadReference;
    s.loadReference=ref=>{
      const doc=load(ref);
      if(doc.producerKind==='response' && doc.caseId.includes(empty?'REMINDER-LIST-done-owner_adopter':'HEALTH-LIST-active-owner_adopter') && !doc.url.includes('includeDone')) {
        if(empty) doc.response.data.items=[{id:'unexpected'}]; else doc.response.data.items[0].petId='wrong-parent';
      }
      return doc;
    };
    assert.equal(validatePersistenceSlice(s).verdict,'PARTIAL');
  }
});
