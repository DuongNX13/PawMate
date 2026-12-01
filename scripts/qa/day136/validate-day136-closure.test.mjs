import test from 'node:test';
import assert from 'node:assert/strict';
import {tables,roles,operations,expectedAllow,validateInventory,validateEffectivePrivileges,
  validateFutureDefaults,validateCleanup,validateRedisCleanup} from './validate-day136-closure.mjs';

const valid = () => ({marker:'DAY136_CLOUD_DIRECT_ROLE_PROBE_INVENTORY',status:'PASS',
  table_count:28,role_count:6,operation_count:4,probe_count:672,runtime_policy_count:28,
  application_rows_mutated:0,results:roles.flatMap(role=>tables.flatMap(table=>operations.map(operation=>{
    const allow=expectedAllow(role,table,operation);
    return {id:`${role}:${table}:${operation}`,role,table,operation,expected:allow?'ALLOW':'DENY',
      actual_sqlstate:allow?'00000':'42501',affected_rows:0,verdict:'PASS'};
  })))});
test('positive inventory fixture validates',()=>assert.equal(validateInventory(valid()),true));
test('missing case is rejected',()=>{const x=valid();x.results.pop();assert.equal(validateInventory(x),false);});
test('duplicate case cannot replace an expected identity',()=>{const x=valid();x.results[1]=x.results[0];assert.equal(validateInventory(x),false);});
test('claiming PASS without actual permission SQLSTATE is rejected',()=>{const x=valid();x.results[0].actual_sqlstate='00000';assert.equal(validateInventory(x),false);});
test('a row mutation is rejected',()=>{const x=valid();x.results[0].affected_rows=1;assert.equal(validateInventory(x),false);});
test('effective column grants have independent positive and negative controls',()=>{
  const x={effective_table_privileges:valid().results.map(r=>({relname:r.table,role_name:r.role,operation:r.operation,
    table_privilege:r.expected==='ALLOW',any_column_privilege:r.expected==='ALLOW'}))};
  assert.equal(validateEffectivePrivileges(x),true);x.effective_table_privileges[0].any_column_privilege=true;
  assert.equal(validateEffectivePrivileges(x),false);
});
test('future function PUBLIC EXECUTE leak blocks acceptance',()=>{
  assert.equal(validateFutureDefaults({future_function_defaults:[{owner_name:'postgres',global_public_execute:false}]}),true);
  assert.equal(validateFutureDefaults({future_function_defaults:[{owner_name:'postgres',global_public_execute:true}]}),false);
  assert.equal(validateFutureDefaults({}),false);
});
test('cleanup cannot silently pass missing or failed rollback state',()=>{
  assert.equal(validateCleanup({stopped:true,removed:true}),true);
  assert.equal(validateCleanup({stopped:true,removed:false}),false);
  assert.equal(validateCleanup({}),false);
});
test('Redis cleanup requires the native DBSIZE string zero and ownership proof',()=>{
  const x={processOwned:true,processStopped:true,portReleased:true,dbsizeAfter:'0'};
  assert.equal(validateRedisCleanup(x),true);
  assert.equal(validateRedisCleanup({...x,dbsizeAfter:'1'}),false);
  assert.equal(validateRedisCleanup({...x,processOwned:false}),false);
  assert.equal(validateRedisCleanup({}),false);
});
