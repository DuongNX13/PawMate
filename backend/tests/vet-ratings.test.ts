import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { type PrismaClient } from '@prisma/client';

import { PrismaVetNearbyStore } from '../src/repositories/prisma-vet-nearby-store';
import {
  createVetService,
  type VetClinic,
  type VetNearbyStore,
} from '../src/services/vets/vet-service';

const clinic = (id: string, overrides: Partial<VetClinic> = {}): VetClinic => ({
  id,
  name: id,
  city: 'Hà Nội',
  district: 'Tây Hồ',
  address: '1 Đường Thử',
  phone: '0240000000',
  latitude: null,
  longitude: null,
  website: null,
  is24h: null,
  openHours: [],
  services: [],
  photoUrls: [],
  averageRating: 4.6,
  reviewCount: 42,
  sourceUrl: '',
  sourceList: '',
  sourceRank: 1,
  priorityTier: 'high',
  selectionReason: '',
  enrichmentStatus: '',
  readyForMap: false,
  ...overrides,
});

const seedData = { clinics: [clinic('vet-a'), clinic('vet-b')] };

const storeWith = (
  listRatings: VetNearbyStore['listRatings'],
): VetNearbyStore => ({
  listNearby: () => Promise.resolve([]),
  listRatings,
});

describe('vet ratings come from PawMate reviews', () => {
  const nearbyStore = storeWith(() =>
    Promise.resolve([{ id: 'vet-b', averageRating: 3.5, reviewCount: 2 }]),
  );

  it('shows review ratings in search and drops the ones from the file', async () => {
    const result = await createVetService({ seedData, nearbyStore }).search({
      sort: 'rating-desc',
    });

    expect(
      result.items.map((v) => [v.id, v.averageRating, v.reviewCount]),
    ).toEqual([
      ['vet-b', 3.5, 2],
      ['vet-a', undefined, 0],
    ]);
  });

  it('filters by the review rating', async () => {
    const result = await createVetService({ seedData, nearbyStore }).search({
      minRating: 4,
    });

    expect(result.items).toEqual([]);
  });

  it('shows the review rating on the clinic page', async () => {
    const service = createVetService({ seedData, nearbyStore });

    expect(await service.get('vet-b')).toMatchObject({
      averageRating: 3.5,
      reviewCount: 2,
    });
    expect((await service.get('vet-a')).averageRating).toBeUndefined();
  });

  it('reads ratings again on every request', async () => {
    const listRatings = jest
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { id: 'vet-a', averageRating: 5, reviewCount: 1 },
      ]);
    const service = createVetService({
      seedData,
      nearbyStore: storeWith(listRatings),
    });

    expect((await service.get('vet-a')).reviewCount).toBe(0);
    expect((await service.get('vet-a')).reviewCount).toBe(1);
  });

  it('keeps the clinic list up without ratings when the database fails', async () => {
    const error = new Error('db down');
    const onRatingsError = jest.fn();
    const service = createVetService({
      seedData,
      nearbyStore: storeWith(() => Promise.reject(error)),
      onRatingsError,
    });

    const result = await service.search({});

    expect(result.total).toBe(2);
    expect(result.items.every((v) => v.averageRating === undefined)).toBe(true);
    expect(onRatingsError).toHaveBeenCalledWith(error);
  });

  it('maps database rows to numbers', async () => {
    const query = jest
      .fn()
      .mockResolvedValue([
        { id: 'vet-a', averageRating: '4.50', reviewCount: 2 },
      ]);
    const store = new PrismaVetNearbyStore({
      $queryRawUnsafe: query,
    } as unknown as PrismaClient);

    expect(await store.listRatings()).toEqual([
      { id: 'vet-a', averageRating: 4.5, reviewCount: 2 },
    ]);
  });

  it('ships no ratings in the clinic files', async () => {
    const files = ['day2_vet_seed_candidates.json', 'day3_vet_geo_pilot.json'];
    const rated = await Promise.all(
      files.map(async (name) => {
        const raw = await readFile(
          path.resolve(__dirname, '..', 'prisma', 'data', name),
          'utf8',
        );
        const { clinics } = JSON.parse(raw) as { clinics: VetClinic[] };
        return clinics.filter((v) => v.averageRating ?? v.reviewCount);
      }),
    );

    expect(rated.flat()).toEqual([]);
  });
});
