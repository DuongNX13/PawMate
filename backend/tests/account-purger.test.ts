import { createAccountPurger } from '../src/services/account/account-purger';

const job = {
  id: 'job-1',
  providerUserId: 'sb-1',
  mediaKeys: ['media/a.jpg'],
  petIds: ['pet-1'],
  reviewPhotoUrls: ['https://cdn.test/a.jpg'],
};

const setup = () => {
  const deps = {
    deleteMediaObject: jest.fn().mockResolvedValue(undefined),
    deletePetPhotos: jest.fn().mockResolvedValue(undefined),
    deleteReviewPhoto: jest.fn().mockResolvedValue(undefined),
    getProviderEmail: jest.fn().mockResolvedValue('owner@example.test'),
    deleteProviderUser: jest.fn().mockResolvedValue(undefined),
    findActiveUserIdByEmail: jest.fn().mockResolvedValue(undefined),
  };
  return { deps, purger: createAccountPurger(deps) };
};

describe('Account purger', () => {
  it('removes every file and the sign-in identity', async () => {
    const { deps, purger } = setup();
    await purger.purge(job);
    expect(deps.deleteMediaObject).toHaveBeenCalledWith('media/a.jpg');
    expect(deps.deletePetPhotos).toHaveBeenCalledWith('pet-1');
    expect(deps.deleteReviewPhoto).toHaveBeenCalledWith(
      'https://cdn.test/a.jpg',
    );
    expect(deps.deleteProviderUser).toHaveBeenCalledWith('sb-1');
  });

  it('still removes the sign-in identity when a file fails, then reports it', async () => {
    const { deps, purger } = setup();
    deps.deleteMediaObject.mockRejectedValue(new Error('storage down'));
    await expect(purger.purge(job)).rejects.toThrow();
    expect(deps.deleteProviderUser).toHaveBeenCalledWith('sb-1');
  });

  it('keeps an identity that a new account registered since then uses', async () => {
    const { deps, purger } = setup();
    deps.findActiveUserIdByEmail.mockResolvedValue('new-user');
    await purger.purge(job);
    expect(deps.deleteProviderUser).not.toHaveBeenCalled();
  });

  it('treats an identity that is already gone as done', async () => {
    const { deps, purger } = setup();
    deps.getProviderEmail.mockResolvedValue(undefined);
    await purger.purge(job);
    expect(deps.deleteProviderUser).not.toHaveBeenCalled();
  });
});
