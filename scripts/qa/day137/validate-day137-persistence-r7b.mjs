// Second, distinct association guard: rebuild the frozen HTTP recipes from fixture.
import {isDeepStrictEqual} from 'node:util';
import {buildPersistencePlan} from './day137-persistence-plan-r6.mjs';
import {validatePersistenceSlice as validateR7,loadFrozenPersistenceSlice} from './validate-day137-persistence-r7.mjs';
export {loadFrozenPersistenceSlice};
export function validatePersistenceSlice(s){
  const proof=validateR7(s),errors=[...proof.errors];
  try{
    const fixture=s.loadReference(s.plan.fixtureRef),all=buildPersistencePlan(fixture.values);
    const expected=s.requireExclusive?all.filter(p=>p.expectedStatus<300):all;
    if(!isDeepStrictEqual(s.plan.cases,JSON.parse(JSON.stringify(expected))))errors.push('FIXTURE_REBUILT_HTTP_PLAN');
  }catch(e){errors.push(`FIXTURE_HTTP_REFERENCE:${e.message}`);}
  return {...proof,errors,verdict:errors.length?'PARTIAL':'PASS_PERSISTENCE_SLICE',semanticValidatorVersion:'7b'};
}
export function validatePersistenceCampaign(base,effects){
  const b=validatePersistenceSlice(base),e=validatePersistenceSlice({...effects,requireExclusive:true}),errors=[];
  if(b.verdict!=='PASS_PERSISTENCE_SLICE')errors.push('BASE_PROOF');if(e.verdict!=='PASS_PERSISTENCE_SLICE')errors.push('EFFECTS_PROOF');
  if(base.results.sourceFingerprint!==effects.results.sourceFingerprint||base.results.runId===effects.results.runId)errors.push('DISTINCT_RUN_SOURCE_BINDING');
  return {verdict:errors.length?'PARTIAL':'PASS_PERSISTENCE_CAMPAIGN',errors,base:b,effects:e,positiveRecipes:effects.plan.cases.length,fullDay137Acceptance:false};
}
