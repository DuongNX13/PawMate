import { type AppConfig } from '../config/env';
import { createProviderIdentityAdmin } from '../integrations/supabase-account-deletion-gateway';
import { createRetentionObjectStorage } from '../jobs/prisma-retention-store';
import {
  type AccountDeletionStore,
  type AccountPurger,
} from '../services/account/account-deletion-service';
import { createAccountPurger } from '../services/account/account-purger';
import {
  createPetPhotoRemover,
  createReviewPhotoRemover,
} from './account-photo-removal';
import { type RescueMediaStorage } from './rescue-media-storage';
import { createSupabaseAdminClient } from './supabase-admin-client';

export const createSupabaseAccountPurger = (
  config: AppConfig,
  store: Pick<AccountDeletionStore, 'findActiveUserIdByEmail'>,
  mediaStorage: RescueMediaStorage | undefined,
): AccountPurger | undefined => {
  const client = createSupabaseAdminClient(config);
  if (!client || !mediaStorage) return undefined;
  const media = createRetentionObjectStorage(mediaStorage);
  return createAccountPurger({
    deleteMediaObject: (key) => media.deleteObject(key),
    deletePetPhotos: createPetPhotoRemover(config, client),
    deleteReviewPhoto: createReviewPhotoRemover(config, client),
    findActiveUserIdByEmail: (email) => store.findActiveUserIdByEmail(email),
    ...createProviderIdentityAdmin(client),
  });
};
