import { type SupabaseClient } from '@supabase/supabase-js';

import {
  createAccountDeletionGateway,
  createProviderIdentityAdmin,
} from '../src/integrations/supabase-account-deletion-gateway';
import {
  createPetPhotoRemover,
  createReviewPhotoRemover,
} from '../src/infrastructure/account-photo-removal';
import { buildTestConfig } from './helpers/rescue-read-fixtures';

const EMAIL = 'owner@example.test';
const config = {
  ...buildTestConfig(),
  supabaseUrl: 'https://project.supabase.test',
};

const authClient = () => ({
  signInWithOtp: jest.fn().mockResolvedValue({ error: null }),
  verifyOtp: jest.fn().mockResolvedValue({
    error: null,
    data: { user: { id: 'sb-1', email: 'Owner@Example.test' } },
  }),
});

describe('Account deletion code gateway', () => {
  it('sends a code without ever creating an identity', async () => {
    const client = authClient();
    await createAccountDeletionGateway(config, client as never)!.sendCode({
      email: EMAIL,
    });
    expect(client.signInWithOtp).toHaveBeenCalledWith({
      email: EMAIL,
      options: { shouldCreateUser: false },
    });
  });

  it('returns the verified identity', async () => {
    const client = authClient();
    const gateway = createAccountDeletionGateway(config, client as never)!;
    await expect(
      gateway.verifyCode({ email: EMAIL, token: '123456' }),
    ).resolves.toEqual({ email: EMAIL, providerUserId: 'sb-1' });
    expect(client.verifyOtp).toHaveBeenCalledWith({
      email: EMAIL,
      token: '123456',
      type: 'email',
    });
  });

  it.each([
    [{ message: 'Token has expired or is invalid', status: 403 }, 'AUTH_017'],
    [{ message: 'bad token', status: 400 }, 'AUTH_015'],
    [{ message: 'boom', status: 500 }, 'AUTH_014'],
  ])('maps provider error %j to %s', async (error, code) => {
    const client = authClient();
    client.verifyOtp.mockResolvedValue({ error, data: { user: null } });
    const gateway = createAccountDeletionGateway(config, client as never)!;
    await expect(
      gateway.verifyCode({ email: EMAIL, token: '1' }),
    ).rejects.toMatchObject({ code });
  });
});

describe('Provider identity admin', () => {
  const admin = (error: object | null) => ({
    auth: {
      admin: {
        getUserById: jest.fn().mockResolvedValue({
          data: { user: error ? null : { email: 'Owner@Example.test' } },
          error,
        }),
        deleteUser: jest.fn().mockResolvedValue({ error }),
      },
    },
  });

  it('reads the email and deletes the identity', async () => {
    const client = admin(null);
    const identity = createProviderIdentityAdmin(client as never);
    await expect(identity.getProviderEmail('sb-1')).resolves.toBe(EMAIL);
    await identity.deleteProviderUser('sb-1');
    expect(client.auth.admin.deleteUser).toHaveBeenCalledWith('sb-1');
  });

  it('treats a missing identity as gone but reports other errors', async () => {
    const gone = createProviderIdentityAdmin(admin({ status: 404 }) as never);
    await expect(gone.getProviderEmail('sb-1')).resolves.toBeUndefined();
    await expect(gone.deleteProviderUser('sb-1')).resolves.toBeUndefined();
    const down = createProviderIdentityAdmin(admin({ status: 500 }) as never);
    await expect(down.getProviderEmail('sb-1')).rejects.toThrow();
    await expect(down.deleteProviderUser('sb-1')).rejects.toThrow();
  });
});

describe('Photo removal', () => {
  const storage = (names: string[] = []) => {
    const list = jest
      .fn()
      .mockResolvedValueOnce({
        data: names.map((name) => ({ name })),
        error: null,
      })
      .mockResolvedValue({ data: [], error: null });
    const remove = jest.fn().mockResolvedValue({ error: null });
    const from = jest.fn(() => ({ list, remove }));
    return {
      from,
      list,
      remove,
      client: { storage: { from } } as unknown as SupabaseClient,
    };
  };

  it('removes every photo of a pet', async () => {
    const { client, remove, from } = storage(['a.jpg', 'b.png']);
    await createPetPhotoRemover(config, client)('pet-1');
    expect(from).toHaveBeenCalledWith('pet-photos');
    expect(remove).toHaveBeenCalledWith(['pet-1/a.jpg', 'pet-1/b.png']);
  });

  it('removes a review photo from its own bucket', async () => {
    const { client, remove, from } = storage();
    await createReviewPhotoRemover(
      config,
      client,
    )(
      'https://project.supabase.test/storage/v1/object/public/review-photos/vet/folder/a.jpg',
    );
    expect(from).toHaveBeenCalledWith('review-photos');
    expect(remove).toHaveBeenCalledWith(['vet/folder/a.jpg']);
  });

  it.each([
    'https://evil.test/storage/v1/object/public/review-photos/v/f/a.jpg',
    'https://project.supabase.test/storage/v1/object/public/pet-photos/p/a.jpg',
    'https://project.supabase.test/storage/v1/object/public/review-photos/..%2Fpet-photos/a.jpg',
    'not a url',
  ])('ignores an address outside the review bucket: %s', async (url) => {
    const { client, remove } = storage();
    await createReviewPhotoRemover(config, client)(url);
    expect(remove).not.toHaveBeenCalled();
  });

  it('reports a storage error so the job is retried', async () => {
    const { client, remove } = storage(['a.jpg']);
    remove.mockResolvedValue({ error: { message: 'down' } });
    await expect(
      createPetPhotoRemover(config, client)('pet-1'),
    ).rejects.toThrow();
  });
});
