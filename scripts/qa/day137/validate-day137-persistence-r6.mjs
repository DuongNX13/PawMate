import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { validateAnchoredFields } from './validate-day137-completion-r5.mjs';
import { exclusiveEffect, validateCollection } from './day137-persistence-effects-r6.mjs';

export function validatePersistenceSlice({ results, contract, plan, db4, summary, cleanup, fixtureCleanup, loadReference, requireExclusive = false }) {
  const errors = [];
  const check = (condition, name) => { if (!condition) errors.push(name); };
  check(results.runId === plan.runId, 'RUN_ID');
  check(results.sourceFingerprint === plan.sourceFingerprint && contract.sourceFingerprint === results.sourceFingerprint, 'SOURCE_FINGERPRINT');
  check(results.cases.length === plan.cases.length && new Set(results.cases.map(c=>c.id)).size === plan.cases.length, 'CASE_DENOMINATOR');
  check(results.cloudCalls === 0 && fixtureCleanup.cloudCalls === 0, 'NO_CLOUD_CALLS');
  check(summary.testExit === 0 && summary.apiExit === 0 && summary.verdict === 'PASS', 'NATIVE_EXITS');
  check(db4.success === true && db4.numPassedTests === 10 && db4.numPassedTestSuites === 4 && db4.numPendingTests === 0 && db4.numFailedTests === 0, 'DB4_NO_SKIP');
  check(Object.values(cleanup).every(v=>v===true) && Object.keys(cleanup).length===6, 'OWNED_CLEANUP');
  check(fixtureCleanup.fixtureOnlyDisposable===true && fixtureCleanup.remainingRows===0 && fixtureCleanup.redisRemaining===0, 'FIXTURE_READBACK');
  for (const p of plan.cases) {
    const c = results.cases.find(c=>c.id===p.id);
    check(c && c.url===p.url && c.method===p.method && c.role===p.role && c.state===p.state && c.verdict==='PASS' && c.actual.status===p.expectedStatus, `CONCRETE_CASE:${p.id}`);
    if (!c) continue;
    check(Date.parse(c.endedAt)>=Date.parse(c.startedAt) && !!c.basis, `CASE_TIME_BASIS:${p.id}`);
    const req = contract.requirements.find(r=>r.id===p.id);
    check(req?.concreteUrl===p.url, `FROZEN_CONCRETE_URL:${p.id}`);
    const responseFields = c.fieldChecks.filter(f=>f.projectionRef);
    try {
      const responseRef = responseFields.find(f=>f.id.startsWith('response:'))?.projectionRef;
      const response = responseRef ? loadReference(responseRef).response : undefined;
      if (p.expectedStatus>=400) {
        check(!!responseRef, `DENIED_PROJECTION:${p.id}`);
        if (responseRef) check(!Object.hasOwn(loadReference(responseRef).response,'data'), `DENIED_NO_DATA:${p.id}`);
      }
      const sqlRef = responseFields.find(f=>f.id.startsWith('sql_after:'))?.projectionRef;
      check(!!sqlRef, `SQL_PROJECTION:${p.id}`);
      if (sqlRef) {
        const projection = loadReference(sqlRef);
        const raw = loadReference(projection.rawSqlRef);
        check(raw.caseId===c.id && raw.runId===results.runId && raw.sourceFingerprint===results.sourceFingerprint, `RAW_SQL_IDENTITY:${p.id}`);
        check(isDeepStrictEqual(raw.sql_after,projection.sql_after), `RAW_SQL_ASSOCIATION:${p.id}`);
        check(raw.command?.at(-1)===raw.query && /SELECT coalesce/.test(raw.query), `SELECT_COMMAND:${p.id}`);
        const changed = Object.keys(raw.before).filter(t=>!isDeepStrictEqual(raw.before[t],raw.after[t]));
        const table = {pet:'pets',health:'health_records',reminder:'reminders'}[p.table];
        check(raw.sql_after.changedOnlyTargetTable === (changed.length===1 && changed[0]===table), `TARGET_TABLE_RECOMPUTE:${p.id}`);
        check(raw.sql_after.unchanged===(changed.length===0), `SQL_UNCHANGED_RECOMPUTE:${p.id}`);
        check(raw.sql_after.outboxDelta===raw.after.outbox_events.count-raw.before.outbox_events.count, `OUTBOX_RECOMPUTE:${p.id}`);
        if (raw.rawRow) for(const [key,value] of Object.entries(raw.rawRow)) {
          // Only the two ISO timestamps are intentionally normalized by producer.
          if (!['next_trigger_at','snoozed_until'].includes(key)) check(isDeepStrictEqual(value,raw.sql_after.row[key]), `RAW_ROW_FIELD:${p.id}:${key}`);
        }
        if (p.expectedStatus < 300) {
          const create = p.operation.endsWith('CREATE');
          check(raw.after[table].count-raw.before[table].count === (create ? 1 : 0), `EXACT_ROW_COUNT:${p.id}`);
          if (p.operation.endsWith('LIST')) {
            const expected = p.state==='done' && !p.url.includes('includeDone') ? [] : [{
              id:raw.rawRow.id,petId:raw.rawRow.pet_id,createdByUserId:raw.rawRow.created_by_user_id,title:raw.rawRow.title,
              ...(p.table==='reminder' ? {status:raw.rawRow.status} : {})
            }];
            check(validateCollection(response,expected), `EXACT_LIST:${p.id}`);
          }
          if (requireExclusive) {
            check(Array.isArray(raw.rowsBefore) && Array.isArray(raw.rowsAfter), `EXCLUSIVE_ROWS_PRESENT:${p.id}`);
            if(Array.isArray(raw.rowsBefore) && Array.isArray(raw.rowsAfter)) {
              check(raw.targetTable===table && raw.rowsCommand?.at(-1)===raw.rowsQuery && raw.rowsQuery===`SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY id),'[]'::jsonb) FROM ${table} t;`, `ROWS_COMMAND:${p.id}`);
              const effect = exclusiveEffect({before:raw.rowsBefore,after:raw.rowsAfter,targetId:raw.targetId,create,readOnly:p.method==='GET'});
              check(effect.valid && Object.entries(effect).every(([k,v])=>isDeepStrictEqual(v,raw.sql_after[k])), `EXCLUSIVE_ROWS_RECOMPUTE:${p.id}`);
              check(isDeepStrictEqual(raw.rowsAfter.find(r=>r.id===raw.targetId) ?? null,raw.rawRow), `EXACT_TARGET_IN_COLLECTION:${p.id}`);
            }
          }
        }
      }
    } catch(e) { errors.push(`BAD_REFERENCE:${p.id}:${e.message}`); }
  }
  const anchored = validateAnchoredFields({results,contract,loadReference});
  check(anchored.verdict==='PASS_ANCHORED_FIELD_PROOF', 'ANCHORED_FIELDS');
  return { verdict: errors.length ? 'PARTIAL' : 'PASS_PERSISTENCE_SLICE', errors, anchored, selected: plan.cases.length, passed: results.cases.filter(c=>c.verdict==='PASS').length, fields: results.cases.reduce((n,c)=>n+c.fieldChecks.length,0), fullDay137Acceptance:false };
}

