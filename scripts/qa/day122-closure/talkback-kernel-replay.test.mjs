import assert from 'node:assert/strict';
import {test} from 'node:test';
import {verifyQ3Contacts} from './c3-q3-home.mjs';
import {selectedDeviceContacts} from './talkback-kernel-replay.mjs';

const node = '/dev/input/event2', serial = 'emulator-5556';
const receipt = {node, serial, stderr: '', owner: {pid: 42, start: '2026-11-20T05:46:22Z',
  exe: 'C:/sdk/adb.exe', args: ['-s', serial, 'shell', 'getevent', '-v3', '-lt', node],
  command: `C:/sdk/adb.exe -s ${serial} shell getevent -v3 -lt ${node}`},
actions: [{id: 'fixture-a1', kind: 'swipe', before: 239060, after: 239450}],
stdout: `add device 1: ${node}\r\n[     239.139347] EV_ABS       ABS_MT_TRACKING_ID   00000011\r\n[     239.300120] EV_SYN       SYN_REPORT           00000000\r\n[     239.363203] EV_ABS       ABS_MT_TRACKING_ID   ffffffff\r\n`};

test('Q3 replay handles the real single-device -lt format', () => {
  const verify = process.env.D122_SELECTED_GETEVENT_COUNTERFACTUAL === '1'
    ? x => verifyQ3Contacts(x.stdout, x.actions, x.node) : selectedDeviceContacts;
  assert.deepEqual(verify(receipt), {actions: 1, transitions: 2, node});
});

test('Q3 replay rejects wrong owner, device, format, contact window and lost samples', () => {
  for (const change of [
    {owner: {...receipt.owner, args: receipt.owner.args.slice(0, -1)}},
    {stdout: receipt.stdout.replace(node, '/dev/input/event1')},
    {stdout: receipt.stdout.split('\r\n').slice(1).join('\r\n')},
    {stdout: receipt.stdout + `add device 2: ${node}`},
    {stdout: receipt.stdout.replace('ffffffff', 'wrong')},
    {stdout: receipt.stdout + 'SYN_DROPPED'},
    {stderr: 'could not open device'},
    {actions: [{...receipt.actions[0], after: 239200}]},
  ]) assert.throws(() => selectedDeviceContacts({...receipt, ...change}));
});
