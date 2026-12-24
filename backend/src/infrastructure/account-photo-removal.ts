import { type SupabaseClient } from '@supabase/supabase-js';

import { type AppConfig } from '../config/env';

const LIST_PAGE_SIZE = 100;
const safePathSegmentPattern = /^[a-zA-Z0-9._-]+$/;

const isSafeSegment = (segment: string) =>
  safePathSegmentPattern.test(segment) && segment !== '.' && segment !== '..';

const removeObjects = async (
  client: SupabaseClient,
  bucket: string,
  keys: string[],
) => {
  const { error } = await client.storage.from(bucket).remove(keys);
  if (error) throw new Error(`Photo removal failed: ${error.message}`);
};

export const createPetPhotoRemover = (
  config: AppConfig,
  client: SupabaseClient,
) => {
  const bucket = config.supabaseBuckets.petPhotos ?? 'pet-photos';
  const removeAll = async (petId: string): Promise<void> => {
    const { data, error } = await client.storage
      .from(bucket)
      .list(petId, { limit: LIST_PAGE_SIZE });
    if (error) throw new Error(`Photo listing failed: ${error.message}`);
    if (!data || data.length === 0) return;
    await removeObjects(
      client,
      bucket,
      data.map((item) => `${petId}/${item.name}`),
    );
    await removeAll(petId);
  };
  return removeAll;
};

// Review photo addresses come from the client, so only a plain path inside the
// project's own review bucket is ever removed.
export const createReviewPhotoRemover = (
  config: AppConfig,
  client: SupabaseClient,
) => {
  const bucket = config.supabaseBuckets.reviewPhotos ?? 'review-photos';
  const prefix = `${config.supabaseUrl?.replace(/\/+$/, '')}/storage/v1/object/public/${bucket}/`;
  return async (url: string) => {
    if (!url.startsWith(prefix)) return;
    const key = url.slice(prefix.length);
    if (!key.split('/').every(isSafeSegment)) return;
    await removeObjects(client, bucket, [key]);
  };
};
