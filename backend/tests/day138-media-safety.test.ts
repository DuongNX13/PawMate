import { readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

import { buildApp } from '../src/app';
import { type AppConfig } from '../src/config/env';
import {
  reviewPhotoStorageRoot,
  uploadReviewPhoto,
} from '../src/infrastructure/review-photo-storage';
import { createAuthService } from '../src/services/auth/auth-service';
import { createPetService } from '../src/services/pets/pet-service';

// Day 138 T01 RED: Pet and Vet-review photos bypass the shared media
// sanitizer that Rescue uses, and the public pet-photo asset route joins raw
// URL params into a filesystem path.

const config = (): AppConfig =>
  ({
    appName: 'PawMate Backend',
    nodeEnv: 'test',
    host: '127.0.0.1',
    port: 3000,
    logLevel: 'error',
    auth: {
      accessTokenSecret: 'test-access-secret',
      refreshTokenSecret: 'test-refresh-secret',
      accessTokenTtlMinutes: 15,
      refreshTokenTtlDays: 30,
      maxLoginAttempts: 5,
      lockoutMinutes: 15,
      maxActiveSessions: 3,
      socialLoginEnabled: true,
      emailRateLimitAutoVerifyFallback: false,
    },
    oauthVerification: {
      googleAllowedAudiences: [],
      appleAllowedAudiences: [],
    },
    supabaseBuckets: {
      avatars: 'avatars',
      petPhotos: 'pet-photos',
      posts: 'posts',
    },
  }) as unknown as AppConfig;

const exifMarker = Buffer.from('Exif\0\0GPS-SECRET-10.7769,106.7009', 'latin1');

// Smallest valid baseline JPEG (1x1) with an APP1/Exif segment injected after SOI.
const jpegWithExif = () => {
  const base = Buffer.from(
    'ffd8ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffc0000b080001000101011100ffc4001f0000010501010101010100000000000000000102030405060708090a0bffc400b5100002010303020403050504040000017d01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9faffda0008010100003f00fbd3ffd9',
    'hex',
  );
  const len = Buffer.alloc(2);
  len.writeUInt16BE(exifMarker.length + 2);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), len, exifMarker]);
  return Buffer.concat([base.subarray(0, 2), app1, base.subarray(2)]);
};

const notAnImage = Buffer.from('<script>alert(1)</script>', 'utf8');

const readAllFiles = async (dir: string): Promise<Buffer[]> => {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return Promise.all(
    entries
      .filter((e) => e.isFile())
      .map((e) => readFile(path.join(e.parentPath, e.name))),
  );
};

afterEach(async () => {
  await rm(path.resolve(process.cwd(), 'storage'), {
    recursive: true,
    force: true,
  });
});

describe('Day 138 media safety', () => {
  it('pet photo asset route cannot read files outside its storage root', async () => {
    const cfg = config();
    const app = buildApp(
      { logger: false },
      {
        config: cfg,
        authService: createAuthService({ config: cfg }),
        petService: createPetService(cfg),
      },
    );
    await app.ready();
    const response = await app.inject({
      method: 'GET',
      url: '/assets/pet-photos/..%2F..%2F/package.json',
    });
    await app.close();

    expect(response.statusCode).toBe(404);
    expect(response.body).not.toContain('"devDependencies"');
  });

  it('review photo rejects bytes that are not the declared image type', async () => {
    await expect(
      uploadReviewPhoto(config(), 'vet-1', 'user-1', {
        fileName: 'a.jpg',
        contentType: 'image/jpeg',
        base64Data: notAnImage.toString('base64'),
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('review photo stores bytes without EXIF/GPS metadata', async () => {
    await uploadReviewPhoto(config(), 'vet-1', 'user-1', {
      fileName: 'a.jpg',
      contentType: 'image/jpeg',
      base64Data: jpegWithExif().toString('base64'),
    });

    const stored = await readAllFiles(reviewPhotoStorageRoot);
    expect(stored).toHaveLength(1);
    expect(stored[0].includes(exifMarker)).toBe(false);
    expect(stored[0].subarray(0, 2).toString('hex')).toBe('ffd8');
  });

  describe('pet photo upload', () => {
    const setup = async () => {
      const saved: Buffer[] = [];
      const service = createPetService(config(), {
        savePhoto: async (_petId, _name, content) => {
          saved.push(content);
          return 'stored';
        },
      });
      const pet = await service.create('owner-1', {
        name: 'Kem',
        species: 'dog',
        breed: 'Poodle',
        color: 'Nâu',
      });
      return { service, petId: (pet as { id: string }).id, saved };
    };

    it('rejects bytes that are not the declared image type', async () => {
      const { service, petId, saved } = await setup();
      await expect(
        service.attachPhoto('owner-1', petId, {
          fileName: 'a.png',
          contentType: 'image/png',
          base64Data: notAnImage.toString('base64'),
        }),
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(saved).toHaveLength(0);
    });

    it('stores bytes without EXIF/GPS metadata', async () => {
      const { service, petId, saved } = await setup();
      await service.attachPhoto('owner-1', petId, {
        fileName: 'a.jpg',
        contentType: 'image/jpeg',
        base64Data: jpegWithExif().toString('base64'),
      });
      expect(saved).toHaveLength(1);
      expect(saved[0].includes(exifMarker)).toBe(false);
    });
  });
});
