import { createVetService } from '../src/services/vets/vet-service';

describe('clinic search typed without accents', () => {
  const vets = createVetService();

  it.each([
    ['đà nẵng', 'da nang'],
    ['Đống Đa', 'dong da'],
  ])('finds the same clinics for "%s" and "%s"', async (accented, plain) => {
    const withAccents = await vets.search({ q: accented, limit: 50 });
    const withoutAccents = await vets.search({ q: plain, limit: 50 });

    expect(withAccents.total).toBeGreaterThan(0);
    expect(withoutAccents.items.map((item) => item.id)).toEqual(
      withAccents.items.map((item) => item.id),
    );
  });

  it('matches the city filter without accents', async () => {
    const result = await vets.search({ city: 'Da Nang', limit: 50 });

    expect(result.total).toBeGreaterThan(0);
  });
});
