import {
  createHealthRecordService,
  type HealthRecord,
  type HealthRecordStore,
} from '../src/services/health/health-record-service';
import { type PetRecord } from '../src/services/pets/pet-service';

const clinic = { id: 'dn-071', name: 'Pet Health' };

const createStore = (): HealthRecordStore & { saved: HealthRecord[] } => {
  const saved: HealthRecord[] = [];
  return {
    saved,
    listByPet: async (_petId, { limit }) => ({
      items: saved,
      total: saved.length,
      limit,
    }),
    findById: async (id) => saved.find((record) => record.id === id),
    findClinic: async (id) => (id === clinic.id ? clinic : undefined),
    save: async (record) => {
      saved.push(record);
    },
  };
};

const createService = (store: HealthRecordStore) =>
  createHealthRecordService({
    petReader: { get: async (_, id) => ({ id }) as PetRecord },
    store,
  });

const event = { type: 'vaccination', date: '2026-12-24' };

describe('clinic of a health event', () => {
  it('accepts an id from the clinic list and returns the clinic name', async () => {
    const record = await createService(createStore()).create('user', 'pet', {
      ...event,
      vetId: ' dn-071 ',
    });

    expect(record).toMatchObject({ vetId: 'dn-071', vetName: 'Pet Health' });
  });

  it.each(['Pet Health', '11111111-1111-4111-8111-111111111111'])(
    'answers 400 and saves nothing for the unknown clinic "%s"',
    async (vetId) => {
      const store = createStore();

      await expect(
        createService(store).create('user', 'pet', { ...event, vetId }),
      ).rejects.toMatchObject({ statusCode: 400, field: 'vetId' });
      expect(store.saved).toHaveLength(0);
    },
  );

  it('keeps, changes and clears the clinic on update', async () => {
    const service = createService(createStore());
    const created = await service.create('user', 'pet', {
      ...event,
      vetId: clinic.id,
    });

    const kept = await service.update('user', 'pet', created.id, {
      note: 'Khỏe',
    });
    expect(kept).toMatchObject({ vetId: 'dn-071', vetName: 'Pet Health' });

    const cleared = await service.update('user', 'pet', created.id, {
      vetId: '',
    });
    expect(cleared.vetId).toBeUndefined();
    expect(cleared.vetName).toBeUndefined();
  });
});
