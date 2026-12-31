import { readFileSync } from 'node:fs';
import path from 'node:path';

import { createVetService } from '../src/services/vets/vet-service';

type Row = {
  id: string;
  name: string;
  city: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  readyForMap: boolean;
};

const readRows = (file: string): Row[] =>
  JSON.parse(
    readFileSync(path.resolve(__dirname, '../prisma/data', file), 'utf8'),
  ).clinics;

const clinics = readRows('day2_vet_seed_candidates.json');
const overlay = readRows('day3_vet_geo_pilot.json');

const NEW_CITIES = [
  'Cần Thơ',
  'Biên Hòa',
  'Huế',
  'Nha Trang',
  'Thủ Dầu Một',
  'Vũng Tàu',
  'Buôn Ma Thuột',
  'Đà Lạt',
];

describe('vet seed data', () => {
  it('has unique ids and a name, city and address on every clinic', () => {
    expect(new Set(clinics.map(({ id }) => id)).size).toBe(clinics.length);
    expect(
      clinics.filter(({ name, city, address }) => !name || !city || !address),
    ).toEqual([]);
  });

  it('has no pet shop listed under the source website name', () => {
    expect(
      clinics.filter(({ name }) => /longkhanhpets/i.test(name)),
    ).toEqual([]);
  });

  it('puts every mapped clinic inside Vietnam', () => {
    const outside = [...clinics, ...overlay]
      .filter(({ readyForMap }) => readyForMap)
      .filter(
        ({ latitude, longitude }) =>
          !(
            Number(latitude) > 8 &&
            Number(latitude) < 23.5 &&
            Number(longitude) > 102 &&
            Number(longitude) < 110
          ),
      );
    expect(outside).toEqual([]);
  });

  it('only overlays clinics that exist', () => {
    const ids = new Set(clinics.map(({ id }) => id));
    expect(overlay.filter(({ id }) => !ids.has(id))).toEqual([]);
  });

  it.each(NEW_CITIES)('finds clinics when searching for %s', async (city) => {
    const result = await createVetService().search({ q: city });
    expect(result.items.some((clinic) => clinic.city === city)).toBe(true);
  });

  it('leaves the district out of the summary when it is unknown', async () => {
    const result = await createVetService().search({ q: 'Nha Trang' });
    expect(result.items[0]?.summary).toBe(
      'Phòng khám được đưa vào danh sách ưu tiên tại Nha Trang.',
    );
  });
});
