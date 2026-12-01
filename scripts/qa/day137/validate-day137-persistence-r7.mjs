// Supplemental semantic validation. Frozen R6 code and evidence remain immutable.
import {isDeepStrictEqual} from 'node:util';
import {validatePersistenceSlice as validateR6,loadFrozenPersistenceSlice} from './validate-day137-persistence-r6.mjs';
export {loadFrozenPersistenceSlice};
export function validatePersistenceSlice(s) {
  const proof=validateR6(s);const errors=[...proof.errors];
  const check=(value,name)=>{if(!value)errors.push(name);};
  try {
    const fixture=s.loadReference(s.plan.fixtureRef);
    check(fixture.runId===s.results.runId&&fixture.sourceFingerprint===s.results.sourceFingerprint,'SQL_FIXTURE_IDENTITY');
    for(const p of s.plan.cases) {
      const c=s.results.cases.find(x=>x.id===p.id);if(!c)continue;
      const sqlRef=c.fieldChecks.find(x=>x.id.startsWith('sql_after:'))?.projectionRef;
      if(!sqlRef)continue;
      const projection=s.loadReference(sqlRef),raw=s.loadReference(projection.rawSqlRef);
      const responseRef=c.fieldChecks.find(x=>x.id.startsWith('response:'))?.projectionRef;
      const response=responseRef?s.loadReference(responseRef).response:undefined;
      const table={pet:'pets',health:'health_records',reminder:'reminders'}[p.table];
      // Producer probes the seeded row even for missing-resource rejects; successful
      // creates select the API-minted UUID. This explicit recipe is frozen before dispatch.
      const id=p.operation.endsWith('CREATE')&&p.expectedStatus<300?response?.data?.id:fixture.values[p.table];
      check(typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id),`SQL_EXPECTED_UUID:${p.id}`);
      const query=`SELECT coalesce((SELECT to_jsonb(t) FROM ${table} t WHERE id='${id}'::uuid),'null'::jsonb);`;
      check(raw.query===query&&raw.command?.at(-1)===query,`SQL_EXACT_TARGET_QUERY:${p.id}`);
      check(raw.rawRow===null||raw.rawRow.id===id,`SQL_RAW_TARGET_UUID:${p.id}`);
      if(s.requireExclusive)check(raw.targetTable===table&&raw.targetId===id,`SQL_EXCLUSIVE_TARGET:${p.id}`);
    }
  }catch(e){errors.push(`SQL_BINDING_REFERENCE:${e.message}`);}
  return {...proof,errors,verdict:errors.length?'PARTIAL':'PASS_PERSISTENCE_SLICE',semanticValidatorVersion:7};
}
const key=c=>JSON.stringify([c.operation,c.role,c.state,c.parent,c.resource,c.invalid,c.url.includes('?includeDone=true')]);
export function validatePersistenceCampaign(base,effects) {
  const b=validatePersistenceSlice(base),e=validatePersistenceSlice({...effects,requireExclusive:true}),errors=[];
  if(b.verdict!=='PASS_PERSISTENCE_SLICE')errors.push('BASE_PROOF');
  if(e.verdict!=='PASS_PERSISTENCE_SLICE')errors.push('EFFECTS_PROOF');
  const expected=base.plan.cases.filter(c=>c.expectedStatus<300).map(key).sort();
  if(!isDeepStrictEqual(expected,effects.plan.cases.map(key).sort()))errors.push('POSITIVE_RECIPE_COVERAGE');
  if(base.results.sourceFingerprint!==effects.results.sourceFingerprint||base.results.runId===effects.results.runId)errors.push('DISTINCT_RUN_SOURCE_BINDING');
  return {verdict:errors.length?'PARTIAL':'PASS_PERSISTENCE_CAMPAIGN',errors,base:b,effects:e,positiveRecipes:expected.length,fullDay137Acceptance:false};
}
