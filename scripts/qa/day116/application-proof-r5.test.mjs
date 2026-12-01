import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ROOT,read} from '../day113/reconcile.mjs';
import {REL} from './evidence.mjs';
import {checkSave} from './application-proof-r5.mjs';
// Synthetic parser fixture only. The R5 source version is no longer available;
// its historical run must not be paired with an evolving live Dart body.
const source=`'D116 ST-12 P1-14 retains draft and retries Save text$scale'
await tester.enterText(field, 'Bản nháp không được mất');
expect(fakeApi.updateAttempts, 1);
fakeApi.failUpdate = false;
await tester.tap(save);
expect(fakeApi.updateAttempts, 2);
expect(fakeApi.reminders.single.title, 'Bản nháp không được mất');
expect(find.text('Chỉnh sửa lịch nhắc'), findsNothing);
expect(savedTitle, findsOneWidget);
expect(initialSave.hitTestable(), findsOneWidget);
expectNoFlutterOverflow(tester);
'Không thể cập nhật lịch nhắc lúc này.'
    );`;
const run=read(`${REL}/reminder-save-r5-final.result.json`),raw=fs.readFileSync(run.stdout,'utf8');
test('synthetic R5 parser positive fixture; not current product evidence',()=>assert.equal(checkSave(source,raw,run.exit_code).updated_card_rendered,true));
test('current Dart cannot be silently paired with the historical R5 run',()=>{
  const current=fs.readFileSync(`${ROOT}/mobile/test/features/reminders/reminder_calendar_screen_test.dart`,'utf8');
  assert.throws(()=>checkSave(current,raw,run.exit_code));
});
for(const anchor of ['fakeApi.failUpdate = false','expect(fakeApi.updateAttempts, 2)','expect(savedTitle, findsOneWidget)']){
  test(`missing exact outcome rejected: ${anchor}`,()=>assert.throws(()=>checkSave(source.replace(anchor,'// removed'),raw,0)));
}
test('nonzero run rejected',()=>assert.throws(()=>checkSave(source,raw,1)));
for(const field of ['skipped','result'])test(`individual bad ${field} rejected despite overall success`,()=>{
  const events=raw.trim().split(/\r?\n/).map(l=>JSON.parse(l));
  const start=events.find(e=>e.type==='testStart'&&e.test.name.endsWith('Save text1.3'));
  const done=events.find(e=>e.type==='testDone'&&e.testID===start.test.id);
  done[field]=field==='skipped'?true:'failure';
  assert.throws(()=>checkSave(source,events.map(e=>JSON.stringify(e)).join('\n'),0));
});
test('missing scale cannot be inferred from count',()=>{
  const events=raw.trim().split(/\r?\n/).map(l=>JSON.parse(l));
  events.find(e=>e.type==='testStart'&&e.test.name.endsWith('Save text1.3')).test.name='unrelated test';
  assert.throws(()=>checkSave(source,events.map(e=>JSON.stringify(e)).join('\n'),0));
});
