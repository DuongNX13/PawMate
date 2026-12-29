const EXIF_HEADER = Buffer.from('Exif\0\0', 'binary');
const TIFF_NUMBER = 42;
const ORIENTATION_TAG = 0x0112;
const SHORT_TYPE = 3;
const DIRECTORY_ENTRY_SIZE = 12;
const UPRIGHT = 1;
const LAST_ORIENTATION = 8;

// APP1 marker, length, Exif header, then a big-endian TIFF directory whose only
// entry is the orientation. The value goes at ORIENTATION_VALUE_OFFSET.
const ORIENTATION_SEGMENT = Buffer.from([
  0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x4d, 0x4d, 0x00,
  0x2a, 0x00, 0x00, 0x00, 0x08, 0x00, 0x01, 0x01, 0x12, 0x00, 0x03, 0x00, 0x00,
  0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
]);
const ORIENTATION_VALUE_OFFSET = 28;

/**
 * Reads the rotation of a photo from an APP1 payload. Returns undefined when the
 * photo is upright or the block is not readable Exif: phones store a portrait
 * shot as landscape pixels, so only the other values change how it looks.
 */
export const readJpegRotation = (payload: Buffer): number | undefined => {
  if (!payload.subarray(0, EXIF_HEADER.length).equals(EXIF_HEADER)) {
    return undefined;
  }
  const tiff = payload.subarray(EXIF_HEADER.length);
  if (tiff.length < 8) return undefined;

  const byteOrder = tiff.toString('latin1', 0, 2);
  if (byteOrder !== 'II' && byteOrder !== 'MM') return undefined;
  const little = byteOrder === 'II';
  const u16 = (at: number) =>
    little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at);
  if (u16(2) !== TIFF_NUMBER) return undefined;

  const directory = little ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  if (directory + 2 > tiff.length) return undefined;
  const first = directory + 2;
  const stored = Math.floor((tiff.length - first) / DIRECTORY_ENTRY_SIZE);
  const count = Math.min(u16(directory), stored);
  const entry = Array.from(
    { length: count },
    (_, index) => first + index * DIRECTORY_ENTRY_SIZE,
  ).find((at) => u16(at) === ORIENTATION_TAG);
  if (entry === undefined || u16(entry + 2) !== SHORT_TYPE) return undefined;

  const orientation = u16(entry + 8);
  return orientation > UPRIGHT && orientation <= LAST_ORIENTATION
    ? orientation
    : undefined;
};

/** A new APP1 segment that says how to rotate the photo and nothing else. */
export const buildJpegRotationSegment = (orientation: number): Buffer => {
  const segment = Buffer.from(ORIENTATION_SEGMENT);
  segment.writeUInt16BE(orientation, ORIENTATION_VALUE_OFFSET);
  return segment;
};
