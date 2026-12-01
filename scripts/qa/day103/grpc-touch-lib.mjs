import {createHash} from 'node:crypto';

export const TALKBACK_SCROLL_TIMING = Object.freeze({initialHoldMs: 120, steps: 24, stepDelayMs: 25});

export function encodeVarint(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('varint requires a non-negative safe integer');
  const bytes = [];
  let remaining = value;
  do {
    let next = remaining % 128;
    remaining = Math.floor(remaining / 128);
    if (remaining > 0) next |= 0x80;
    bytes.push(next);
  } while (remaining > 0);
  return Buffer.from(bytes);
}

function fieldVarint(field, value, includeZero = false) {
  if (value === 0 && !includeZero) return Buffer.alloc(0);
  return Buffer.concat([encodeVarint(field << 3), encodeVarint(value)]);
}

function fieldMessage(field, payload) {
  return Buffer.concat([encodeVarint((field << 3) | 2), encodeVarint(payload.length), payload]);
}

export function encodeTouch(touch) {
  for (const key of ['x', 'y', 'identifier', 'pressure']) {
    if (!Number.isInteger(touch[key]) || touch[key] < 0) throw new Error(`invalid touch ${key}`);
  }
  return Buffer.concat([
    fieldVarint(1, touch.x),
    fieldVarint(2, touch.y),
    fieldVarint(3, touch.identifier),
    fieldVarint(4, touch.pressure),
    fieldVarint(5, touch.touch_major ?? 8),
    fieldVarint(6, touch.touch_minor ?? 0),
    fieldVarint(7, touch.expiration ?? 1),
    fieldVarint(8, touch.orientation ?? 0),
  ]);
}

export function encodeTouchEvent(touches, display = 0) {
  if (!Array.isArray(touches) || touches.length > 10) throw new Error('touches must contain at most 10 entries');
  const fields = touches.map((touch) => fieldMessage(1, encodeTouch(touch)));
  if (display !== 0) fields.push(fieldVarint(2, display));
  return Buffer.concat(fields);
}

export function frameGrpc(payload) {
  const header = Buffer.alloc(5);
  header[0] = 0;
  header.writeUInt32BE(payload.length, 1);
  return Buffer.concat([header, payload]);
}

export function describeFrame(touches, display = 0) {
  const payload = encodeTouchEvent(touches, display);
  const frame = frameGrpc(payload);
  return {
    bytes: frame.length,
    payload_bytes: payload.length,
    sha256: createHash('sha256').update(frame).digest('hex').toUpperCase(),
    frame,
  };
}

export function validateRecipe(recipe) {
  if (!recipe || !/^[A-Za-z0-9_-]+$/.test(recipe.id ?? '')) throw new Error('invalid recipe id');
  if (!['tap', 'double-tap', 'swipe', 'scroll'].includes(recipe.kind)) throw new Error('invalid recipe kind');
  const keys = ['x', 'y'];
  if (['swipe', 'scroll'].includes(recipe.kind)) keys.push('end_x', 'end_y');
  if (recipe.kind === 'scroll') keys.push('x2', 'y2', 'end_x2', 'end_y2');
  for (const key of keys) {
    if (!Number.isInteger(recipe[key]) || recipe[key] < 0 || recipe[key] > 32767) throw new Error(`invalid ${key}`);
  }
  return recipe;
}
