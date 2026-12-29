/* eslint-disable no-bitwise -- JPEG fixtures are written byte by byte. */
import { sanitizeRescueMedia } from '../src/infrastructure/rescue-media-sanitizer';

const EXIF_HEADER = Buffer.from('Exif\0\0', 'binary');

const segment = (marker: number, payload: Buffer) => {
  const head = Buffer.from([0xff, marker, 0, 0]);
  head.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([head, payload]);
};

const u16 = (value: number, little: boolean) => {
  const out = Buffer.alloc(2);
  if (little) out.writeUInt16LE(value);
  else out.writeUInt16BE(value);
  return out;
};

const u32 = (value: number, little: boolean) => {
  const out = Buffer.alloc(4);
  if (little) out.writeUInt32LE(value);
  else out.writeUInt32BE(value);
  return out;
};

// Camera-like Exif: maker name, orientation, and a GPS pointer.
const cameraExif = (orientation: number, little: boolean, type = 3) => {
  const entry = (tag: number, kind: number, count: number, value: Buffer) =>
    Buffer.concat([
      u16(tag, little),
      u16(kind, little),
      u32(count, little),
      value,
    ]);
  return Buffer.concat([
    EXIF_HEADER,
    Buffer.from(little ? 'II' : 'MM', 'ascii'),
    u16(42, little),
    u32(8, little),
    u16(3, little),
    entry(0x010f, 2, 4, Buffer.from('CAM\0', 'ascii')),
    entry(
      0x0112,
      type,
      1,
      Buffer.concat([u16(orientation, little), u16(0, little)]),
    ),
    entry(0x8825, 4, 1, u32(50, little)),
    u32(0, little),
    Buffer.from('GPS-SECRET', 'ascii'),
  ]);
};

const jpegWith = (...segments: Buffer[]) =>
  Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    segment(0xe0, Buffer.from('JFIF-safe', 'ascii')),
    ...segments,
    segment(0xda, Buffer.from([0x01, 0x01, 0x00, 0x00, 0x3f, 0x00])),
    Buffer.from([0x11, 0x22, 0xff, 0xd9]),
  ]);

const sanitize = (bytes: Buffer) =>
  sanitizeRescueMedia({ bytes, declaredMimeType: 'image/jpeg' });

const orientationOnly = (orientation: number) =>
  segment(
    0xe1,
    Buffer.concat([
      EXIF_HEADER,
      Buffer.from('MM', 'ascii'),
      u16(42, false),
      u32(8, false),
      u16(1, false),
      u16(0x0112, false),
      u16(3, false),
      u32(1, false),
      u16(orientation, false),
      u16(0, false),
      u32(0, false),
    ]),
  );

describe('JPEG orientation after metadata removal', () => {
  it.each([
    ['little-endian', true, 6],
    ['big-endian', false, 6],
    ['little-endian', true, 8],
    ['big-endian', false, 3],
  ])(
    'keeps the rotation of a %s photo and nothing else',
    (_, little, value) => {
      const result = sanitize(
        jpegWith(segment(0xe1, cameraExif(value, little))),
      );

      expect(result.bytes).toEqual(jpegWith(orientationOnly(value)));
      expect(result.bytes.includes('GPS-SECRET')).toBe(false);
      expect(result.bytes.includes('CAM')).toBe(false);
      expect(result.metadataRemoved).toBe(true);
      expect(result.removedMetadata).toEqual(['jpeg:APP1']);
    },
  );

  it('finds the rotation when another APP1 segment comes first', () => {
    const xmp = segment(
      0xe1,
      Buffer.from('http://ns.adobe.com/xap/1.0/\0private'),
    );
    const result = sanitize(jpegWith(xmp, segment(0xe1, cameraExif(6, true))));

    expect(result.bytes).toEqual(jpegWith(orientationOnly(6)));
  });

  it('writes the rotation once when a photo carries two Exif segments', () => {
    const exif = segment(0xe1, cameraExif(6, true));

    expect(sanitize(jpegWith(exif, exif)).bytes).toEqual(
      jpegWith(orientationOnly(6)),
    );
  });

  it('gives the same bytes when an already cleaned photo is uploaded again', () => {
    const once = sanitize(jpegWith(segment(0xe1, cameraExif(6, true)))).bytes;

    expect(sanitize(once).bytes).toEqual(once);
  });

  const valid = cameraExif(6, true);
  const withBytes = (offset: number, bytes: number[]) => {
    const copy = Buffer.from(valid);
    Buffer.from(bytes).copy(copy, offset);
    return copy;
  };

  it.each([
    ['an upright photo', cameraExif(1, true)],
    ['an orientation out of range', cameraExif(9, true)],
    ['an orientation of the wrong type', cameraExif(6, true, 2)],
    ['an unknown byte order', withBytes(6, [0x58, 0x58])],
    ['a wrong TIFF number', withBytes(8, [0, 0])],
    [
      'a directory outside the segment',
      withBytes(10, [0xff, 0xff, 0xff, 0xff]),
    ],
    ['a truncated directory', valid.subarray(0, 24)],
    ['an empty Exif block', EXIF_HEADER],
  ])('drops Exif completely for %s', (_, exif) => {
    expect(sanitize(jpegWith(segment(0xe1, exif))).bytes).toEqual(jpegWith());
  });
});
