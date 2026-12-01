import test from 'node:test';
import assert from 'node:assert/strict';
import {parseExecution,validateCoverage} from './reconcile.mjs';
import {REQUIRED} from '../day116/evidence.mjs';
const t={source:'mobile/test/synthetic_test.dart',name:'synthetic outcome',skipped:false};
const p={tests:[t]};
const previous=()=>({references:REQUIRED.map(id=>({id,current_proof:structuredClone(p)})),
  rows:Array.from({length:150},(_,i)=>({state_id:`synthetic-${i}`,family_id:'owner',phase:'fixture',status:'TESTED',current_proof:structuredClone(p)})),
  additional:{C03:structuredClone(p),C04:structuredClone(p),C05:structuredClone(p)}});
test('synthetic coverage positive is a parser control, not product proof',()=>assert.equal(validateCoverage(previous(),[t]).references,36));
for(const [name,mutate] of Object.entries({
  'missing reference':d=>d.references.pop(),
  'duplicate reference':d=>d.references[1]=structuredClone(d.references[0]),
  'missing owner row':d=>d.rows.pop(),
  'duplicate owner':d=>d.rows[1]=structuredClone(d.rows[0]),
  'unresolved owner':d=>d.rows[0].status='REVIEW_REQUIRED',
  'missing actual outcome test':d=>d.rows[0].current_proof.tests[0].name='not executed',
  'missing C04':d=>delete d.additional.C04,
}))test(`coverage rejects ${name}`,()=>{const d=previous();mutate(d);assert.throws(()=>validateCoverage(d,[t]));});
test('coverage rejects skipped actual execution',()=>assert.throws(()=>validateCoverage(previous(),[{...t,skipped:true}])));
const events=()=>[
  {type:'suite',suite:{id:1,path:'D:/mp/PawMate/mobile/test/synthetic_test.dart'}},
  {type:'testStart',test:{id:2,name:t.name,suiteID:1}},
  {type:'testDone',testID:2,result:'success',skipped:false},
  {type:'done',success:true},
];
const raw=e=>e.map(x=>JSON.stringify(x)).join('\n');
test('synthetic positive parses complete execution identity',()=>assert.deepEqual(parseExecution({exit_code:0},raw(events())),[t]));
for(const [name,mutate] of Object.entries({
  'missing completion':e=>e.pop(),
  'failed test':e=>e[2].result='failure',
  'missing testDone':e=>e.splice(2,1),
  'duplicate testDone':e=>e.splice(2,0,structuredClone(e[2])),
  'runtime error':e=>e.splice(3,0,{type:'error'}),
}))test(`execution rejects ${name}`,()=>{const e=events();mutate(e);assert.throws(()=>parseExecution({exit_code:0},raw(e)));});
test('execution rejects nonzero wrapper',()=>assert.throws(()=>parseExecution({exit_code:1},raw(events()))));
