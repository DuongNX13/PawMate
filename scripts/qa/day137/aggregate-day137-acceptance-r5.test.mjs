import test from 'node:test';import assert from 'node:assert/strict';import path from 'node:path';import {aggregateBaseline,bindFlagOff,revalidateAcceptance} from './aggregate-day137-acceptance-r5.mjs';import {sha256} from './validate-day137-pack.mjs';
const requirement={id:'case-owner-baseline',method:'GET',path:'/pets/:petId',role:'owner',state:'baseline',expectedStatus:200},c={id:'case',runId:'run',sourceFingerprint:'source',method:'GET',url:'/pets/pet',role:'owner',expected:200,actual:{status:200},verdict:'PASS'};
test('positive status observation distinct from field/state acceptance',()=>assert.equal(aggregateBaseline([requirement],[{runId:'run',cases:[c]}])[0].observations.length,1));
for(const [id,mutate] of [['failed case',v=>v.verdict='FAIL'],['wrong status',v=>v.actual.status=404],['revoked state',v=>v.state='revoked_bearer'],['flag case',v=>v.id='D137-FLAG-case'],['wrong role',v=>v.role='other']])test('exclude '+id,()=>{const v=structuredClone(c);mutate(v);assert.equal(aggregateBaseline([requirement],[{runId:'run',cases:[v]}])[0].observations.length,0);});
const flag={...requirement,id:'flag',state:'runtime_flag_off',expectedStatus:503},sql={runId:'run',id:'D137-FLAG-case',before:{table:{count:0}},after:{table:{count:0}}},fc={...c,id:'D137-FLAG-case',expected:503,actual:{status:503,error:'RESCUE_012'},precondition:{beforeSqlHash:sha256(JSON.stringify(sql.before))},sqlOracle:'oracle'};
test('positive retrospective flag binds actual error and fresh independent SQL',()=>assert.equal(bindFlagOff({sourceFingerprint:'source',requirements:[flag]},[{runId:'run',cases:[fc]}],()=>sql)[0].verdict,'BOUND_RAW_FLAG_PROOF'));
for(const [id,mutate] of [['stale SQL',o=>o.runId='stale'],['mutated SQL',o=>o.after.table.count=1]])test('reject flag '+id,()=>{const o=structuredClone(sql);mutate(o);assert.throws(()=>bindFlagOff({sourceFingerprint:'source',requirements:[flag]},[{runId:'run',cases:[fc]}],()=>o));});
test('actual frozen inventory verifies hashes, distinct subset bindings and keeps full Day PARTIAL',()=>{
  const actual=revalidateAcceptance(path.resolve(import.meta.dirname,'../../..'));
  assert.equal(actual.summary.assertionExecutions,688);assert.equal(actual.summary.fieldAssertions,179);
  assert.equal(actual.summary.baselineCoverage.statusCompatible,325);assert.equal(actual.summary.baselineCoverage.fullyExplicitFieldBound,0);
  assert.equal(actual.summary.revokedCoverage.explicitBound,184);assert.equal(actual.coverage.flagOff.bound,40);
  assert.equal(actual.summary.decision,'PARTIAL');assert.equal(actual.summary.exitGatePassed,false);
  assert.equal(actual.summary.runtimeCalls,0);assert.equal(actual.summary.cloudCalls,0);
});
