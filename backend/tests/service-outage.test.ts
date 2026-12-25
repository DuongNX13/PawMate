import { Prisma } from '@prisma/client';
import { createServer } from 'node:http';
import { type AddressInfo } from 'node:net';

import { buildApp } from '../src/app';
import { loadEnv } from '../src/config/env';
import { createSupabaseAdminClient } from '../src/infrastructure/supabase-admin-client';
import { type AuthService } from '../src/services/auth/auth-service';
import { type PetService } from '../src/services/pets/pet-service';

const headers = { authorization: 'Bearer token' };
const authService = {
  verifyAccessToken: async () => ({ userId: 'user' }),
} as unknown as AuthService;

const listPets = async (error?: Error) => {
  const list = jest.fn();
  const petService = {
    list: error ? list.mockRejectedValue(error) : list.mockResolvedValue([]),
  } as unknown as PetService;
  const app = buildApp({ logger: false }, { authService, petService });
  const response = await app.inject({ method: 'GET', url: '/pets', headers });
  await app.close();
  return response;
};

const known = (code: string, message = 'db') =>
  new Prisma.PrismaClientKnownRequestError(message, {
    code,
    clientVersion: 'test',
  });

describe('Outages of the services behind the API', () => {
  it.each([
    known('P1001'),
    known('P1017'),
    known('P2024'),
    known('P2028', 'Unable to start a transaction in the given time.'),
    new Prisma.PrismaClientInitializationError('db', 'test'),
  ])('answers 503 with a retry time when the database is away: %s', async (error) => {
    const response = await listPets(error);

    expect(response.statusCode).toBe(503);
    expect(response.headers['retry-after']).toBeDefined();
    expect(response.json()).toMatchObject({ error: { code: 'SYS_002' } });
  });

  it('keeps 500 for a query that is wrong', async () => {
    expect((await listPets(known('P2003'))).statusCode).toBe(500);
  });

  it('keeps 500 for a transaction that ran too long', async () => {
    const slow = known('P2028', 'Transaction already closed: it expired.');

    expect((await listPets(slow)).statusCode).toBe(500);
  });

  it('tells the phone and every proxy not to keep personal answers', async () => {
    const personal = await listPets();
    const app = buildApp({ logger: false }, { authService });
    const login = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {},
    });
    const open = await app.inject({ method: 'GET', url: '/health' });
    await app.close();

    expect(personal.headers['cache-control']).toBe('no-store');
    expect(login.headers['cache-control']).toBe('no-store');
    expect(open.headers['cache-control']).toBeUndefined();
  });

  it('gives up on photo storage that never answers', async () => {
    const silent = createServer(() => undefined);
    await new Promise<void>((resolve) => {
      silent.listen(0, '127.0.0.1', resolve);
    });
    const { port } = silent.address() as AddressInfo;
    const client = createSupabaseAdminClient(
      {
        ...loadEnv(),
        supabaseUrl: `http://127.0.0.1:${port}`,
        supabaseServiceRoleKey: 'test',
      },
      50,
    );

    const { error } = await client!.storage
      .from('pet-photos')
      .upload('a.png', Buffer.from('a'));
    silent.closeAllConnections();
    silent.close();

    expect(error).not.toBeNull();
  }, 5_000);
});
