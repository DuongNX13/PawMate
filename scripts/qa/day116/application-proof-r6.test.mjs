import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT} from '../day113/reconcile.mjs';
import {REL} from './evidence.mjs';
import {SPECS,checkRecovery} from './application-proof-r6.mjs';
const sources=Object.fromEntries(SPECS.map(s=>[s.file,fs.readFileSync(path.join(ROOT,s.file),'utf8')]));
const raw=fs.readFileSync(path.join(ROOT,REL,'auth-retry-r6-target-fixed.stdout.log'),'utf8');
test('R6 positive fixture proves two actual retries and individual execution',()=>assert.equal(checkRecovery(sources,raw,0).executed,21));
for(const [name,needle] of [['request count','expect(fakeApi.registerCalls, 2)'],['destination',"expect(find.text('OTP target: nam@example.com'), findsOneWidget)"],['cooldown',"expect(find.text('Gửi lại mã (60s)'), findsOneWidget)"]]) {
  test(`R6 rejects missing ${name}`,()=>{
    const changed={...sources}; const spec=SPECS.find(s=>s.anchors.includes(needle));
    const pos=changed[spec.file].indexOf(`testWidgets('${spec.name}'`);assert(pos>=0);
    changed[spec.file]=changed[spec.file].slice(0,pos)+changed[spec.file].slice(pos).replace(needle,'MISSING_ORACLE');
    assert.throws(()=>checkRecovery(changed,raw,0));
  });
}
test('R6 rejects nonzero exit even with green JSON',()=>assert.throws(()=>checkRecovery(sources,raw,1)));
test('R6 rejects an individually failed case with overall done success',()=>{
  const events=raw.trim().split(/\r?\n/).map(l=>JSON.parse(l));
  const done=events.find(e=>e.type==='testDone'&&!e.hidden);assert(done);done.result='error';
  assert.throws(()=>checkRecovery(sources,events.map(e=>JSON.stringify(e)).join('\n'),0));
});
test('R6 rejects wrong suite identity',()=>assert.throws(()=>checkRecovery(sources,raw.replaceAll('D:/mp/PawMate/mobile/test/features/auth/','D:/wrong/'),0)));
test('R6 rejects missing terminal outcome',()=>assert.throws(()=>checkRecovery(sources,raw.split(/\r?\n/).filter(l=>!l.includes('"type":"done"')).join('\n'),0)));
