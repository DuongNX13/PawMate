import test from 'node:test';
import assert from 'node:assert/strict';
import {describeFrame, encodeTouch, encodeTouchEvent, encodeVarint, frameGrpc, validateRecipe, TALKBACK_SCROLL_TIMING} from './grpc-touch-lib.mjs';

test('TalkBack two-finger scroll has stable hold and duration', () => {
  assert.ok(TALKBACK_SCROLL_TIMING.initialHoldMs >= 100);
  assert.ok(TALKBACK_SCROLL_TIMING.steps * TALKBACK_SCROLL_TIMING.stepDelayMs >= 600);
});

test('encodes protobuf varints used by screen coordinates', () => {
  assert.equal(encodeVarint(540).toString('hex'), '9c04');
  assert.equal(encodeVarint(1050).toString('hex'), '9a08');
});

test('encodes a touch down using the local emulator proto contract', () => {
  const encoded = encodeTouch({x: 540, y: 1050, identifier: 1, pressure: 80, touch_major: 8, expiration: 1});
  assert.equal(encoded.toString('hex'), '089c04109a081801205028083801');
});

test('encodes pressure zero as the proto3 default while preserving identity', () => {
  const encoded = encodeTouch({x: 540, y: 1050, identifier: 1, pressure: 0, touch_major: 8, expiration: 1});
  assert.equal(encoded.toString('hex'), '089c04109a08180128083801');
  assert.equal(encoded.includes(0x20), false);
});

test('encodes two simultaneous touch records and a valid gRPC frame', () => {
  const payload = encodeTouchEvent([
    {x: 400, y: 1600, identifier: 1, pressure: 80},
    {x: 680, y: 1600, identifier: 2, pressure: 80},
  ]);
  assert.equal(payload[0], 0x0a);
  assert.equal([...payload].filter((value) => value === 0x0a).length >= 2, true);
  const frame = frameGrpc(payload);
  assert.equal(frame[0], 0);
  assert.equal(frame.readUInt32BE(1), payload.length);
  assert.deepEqual(frame.subarray(5), payload);
  assert.equal(describeFrame([], 0).frame.toString('hex'), '0000000000');
});

test('validates the bounded gesture recipe contract', () => {
  assert.equal(validateRecipe({id: 'focus-first', kind: 'tap', x: 540, y: 1050}).kind, 'tap');
  assert.throws(() => validateRecipe({id: '../bad', kind: 'tap', x: 1, y: 1}), /invalid recipe id/);
  assert.throws(() => validateRecipe({id: 'bad', kind: 'scroll', x: 1, y: 1}), /invalid end_x/);
});
