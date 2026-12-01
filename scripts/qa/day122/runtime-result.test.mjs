import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateRuntimeResult} from './runtime-result.mjs';
const out='output-evidence/ui-v033-v034-runtime/day-122/run-20261020-r1';
const row=id=>({id,verdict:'RUNTIME_ASSERTIONS_PASS_VISUAL_REVIEW_REQUIRED'});
test('valid exact runtime selection remains visual/TalkBack pending',()=>{
  assert.equal(validateRuntimeResult({rows:[row('A')]},['A']).decision,'RUNTIME_ASSERTIONS_PASS');
});
test('real exit0 setup failure is rejected',()=>{
  const d=JSON.parse(fs.readFileSync(`${out}/runtime-390-fixture-captures/response.json`));
  const log=fs.readFileSync(`${out}/runtime-390-fixture.stdout.log`,'utf8');
  assert.throws(()=>validateRuntimeResult(d,['ANDROID-P1-05-390x844'],log));
});
test('exit0 cannot mask an explicit device test failure',()=>{
  assert.throws(()=>validateRuntimeResult({rows:[row('A')]},['A'],'Some tests failed.\nAll tests passed.'));
});
test('duplicate, missing and unexecuted selection rejected',()=>{
  for(const rows of [[row('A'),row('A')],[],[{id:'A',verdict:'NOT_RUN'}]]) {
    assert.throws(()=>validateRuntimeResult({rows},['A']));
  }
});
test('controlled exit-code-only counterfactual falsely accepts captured setup failure',()=>{
  const receipt=JSON.parse(fs.readFileSync(`${out}/runtime-390-fixture.result.json`,'utf8').replace(/^\uFEFF/,''));
  assert.equal(receipt.exit_code,0);
  const oldValidator=r=>r.exit_code===0;
  assert.equal(oldValidator(receipt),true);
  assert.throws(()=>validateRuntimeResult({rows:[]},['A']));
});
