import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { isOndergronds, onderlaag, straatlaag } from './lagen';

const plek = { lat: 52, lng: 4 };
const delft: Plattegrond = {
  station: plek,
  sporen: [{ soort: 'trein', hoogte: -3, lijn: [] }, { soort: 'tram', hoogte: 0, lijn: [] }],
  perrons: [{ soort: 'trein', hoogte: -2, vlak: [] }],
  trappen: [{ hoogte: -2, vlak: [] }, { hoogte: 0, vlak: [] }],
  opgangen: [],
  kappen: [],
  nummers: [{ soort: 'trein', nummer: '1', plek }, { soort: 'tram', nummer: 'A', plek }],
};

test('splitst een ondergronds station in straat en perronlaag', () => {
  expect(isOndergronds(delft)).toBe(true);
  expect(straatlaag(delft).sporen.map(({ soort }) => soort)).toEqual(['tram']);
  expect(straatlaag(delft).nummers.map(({ nummer }) => nummer)).toEqual(['A']);
  expect(onderlaag(delft).perrons).toEqual([{ soort: 'trein', hoogte: 0, vlak: [] }]);
  expect(onderlaag(delft).trappen).toHaveLength(1);
});
