import { expect, test } from 'vitest';
import type { Haltevertrek } from '@/services/ov/types';
import { komendeTrams } from './tekenHangbord';

const nu = Date.parse('2027-07-15T11:42:00Z');
const rit = (deel: Partial<Haltevertrek>) => ({
  soort: 'tram', lijn: '1', gepland: '2027-07-15T11:47:00Z', verwacht: '2027-07-15T11:49:00Z', live: true, vervalt: false, ...deel,
}) as Haltevertrek;

test('alleen trams die nog komen, op volgorde; onbekend blijft onbekend', () => {
  const later = rit({ lijn: '19', verwacht: '2027-07-15T11:55:00Z' });
  const weg = rit({ verwacht: '2027-07-15T11:40:00Z' });
  expect(komendeTrams([later, rit({ soort: 'bus' }), weg, rit({})], nu)?.map(({ lijn }) => lijn)).toEqual(['1', '19']);
  expect(komendeTrams(null, nu)).toBeNull();
});
