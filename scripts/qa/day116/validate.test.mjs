import test from 'node:test';
import assert from 'node:assert/strict';
import {REQUIRED} from './evidence.mjs';
import {validateReferenceExecution,validateClosure} from './validate.mjs';
const hash='a'.repeat(64),artifact={path:'fixture',bytes:1,sha256:hash};
const make=()=>({day:116,source_fingerprint:hash,rows:REQUIRED.map(id=>({id,execution:'PASS',source_fingerprint:hash,owner:'owner',trigger:'trigger',expected:'outcome',test_name:'test',test_source:'test.dart',evidence:Array(5).fill(artifact),proof_kind:'WIDGET_WITH_DECLARED_DOUBLES'}))});
const app=()=>[{state_id:'ST-01',family_id:'P1-07',phase:'phase1',status:'TESTED',reason:'Actual recovery assertion',evidence:[artifact]}];
const q=()=>({full_exit:0,analyze_exit:0,production_delta:0,unresolved_cta_proofs:0,unresolved_harness_branches:0,cleanup:'PASS'});
const verify=r=>{assert.equal(r.sha256,hash);assert.equal(r.bytes,1);};
test('positive reference and closure fixtures are accepted',()=>{
  assert.equal(validateReferenceExecution(make(),verify).executed,36);
  assert.equal(validateClosure(make(),app(),q(),verify).decision,'PASS');
});
for(const [name,mutate] of [
  ['missing reference',m=>m.rows.pop()],
  ['duplicate reference',m=>m.rows[1].id=m.rows[0].id],
  ['unexecuted reference',m=>m.rows[0].execution='NOT_RUN'],
  ['stale source',m=>m.rows[0].source_fingerprint='b'.repeat(64)],
  ['bad hash',m=>m.rows[0].evidence[0]={...artifact,sha256:'b'.repeat(64)}],
  ['missing evidence',m=>m.rows[0].evidence=[]],
]) test(`reject ${name}`,()=>{const m=make();mutate(m);assert.throws(()=>validateReferenceExecution(m,verify));});
for(const status of ['REVIEW_REQUIRED','RECONCILIATION_REQUIRED','NOT_RUN'])
  test(`reject unresolved application ${status}`,()=>{const a=app();a[0].status=status;assert.throws(()=>validateClosure(make(),a,q(),verify));});
test('reject duplicate applications',()=>{const a=app();a.push({...a[0]});assert.throws(()=>validateClosure(make(),a,q(),verify));});
for(const key of ['full_exit','analyze_exit','production_delta','unresolved_cta_proofs','unresolved_harness_branches'])
  test(`reject ${key}`,()=>{const quality=q();quality[key]=1;assert.throws(()=>validateClosure(make(),app(),quality,verify));});
test('reject incomplete cleanup',()=>{const quality=q();quality.cleanup='INCONCLUSIVE';assert.throws(()=>validateClosure(make(),app(),quality,verify));});
