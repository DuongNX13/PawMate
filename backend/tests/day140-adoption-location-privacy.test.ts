import { type PrismaClient } from '@prisma/client';

import { PrismaAdoptionRepository } from '../src/features/adoption/persistence/prisma-adoption-repository';
import { ADOPTER_USER_ID } from './helpers/adoption-fixtures';

// D140-T02: adoption_listings.latitude/longitude is exact GPS (DEC-04).
// Distance shown, filtered and encoded in the cursor must be measured from
// the 0.003° privacy cell, never from the exact listing point, otherwise
// three queries from different origins trilaterate the poster's location.
const sqlText = (call: unknown[]) => {
  const sql = call[0] as { strings?: string[]; sql?: string };
  return sql.sql ?? sql.strings?.join('?') ?? '';
};

describe('Day 140 adoption location privacy', () => {
  it('measures distance from the privacy cell, not the exact listing point', async () => {
    const queryRaw = jest.fn().mockResolvedValue([]);
    const repository = new PrismaAdoptionRepository({
      $queryRaw: queryRaw,
      adoptionListing: { findMany: jest.fn().mockResolvedValue([]) },
    } as unknown as PrismaClient);

    await repository.listListings({
      viewerUserId: ADOPTER_USER_ID,
      sort: 'distance',
      latitude: 10.776,
      longitude: 106.7,
      distanceKm: 5,
      limit: 10,
    });

    const text = sqlText(queryRaw.mock.calls[0]);
    expect(text).not.toMatch(/RADIANS\(l\.latitude/);
    expect(text).not.toMatch(/RADIANS\(l\.longitude/);
    expect(text).toMatch(/FLOOR\(l\.latitude::double precision \//);
    expect(text).toMatch(/FLOOR\(l\.longitude::double precision \//);
  });
});
