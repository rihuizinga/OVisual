import { expect, test } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import type { Kaartpunt } from '@/lib/wegen/wegdelen';
import { inBuurt, maakKaartstukken } from './kaartstukken';

const MIDDEN = { lat: 52, lng: 4.36 };
/** Een vierkantje dat zoveel graden ten noorden en oosten van het station begint. */
const vlak = (noord: number, oost: number): Kaartpunt[][] => {
  const [lat, lng] = [MIDDEN.lat + noord, MIDDEN.lng + oost];
  return [[[lat, lng], [lat + 0.0001, lng], [lat + 0.0001, lng + 0.0001], [lat, lng + 0.0001], [lat, lng]]];
};
const weg = { hoogte: 0, functie: null, oppervlak: null, verharding: null };
const GROND = {
  terrein: [
    { ...weg, laag: 'pand', randen: vlak(0, 0) },
    { ...weg, laag: 'pand', functie: 'overkapping', randen: vlak(0, 0) },
    { ...weg, laag: 'water', randen: vlak(0, 0) },
    { ...weg, laag: 'weg', functie: 'spoorbaan', randen: vlak(0, 0) },
  ],
  wegdelen: [
    { ...weg, soort: 'voetgebied', hoogte: 1, randen: vlak(0, 0) },
    { ...weg, soort: 'fietspad', randen: vlak(0.002, 0) },
  ],
} as Grond;

test('water ligt onderop, dan de wegen met bruggen als laatste, en gebouwen bovenop; een overkapping telt niet mee', () => {
  expect(maakKaartstukken(GROND, MIDDEN).map(({ soort }) => soort)).toEqual(['water', 'spoor', 'fietspad', 'stoep', 'gebouw']);
});

test('noord ligt aan de kant van een kleinere z, en ver weg wordt niet getekend', () => {
  const stukken = maakKaartstukken(GROND, MIDDEN);
  const fietspad = stukken.find(({ soort }) => soort === 'fietspad')!;
  expect(fietspad.vak[3]).toBeLessThan(-200);
  expect(inBuurt(stukken, 0, 0, 100)).not.toContain(fietspad);
  expect(inBuurt(stukken, 0, -220, 100)).toEqual([fietspad]);
});
