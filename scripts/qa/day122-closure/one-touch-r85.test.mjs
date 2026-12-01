import assert from 'node:assert/strict';
import test from 'node:test';
import { createOneTouchObserver } from './one-touch-r85.mjs';

const target = '/dev/input/event2';
const header = 'add device 1: /dev/input/event2';
const pressed = '[   85.012345] EV_ABS ABS_MT_TRACKING_ID 00000011';
const released = '[   85.072345] EV_ABS ABS_MT_TRACKING_ID ffffffff';

test('direct operator window arms on its own live open marker without a chat acknowledgement', () => {
  const witness = createOneTouchObserver(target, { armOnOpen: true });
  assert.equal(witness.feed(header), 'ARMED');
  witness.feed(pressed);
  witness.feed(released);
  assert.equal(witness.finish(124, '').status, 'DEVICE_TAP_OBSERVED');
});

test('unarmed expiry is distinct from observed silence in an armed window', () => {
  const witness = createOneTouchObserver(target);
  witness.feed(header);
  assert.equal(witness.finish(124, '').status, 'OBSERVER_NOT_ARMED');
});

test('requires an exact open marker and accepts one complete contact after admission', () => {
  const witness = createOneTouchObserver(target);
  assert.equal(witness.feed(header), 'READY');
  witness.arm();
  witness.feed('[   85.012346] EV_ABS ABS_MT_POSITION_X 00000012');
  witness.feed(pressed);
  witness.feed(released);
  const result = witness.finish(124, '');
  assert.equal(result.status, 'DEVICE_TAP_OBSERVED');
  assert.equal(result.talkback_acceptance, false);
  assert.equal(result.contact.duration_us, 60000);
  assert(!JSON.stringify(result).includes('POSITION'));
});

test('wrong endpoint, stale activity, duplicated open marker or lost events never pass', () => {
  for (const lines of [[header.replace('event2', 'event8')], [pressed, header, pressed, released],
    [header, header, pressed, released], [header, pressed, '[   85.050000] EV_SYN SYN_DROPPED 00000000', released]]) {
    const witness = createOneTouchObserver(target);
    for (const line of lines) {
      if (witness.feed(line) === 'READY') {
        try { witness.arm(); } catch { /* pre-admission contact is already a failure */ }
      }
    }
    assert.equal(witness.finish(124, '').status, 'OBSERVER_FAILED');
  }
});

test('distinguishes silence, incomplete touch, multiple contacts and abnormal termination', () => {
  for (const [lines, code, stderr, expected] of [
    [[],124,'','NO_CONTACT_OBSERVED'], [[pressed],124,'','NOT_SINGLE_COMPLETE_TAP'],
    [[pressed,released,pressed.replace('85.','86.'),released.replace('85.','86.')],124,'','NOT_SINGLE_COMPLETE_TAP'],
    [[pressed,released],0,'','OBSERVER_FAILED'], [[pressed,released],124,'monotonic clock error','OBSERVER_FAILED'],
  ]) {
    const witness = createOneTouchObserver(target);
    witness.feed(header);
    witness.arm();
    for (const line of lines) witness.feed(line);
    assert.equal(witness.finish(code, stderr).status, expected);
  }
});
