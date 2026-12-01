import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT} from '../day113/reconcile.mjs';
import {REL} from './evidence.mjs';
import {checkFailure} from './product-defect-r8.mjs';
const raw=fs.readFileSync(path.join(ROOT,REL,'map-location-r8-first-failure-capture.stdout.log'),'utf8');
const parse=()=>raw.split(/\r?\n/).filter(l=>l.startsWith('{')).map(l=>JSON.parse(l));
const encode=e=>e.map(x=>JSON.stringify(x)).join('\n');
test('R8 positive retains all three actual failed witnesses',()=>assert.deepEqual(checkFailure(raw,1).failed,3));
test('R8 rejects a zero exit instead of inventing a failure',()=>assert.throws(()=>checkFailure(raw,0)));
test('R8 rejects missing state-scale identity',()=>assert.throws(()=>checkFailure(raw.replaceAll('permission retry text1.3','another case'),1)));
test('R8 rejects missing control bounds',()=>assert.throws(()=>checkFailure(raw.replaceAll('control bounds','missing'),1)));
test('R8 rejects an unrelated assertion failure',()=>assert.throws(()=>checkFailure(raw.replaceAll('_HitTestableWidgetFinder:<Found 0 widgets','OtherAssertion'),1)));
test('R8 rejects a skipped witness',()=>{
  const events=parse();events.find(e=>e.type==='testDone'&&!e.hidden).skipped=true;
  assert.throws(()=>checkFailure(encode(events),1));
});
test('R8 rejects individual success under failed overall result',()=>{
  const events=parse();events.find(e=>e.type==='testDone'&&!e.hidden).result='success';
  assert.throws(()=>checkFailure(encode(events),1));
});
test('R8 rejects missing terminal completion',()=>assert.throws(()=>checkFailure(encode(parse().filter(e=>e.type!=='done')),1)));
test('R8 rejects overall success',()=>{
  const events=parse();events.find(e=>e.type==='done').success=true;
  assert.throws(()=>checkFailure(encode(events),1));
});