const key = c => JSON.stringify([c.operation,c.role,c.state,c.parent,c.resource,c.invalid,c.url.includes('?includeDone=true')]);
export function validatePersistenceCampaign(base,effects) {
  const baseProof=validatePersistenceSlice(base);
  const effectsProof=validatePersistenceSlice({...effects,requireExclusive:true});
  const expected=base.plan.cases.filter(c=>c.expectedStatus<300).map(key).sort();
  const actual=effects.plan.cases.map(key).sort();
  const errors=[];
  if(baseProof.verdict!=='PASS_PERSISTENCE_SLICE') errors.push('BASE_PROOF');
  if(effectsProof.verdict!=='PASS_PERSISTENCE_SLICE') errors.push('EFFECTS_PROOF');
  if(!isDeepStrictEqual(expected,actual)) errors.push('POSITIVE_RECIPE_COVERAGE');
  if(base.results.sourceFingerprint!==effects.results.sourceFingerprint || base.results.runId===effects.results.runId) errors.push('DISTINCT_RUN_SOURCE_BINDING');
  return {verdict:errors.length?'PARTIAL':'PASS_PERSISTENCE_CAMPAIGN',errors,base:baseProof,effects:effectsProof,positiveRecipes:expected.length,fullDay137Acceptance:false};
}

export function loadFrozenPersistenceSlice(root, relative) {
  const dir = path.resolve(root, relative);
  assert(dir.startsWith(path.join(root,'output-evidence/security/day137')+path.sep));
  const read = name => JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
  const loadReference = ref => {
    const absolute = path.resolve(root, ref.path);
    assert(absolute.startsWith(dir+path.sep), 'OUTSIDE_RUN_REFERENCE');
    const b = fs.readFileSync(absolute);
    assert.equal(b.length,ref.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),ref.sha256);
    return JSON.parse(b.toString('utf8'));
  };
  const references = read('preflight-references.json');
  const contract = loadReference(references.frozenContract);
  const plan = loadReference(references.plan);
  return { results: read('cross-role-results.json'), contract, plan, db4: read('db4-jest.json'), summary: read('db4-summary.json'), cleanup: read('cleanup.json'), fixtureCleanup: read('fixture-cleanup.json'), loadReference };
}
