export function readVarint(buffer, start = 0) {
  let value = 0;
  let factor = 1;
  let offset = start;
  while (offset < buffer.length) {
    const byte = buffer[offset++];
    value += (byte & 0x7f) * factor;
    if ((byte & 0x80) === 0) return {value, offset};
    factor *= 128;
    if (!Number.isSafeInteger(value) || factor > Number.MAX_SAFE_INTEGER) throw new Error('varint overflow');
  }
  throw new Error('truncated varint');
}

export function extractImageBytes(payload) {
  let offset = 0;
  while (offset < payload.length) {
    const key = readVarint(payload, offset);offset = key.offset;
    const field = key.value >> 3;
    const wire = key.value & 7;
    if (wire === 0) { offset = readVarint(payload, offset).offset; continue; }
    if (wire === 1) { offset += 8; continue; }
    if (wire === 5) { offset += 4; continue; }
    if (wire !== 2) throw new Error(`unsupported wire type ${wire}`);
    const length = readVarint(payload, offset);offset = length.offset;
    const end = offset + length.value;
    if (end > payload.length) throw new Error('truncated field');
    if (field === 4) return payload.subarray(offset, end);
    offset = end;
  }
  throw new Error('Image.image field missing');
}

export function extractGrpcPayload(response) {
  if (response.length < 5 || response[0] !== 0) throw new Error('invalid gRPC frame');
  const length = response.readUInt32BE(1);
  if (response.length !== length + 5) throw new Error('gRPC frame length mismatch');
  return response.subarray(5);
}

export function isPng(buffer) {
  return buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]));
}
