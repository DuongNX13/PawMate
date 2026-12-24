import { randomUUID } from 'node:crypto';

import { PrismaClient } from '@prisma/client';

import { PrismaHealthRecordStore } from '../src/repositories/prisma-health-record-store';
import { createHealthRecordService } from '../src/services/health/health-record-service';
import { type PetRecord } from '../src/services/pets/pet-service';

const enabled = process.env.PAWMATE_ACCOUNT_DB_INTEGRATION === '1';
const describeDatabase = enabled ? describe : describe.skip;
const databaseUrl =
  process.env.PAWMATE_ACCOUNT_TEST_DATABASE_URL ??
  'postgresql://pawmate:pawmate@localhost:5432/pawmate';

if (
  enabled &&
  !['localhost', '127.0.0.1', '::1'].includes(new URL(databaseUrl).hostname)
) {
  throw new Error('Health record tests change data: local database only.');
}

describeDatabase('Health records on PostgreSQL', () => {
  jest.setTimeout(30_000);
  const clinicId = `test-${randomUUID()}`;
  let prisma: PrismaClient;
  let userId: string;
  let petId: string;
  let service: ReturnType<typeof createHealthRecordService>;

  beforeAll(async () => {
    prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
    service = createHealthRecordService({
      petReader: { get: async (_, id) => ({ id }) as PetRecord },
      store: new PrismaHealthRecordStore(prisma),
    });
    const user = await prisma.user.create({
      data: {
        email: `health-${randomUUID()}@pawmate.test`,
        emailVerified: true,
        pets: {
          create: { name: 'Bong', species: 'dog', gender: 'male', breed: 'Ta' },
        },
      },
      include: { pets: true },
    });
    userId = user.id;
    petId = user.pets[0]!.id;
    await prisma.$executeRaw`
      INSERT INTO public.vets (id, external_id, name, address, location, updated_at)
      VALUES (${randomUUID()}::uuid, ${clinicId}, 'Pet Health', '1 Test',
        ST_SetSRID(ST_MakePoint(108.2, 16.05), 4326)::geography, now())
    `;
  });

  afterAll(async () => {
    await prisma.healthRecord.deleteMany({ where: { petId } });
    await prisma.vet.deleteMany({ where: { externalId: clinicId } });
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it('stores the clinic picked from the list and reads its name back', async () => {
    const created = await service.create(userId, petId, {
      type: 'vaccination',
      date: '2026-12-24',
      vetId: clinicId,
    });
    const updated = await service.update(userId, petId, created.id, {
      note: 'Khỏe',
    });

    const { items } = await service.list(userId, petId);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ vetId: clinicId, vetName: 'Pet Health' });
    expect(updated.vetName).toBe('Pet Health');
  });

  it('answers 400 for a clinic that is not in the database', async () => {
    await expect(
      service.create(userId, petId, {
        type: 'vaccination',
        date: '2026-12-24',
        vetId: randomUUID(),
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
