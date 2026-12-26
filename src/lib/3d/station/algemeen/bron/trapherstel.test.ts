import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { maakProjectie, maakTerugprojectie } from '../../../spoor/wereld';
import { herstelPaden, zonderLosseHellingen } from './trapherstel';

const station = { lat: 52, lng: 4 };
const [naar, terug] = [maakProjectie(station), maakTerugprojectie(station)];
const punt = (x: number, z: number, niveau: number): [number, number, number] => {
  const { lat, lng } = terug([x, z]);
  return [lat, lng, niveau];
};
/** Een perron van tien bij honderd meter, met een trap vanuit een tunnel eronder. */
const kaart = (lengte: number, breed = 10): Plattegrond => ({
  station, perronniveau: 0, sporen: [], trappen: [], opgangen: [], kappen: [], nummers: [],
  perrons: [{ soort: 'trein', hoogte: 0, vlak: [[0, 0], [100, 0], [100, breed], [0, breed]].map(([x, z]) => punt(x!, z!, 0).slice(0, 2)) }],
  paden: [{ soort: 'trap', punten: [punt(50 - lengte, breed / 2, -1), punt(50, breed / 2, 0)] }],
} as unknown as Plattegrond);
const lengteVan = (plattegrond: Plattegrond) => {
  const [a, b] = plattegrond.paden![0]!.punten.map(([lat, lng]) => naar([lat, lng]));
  return Math.hypot(b![0] - a![0], b![1] - a![1]);
};

test('een te korte trap begint op dezelfde plek en loopt verder door over het perron', () => {
  const { plattegrond, verlengd } = herstelPaden(kaart(6), naar);
  expect(lengteVan(plattegrond)).toBeCloseTo(7.02 * 1.8, 1);
  expect(verlengd[0]![0]).toBeCloseTo(44, 1);
});

test('een trap die klopt blijft zoals hij was, en op een te smal perron ook', () => {
  expect(herstelPaden(kaart(13), naar).verlengd).toEqual([]);
  expect(herstelPaden(kaart(6, 3), naar).verlengd).toEqual([]);
  expect(lengteVan(herstelPaden(kaart(6, 3), naar).plattegrond)).toBeCloseTo(6, 1);
});

test('een schuin pad dat halverwege ophoudt gaat weg, met wat eraan vastzit', () => {
  const [a, b, c, d] = [punt(0, 0, -1), punt(5, 0, -0.8), punt(9, 0, -0.6), punt(-9, 0, -1)];
  const gang = { soort: 'pad' as const, punten: [d, a] };
  expect(zonderLosseHellingen([gang, { soort: 'pad', punten: [a, b] }, { soort: 'pad', punten: [b, c] }])).toEqual([gang]);
  const heel = [gang, { soort: 'pad' as const, punten: [a, b] }, { soort: 'pad' as const, punten: [b, punt(9, 0, 0)] }];
  expect(zonderLosseHellingen(heel)).toEqual(heel);
});
