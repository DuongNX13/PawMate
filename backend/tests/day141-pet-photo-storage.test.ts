import { type SupabaseClient } from '@supabase/supabase-js';

import {
  buildLocalPetPhotoUrl,
  createPetPhotoStore,
} from '../src/infrastructure/pet-photo-storage';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

// D141-01: production stored http://localhost:10000/... URLs and wrote files
// to Render's ephemeral disk, so photos never loaded and vanished on deploy.
const PET_ID = '886ac5f6-a491-48e6-bb3f-24733cc7353a';

const fakeClient = () => {
  const objects = new Map<string, Buffer>();
  const bucketCalls: string[] = [];
  const client = {
    storage: {
      from: (bucket: string) => {
        bucketCalls.push(bucket);
        return {
          upload: async (key: string, bytes: Buffer) => {
            objects.set(key, bytes);
            return { data: { path: key }, error: null };
          },
          download: async (key: string) => {
            const bytes = objects.get(key);
            return bytes
              ? { data: new Blob([new Uint8Array(bytes)]), error: null }
              : { data: null, error: { message: 'not found' } };
          },
        };
      },
    },
  } as unknown as SupabaseClient;
  return { client, objects, bucketCalls };
};

describe('Day 141 pet photo storage', () => {
  it('builds photo URLs from the public base URL, not the bind host', () => {
    const config = {
      ...buildTestConfig(),
      host: '0.0.0.0',
      port: 10000,
      publicBaseUrl: 'https://pawmate-api-yteu.onrender.com/',
    };

    expect(buildLocalPetPhotoUrl(config, PET_ID, 'a.jpg')).toBe(
      `https://pawmate-api-yteu.onrender.com/assets/pet-photos/${PET_ID}/a.jpg`,
    );
  });

  it('stores and reads photos in the private Supabase bucket when configured', async () => {
    const { client, objects, bucketCalls } = fakeClient();
    const store = createPetPhotoStore(buildTestConfig(), client);
    const bytes = Buffer.from('jpeg-bytes');

    await store.save(PET_ID, 'a.jpg', bytes);
    const read = await store.read(PET_ID, 'a.jpg');

    expect(objects.has(`${PET_ID}/a.jpg`)).toBe(true);
    expect(bucketCalls.every((bucket) => bucket === 'pet-photos')).toBe(true);
    expect(Buffer.compare(read, bytes)).toBe(0);
  });

  it('rejects path traversal before touching storage', async () => {
    const { client, bucketCalls } = fakeClient();
    const store = createPetPhotoStore(buildTestConfig(), client);

    await expect(store.read('..', 'package.json')).rejects.toThrow();
    expect(bucketCalls).toHaveLength(0);
  });
});
