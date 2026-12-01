import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeGpsState, describeGps, encodeGpsState} from './grpc-gps-lib.mjs';

test('encodes Day103 public GPS fixture as GpsState fixed64 fields', () => {
  const payload = encodeGpsState({latitude: 10.7769, longitude: 106.7009, satellites: 8});
  assert.equal(payload[0], 0x11);
  assert.ok(Math.abs(payload.readDoubleLE(1) - 10.7769) < 1e-12);
  assert.equal(payload[9], 0x19);
  assert.ok(Math.abs(payload.readDoubleLE(10) - 106.7009) < 1e-12);
  assert.deepEqual([...payload.subarray(18)], [0x38, 0x08]);
  assert.deepEqual(decodeGpsState(payload), {latitude: 10.7769, longitude: 106.7009, satellites: 8});
  assert.equal(describeGps({latitude: 10.7769, longitude: 106.7009}).frame.readUInt32BE(1), payload.length);
});

test('rejects invalid GPS fixture values', () => {
  assert.throws(() => encodeGpsState({latitude: 91, longitude: 0}), /latitude/);
  assert.throws(() => encodeGpsState({latitude: 0, longitude: -181}), /longitude/);
});
