import {createHash} from 'node:crypto';
import {frameGrpc, encodeVarint} from './grpc-touch-lib.mjs';

function fixed64(field, value) {
  if (!Number.isFinite(value)) throw new Error(`invalid double field ${field}`);
  const data = Buffer.alloc(8);
  data.writeDoubleLE(value, 0);
  return Buffer.concat([encodeVarint((field << 3) | 1), data]);
}

export function encodeGpsState({latitude, longitude, satellites = 8}) {
  if (latitude < -90 || latitude > 90) throw new Error('invalid latitude');
  if (longitude < -180 || longitude > 180) throw new Error('invalid longitude');
  if (!Number.isInteger(satellites) || satellites < 0) throw new Error('invalid satellites');
  return Buffer.concat([
    fixed64(2, latitude),
    fixed64(3, longitude),
    encodeVarint(7 << 3),
    encodeVarint(satellites),
  ]);
}

export function describeGps(state) {
  const payload = encodeGpsState(state);
  const frame = frameGrpc(payload);
  return {payload, frame, sha256: createHash('sha256').update(frame).digest('hex').toUpperCase()};
}

export function decodeGpsState(payload) {
  const state = {};
  let offset = 0;
  while (offset < payload.length) {
    const key = payload[offset++];
    const field = key >> 3;
    const wire = key & 7;
    if (wire === 1) {
      if (offset + 8 > payload.length) throw new Error('truncated GPS fixed64');
      const value = payload.readDoubleLE(offset);offset += 8;
      if (field === 2) state.latitude = value;
      else if (field === 3) state.longitude = value;
      else if (field === 4) state.speed = value;
      else if (field === 5) state.bearing = value;
      else if (field === 6) state.altitude = value;
    } else if (wire === 0) {
      let value = 0;let shift = 0;let byte;
      do { if (offset >= payload.length) throw new Error('truncated GPS varint');byte = payload[offset++];value |= (byte & 0x7f) << shift;shift += 7; } while (byte & 0x80);
      if (field === 1) state.passiveUpdate = Boolean(value);
      else if (field === 7) state.satellites = value;
    } else throw new Error(`unsupported GPS wire type ${wire}`);
  }
  return state;
}
