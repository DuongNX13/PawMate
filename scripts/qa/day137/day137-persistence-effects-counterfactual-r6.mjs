import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { exclusiveEffect } from './day137-persistence-effects-r6.mjs';
const before=[{id:'seed',title:'seed'}],after=[{id:'seed',title:'created'}];
const actual=process.argv.includes('--restore-table-only-defect')
  ? !isDeepStrictEqual(before,after)
  : exclusiveEffect({before,after,targetId:'seed',create:true}).valid;
assert.equal(actual,false,'CREATE must reject reused target ID / count delta 0');
console.log('PASS_COUNTERFACTUAL_EFFECT_GUARD');
