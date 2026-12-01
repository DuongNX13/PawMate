import assert from 'node:assert/strict';
import {test} from 'node:test';
import {selectDirectTouchDevice, summarizeTouchObservation} from './touch-witness.mjs';

const touch = `add device 4: /dev/input/event3
  name: "virtio touchscreen"
    ABS (0003): ABS_MT_POSITION_X : value 0
                ABS_MT_POSITION_Y : value 0
                ABS_MT_TRACKING_ID : value 0
  input props:
    INPUT_PROP_DIRECT`;

test('selects only a unique direct multi-touch evdev endpoint', () => {
  assert.equal(selectDirectTouchDevice(`add device 1: /dev/input/event0\n name: "keyboard"\n${touch}`), '/dev/input/event3');
  assert.throws(() => selectDirectTouchDevice(touch.replace('INPUT_PROP_DIRECT', 'INPUT_PROP_POINTER')), /unique/);
  assert.throws(() => selectDirectTouchDevice(`${touch}\n${touch.replace('event3', 'event4')}`), /unique/);
  assert.throws(() => selectDirectTouchDevice(`could not open /dev/input/event1, Permission denied\n${touch}`), /incomplete/);
});

test('retains only contact transitions and monotonic timestamps, not coordinates or keys', () => {
  const result = summarizeTouchObservation({exitCode:124, stderr:'', stdout:`[    78.389007] EV_ABS ABS_MT_TRACKING_ID 0000001f
[    78.389068] EV_ABS ABS_MT_POSITION_X 0000025b
[    78.389069] EV_KEY KEY_A DOWN
[    78.468688] EV_ABS ABS_MT_TRACKING_ID ffffffff`});
  assert.deepEqual(result.contacts, [{uptime_us:78389007, phase:'begin'}, {uptime_us:78468688, phase:'end'}]);
  assert.equal(result.status, 'DEVICE_CONTACT_OBSERVED');
  assert.equal(result.talkback_acceptance, false);
});

test('silence is not proof of no input; read/termination errors cannot count as contact', () => {
  assert.equal(summarizeTouchObservation({exitCode:124, stderr:'', stdout:''}).status, 'NO_CONTACT_OBSERVED');
  assert.throws(() => summarizeTouchObservation({exitCode:1, stderr:'Permission denied', stdout:''}), /not a verified/);
  assert.throws(() => summarizeTouchObservation({exitCode:0, stderr:'', stdout:''}), /not a verified/);
  assert.throws(() => summarizeTouchObservation({exitCode:124, stderr:'', stdout:`[    79.389007] EV_ABS ABS_MT_TRACKING_ID 0000001f
[    78.468688] EV_ABS ABS_MT_TRACKING_ID ffffffff`}), /regressed/);
});
