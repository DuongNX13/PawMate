import { type AccountPurger } from './account-deletion-service';

export type AccountPurgerDependencies = {
  deleteMediaObject: (storageKey: string) => Promise<void>;
  deletePetPhotos: (petId: string) => Promise<void>;
  deleteReviewPhoto: (url: string) => Promise<void>;
  getProviderEmail: (providerUserId: string) => Promise<string | undefined>;
  deleteProviderUser: (providerUserId: string) => Promise<void>;
  findActiveUserIdByEmail: (email: string) => Promise<string | undefined>;
};

export const createAccountPurger = (
  deps: AccountPurgerDependencies,
): AccountPurger => {
  // A retry can run a day later. By then the person may have registered again
  // with the same email, and the provider reuses the same identity.
  const removeProviderUser = async (providerUserId?: string) => {
    if (!providerUserId) return;
    const email = await deps.getProviderEmail(providerUserId);
    if (!email || (await deps.findActiveUserIdByEmail(email))) return;
    await deps.deleteProviderUser(providerUserId);
  };

  return {
    async purge(job) {
      const results = await Promise.allSettled([
        ...job.mediaKeys.map((key) => deps.deleteMediaObject(key)),
        ...job.petIds.map((petId) => deps.deletePetPhotos(petId)),
        ...job.reviewPhotoUrls.map((url) => deps.deleteReviewPhoto(url)),
        removeProviderUser(job.providerUserId),
      ]);
      const reasons = results.flatMap((result) =>
        result.status === 'rejected' ? [String(result.reason)] : [],
      );
      if (reasons.length > 0) {
        throw new Error([...new Set(reasons)].join('; '));
      }
    },
  };
};
