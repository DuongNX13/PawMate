import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRepeatedDenial } from './permission-repeat-proof.mjs';

const app = 'com.pawmate.pawmate_mobile';
const controller = 'com.google.android.permissioncontroller';
const uid = 10209;
const policy = fixed => ['FINE', 'COARSE'].map(kind =>
  `        android.permission.ACCESS_${kind}_LOCATION: granted=false, flags=[${fixed}]`).join('\n');
const dump = flags => `Packages:\n  Package [${app}] (fixture):\n    appId=${uid}\n    User 0: installed=true\n      runtime permissions:\n${policy(flags)}\n`;
const start = '11-11 13:00:00.000   602  2397 I ActivityTaskManager: START u0 ' +
  `{act=android.content.pm.action.REQUEST_PERMISSIONS pkg=${controller} cmp=${controller}/com.android.permissioncontroller.permission.ui.GrantPermissionsActivity (has extras)} from uid ${uid} result code=0`;
const event = (type, payload) => '11-11 13:00:00.000  2974  2974 I flutter : D122_PERMISSION_' + type + ' ' + JSON.stringify(payload);
const valid = () => ({
  app, controller,
  permissionDumps: ['', 'USER_SET', 'USER_SET|USER_FIXED', 'USER_SET|USER_FIXED'].map(dump),
  logs: [start, start].join('\n'),
  appEvents: [1, 2, 3].flatMap(request => [
    event('PHASE', { request, phase:'checkingService' }),
    event('ERROR', { request, kind:'permissionDenied' }),
  ]).concat(event('CONFIRMED', { latitude:10.7769, longitude:106.7009 })),
});

test('accepts two real controller starts, exact permission transitions and matching request events', () => {
  assert.deepEqual(validateRepeatedDenial(valid()), { controllerStarts:2, requestIds:[1, 2, 3] });
});
test('rejects missing, extra or wrong-UID starts', () => {
  for (const logs of [start, [start,start,start].join('\n'), [start,start.replace('uid 10209','uid 10210')].join('\n')]) {
    assert.throws(() => validateRepeatedDenial({ ...valid(), logs }), /controller start count/);
  }
});
test('rejects second denial without USER_FIXED or denial against another app', () => {
  const bad = valid();
  bad.permissionDumps[2] = dump('USER_SET');
  assert.throws(() => validateRepeatedDenial(bad), /USER_FIXED/);
  bad.permissionDumps[2] = dump('USER_SET|USER_FIXED').replace(app, 'com.invalid.app');
  assert.throws(() => validateRepeatedDenial(bad), /package/);
});
test('rejects recycled requests, missing errors, GPS or incorrect Confirm coordinates', () => {
  for (const update of [
    events => { events[4] = events[4].replace('"request":3', '"request":2'); },
    events => { events.splice(5, 1); },
    events => { events.push(event('GPS', {})); },
    events => { events[6] = event('CONFIRMED', { latitude:10, longitude:106 }); },
  ]) {
    const input = valid();
    update(input.appEvents);
    assert.throws(() => validateRepeatedDenial(input));
  }
});

function autoDecisionFixture() {
  const input = valid();
  const rows = [];
  for (const [index, result] of [6, 7, 2].entries()) {
    rows.push(input.appEvents[index * 2], start);
    for (const kind of ['FINE','COARSE']) rows.push(
      '11-11 13:00:00.000  1106  1106 I GrantPermissionsViewModel: Permission grant result requestId=' +
      (index + 30) + ' callingUid=' + uid + ' callingPackage=' + app +
      ' permission=android.permission.ACCESS_' + kind + '_LOCATION isImplicit=false result=' + result +
      ' isPermissionRationaleShown=falseisPackageRestrictedByEnhancedConfirmation=false');
    rows.push(input.appEvents[index * 2 + 1]);
  }
  rows.push(input.appEvents.at(-1));
  return {...input, logs:rows.join('\n'), requireAndroidDecisions:true};
}

test('Android result codes distinguish two user denials from a third ignored request', () => {
  const input = autoDecisionFixture();
  assert.deepEqual(validateRepeatedDenial(input), {
    controllerStarts:3, requestIds:[1,2,3], androidDecisionCodes:[6,7,2],
  });
  assert.throws(() => validateRepeatedDenial({...input, requireAndroidDecisions:false}), /controller start count/);
});
test('third start without two matching ignored-user-fixed results cannot prove no extra user decision', () => {
  for (const logs of [
    autoDecisionFixture().logs.replace('result=2 isPermission', 'result=6 isPermission'),
    autoDecisionFixture().logs.replace('requestId=32 callingUid=10209', 'requestId=32 callingUid=10210'),
    autoDecisionFixture().logs.replace('requestId=32 callingUid=10209', 'requestId=33 callingUid=10209'),
  ]) assert.throws(() => validateRepeatedDenial({...autoDecisionFixture(), logs}), /Android decision|request ID/);
});
