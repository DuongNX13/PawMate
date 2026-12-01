import assert from 'node:assert/strict';
import {test} from 'node:test';
import {REQUIRED, validateAcceptance, validateProvenance} from './validate.mjs';
const valid = () => ({day:115, source_fingerprint:'a'.repeat(64), rows:REQUIRED.map(id => ({
  id,status:'PASS',owner:'fixture owner',route:'/fixture',trigger:'fixture trigger',expected:'fixture recovery',
  test_name:'fixture', source_fingerprint:'a'.repeat(64), cta:[{label:'fixture',effect:'fixture'}],
  evidence:[{},{},{}], capture_strategy:'app-root-overlay-composite', review_mode:'SELF_CHECK', visual_review:'fixture only',
}))});
test('positive shape fixture accepted, not runtime evidence', () => {
  assert.equal(validateAcceptance(valid(), () => {}).passed,22);
});
for (const [name, mutate] of [
  ['missing row', m => m.rows.pop()],
  ['duplicate id', m => m.rows[0].id = m.rows[1].id],
  ['NOT_RUN', m => m.rows[0].status = 'NOT_RUN'],
  ['no screenshot evidence', m => m.rows[0].evidence = []],
  ['wrong source', m => m.rows[0].source_fingerprint = 'b'.repeat(64)],
  ['background-only capture', m => m.rows[0].capture_strategy = 'first-full-viewport-route'],
  ['no visual review', m => delete m.rows[0].visual_review],
]) test(`reject ${name}`, () => {const m=valid(); mutate(m); assert.throws(() => validateAcceptance(m, () => {}));});
test('reject artifact checksum failure', () => assert.throws(() => validateAcceptance(valid(), () => {throw Error('hash mismatch');})));
test('protected source change rejected', () => assert.throws(() => validateProvenance(
  {files:[{path:'mobile/lib/router.dart',sha256:'old'}]}, [{path:'mobile/lib/router.dart',sha256:'new'}], [])));
test('unchanged source accepted', () => assert.equal(validateProvenance({files:[{path:'same',sha256:'old'}]}, [{path:'same',sha256:'old'}], []).decision,'PASS'));
