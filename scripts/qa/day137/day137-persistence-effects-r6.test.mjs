import test from 'node:test';
import assert from 'node:assert/strict';
import { exclusiveEffect, validateCollection } from './day137-persistence-effects-r6.mjs';
test('F2 counterfactual overwrite accepted by table-only gate but rejected by exclusive create',()=>{
  const before=[{id:'old',title:'seed'}],after=[{id:'old',title:'created'}];
  assert.notDeepEqual(before,after); // defect-restoring table-only oracle is green
  assert.equal(exclusiveEffect({before,after,targetId:'old',create:true}).valid,false);
  assert.equal(exclusiveEffect({before,after:[...before,{id:'new',title:'created'}],targetId:'new',create:true}).valid,true);
});
test('F2 count invariant rejects collateral update and disappearing non-target',()=>{
  const before=[{id:'a',v:1},{id:'b',v:1}];
  assert.equal(exclusiveEffect({before,after:[{id:'a',v:2},{id:'b',v:1}],targetId:'a'}).valid,true);
  assert.equal(exclusiveEffect({before,after:[{id:'a',v:2},{id:'b',v:2}],targetId:'a'}).valid,false);
  assert.equal(exclusiveEffect({before,after:[{id:'a',v:2}],targetId:'a'}).valid,false);
});
test('F1 exact collection includes empty list and owner identity, not only total',()=>{
  const expected=[{id:'a',petId:'pet-a',createdByUserId:'owner',title:'seed'}];
  const good={data:{total:1,items:expected}};
  assert.equal(validateCollection(good,expected),true);
  assert.equal(validateCollection({data:{total:1,items:[{...expected[0],petId:'pet-b'}]}},expected),false);
  assert.equal(validateCollection({data:{total:0,items:[]}},[]),true);
  assert.equal(validateCollection({data:{total:0,items:expected}},[]),false);
});
