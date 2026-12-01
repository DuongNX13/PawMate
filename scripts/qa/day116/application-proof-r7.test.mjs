import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT} from '../day113/reconcile.mjs';
import {REL} from './evidence.mjs';
import {FILE,checkHome} from './application-proof-r7.mjs';
const source=fs.readFileSync(path.join(ROOT,FILE),'utf8');
const raw=fs.readFileSync(path.join(ROOT,REL,'rescue-home-r7-retry-only.stdout.log'),'utf8');
test('R7 positive proof links six distinct owner/state/scales',()=>assert.equal(checkHome(source,raw,0).added_executions,6));
for(const anchor of ['expect(source.calls, 2)','source.failure = null','expect(pet, findsOneWidget)',
  'expect(tester.getRect(find.byType(PawMateBottomNav)), navBefore)',
  "statusCode: state == 'ST-01' ? null : 503"]){
  test(`R7 rejects missing ${anchor}`,()=>assert.throws(()=>checkHome(source.replaceAll(anchor,'MISSING_ORACLE'),raw,0)));
}
test('R7 rejects nonzero command even with completed JSON',()=>assert.throws(()=>checkHome(source,raw,1)));
test('R7 rejects a missing state-scale identity',()=>assert.throws(()=>checkHome(source,raw.replaceAll('D116 ST-02 P2-01 actual retry text2.0','WRONG_CASE'),0)));
test('R7 rejects wrong loaded suite',()=>assert.throws(()=>checkHome(source,raw.replaceAll('D:/mp/PawMate/mobile/','D:/wrong/'),0)));
test('R7 rejects individual failure with overall success',()=>{
  const events=raw.trim().split(/\r?\n/).map(l=>JSON.parse(l));
  const done=events.find(e=>e.type==='testDone'&&!e.hidden);assert(done);done.result='error';
  assert.throws(()=>checkHome(source,events.map(e=>JSON.stringify(e)).join('\n'),0));
});
