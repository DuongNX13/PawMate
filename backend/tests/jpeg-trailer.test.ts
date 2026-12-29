import {
  type RescueMediaSanitizationError,
  sanitizeRescueMedia,
} from '../src/infrastructure/rescue-media-sanitizer';

const segment = (marker: number, payload: Buffer) => {
  const head = Buffer.from([0xff, marker, 0, 0]);
  head.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([head, payload]);
};

const jpegWith = (...segments: Buffer[]) =>
  Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    ...segments,
    segment(0xda, Buffer.from([0x01, 0x01, 0x00, 0x00, 0x3f, 0x00])),
    Buffer.from([0x11, 0x22, 0xff, 0xd9]),
  ]);

const iccProfile = segment(
  0xe2,
  Buffer.from('ICC_PROFILE\0\x01\x01data', 'latin1'),
);
const pictureIndex = segment(0xe2, Buffer.from('MPF\0MM\0*index', 'latin1'));

const sanitize = (bytes: Buffer) =>
  sanitizeRescueMedia({ bytes, declaredMimeType: 'image/jpeg' });

describe('JPEG photos with data after the picture', () => {
  it('accepts a Samsung camera photo and drops its private trailer', () => {
    const trailer = Buffer.from(
      '\0\0\x01\x0a\x0e\0\0\0Image_UTC_Data1766970000000SEFH\x6b\0\0\0SEFT',
      'latin1',
    );
    const result = sanitize(Buffer.concat([jpegWith(), trailer]));

    expect(result.bytes).toEqual(jpegWith());
    expect(result.metadataRemoved).toBe(true);
    expect(result.removedMetadata).toEqual(['jpeg:trailer']);
  });

  it('keeps the main picture of an Ultra HDR photo without its second picture', () => {
    const photo = Buffer.concat([
      jpegWith(iccProfile, pictureIndex),
      jpegWith(),
    ]);
    const result = sanitize(photo);

    expect(result.bytes).toEqual(jpegWith(iccProfile));
    expect(result.removedMetadata).toEqual(['jpeg:MPF', 'jpeg:trailer']);
  });

  it('never stores a file hidden behind the picture', () => {
    const hidden = Buffer.from('PK\x03\x04<script>alert(1)</script>', 'latin1');

    expect(sanitize(Buffer.concat([jpegWith(), hidden])).bytes).toEqual(
      jpegWith(),
    );
  });

  it('still refuses a picture that stops before its end', () => {
    const cut = jpegWith().subarray(0, -2);

    expect(() => sanitize(cut)).toThrow(
      expect.objectContaining<Partial<RescueMediaSanitizationError>>({
        reason: 'malformed_container',
      }) as Error,
    );
  });
});
