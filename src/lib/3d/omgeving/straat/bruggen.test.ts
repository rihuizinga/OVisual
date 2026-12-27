import { expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { zetBrugfietsen } from '../spullen/straatfietsen';
import { boogOnder } from './bruggen';
import { ruimeBruggen, zoekBrugranden } from './kaart/brugranden';
import { zoekLeuningen, zoekPijlers } from './kaart/leuningen';
import { maakZoeker } from './kaart/zoekGrond';
import { PEILHOOGTE, type Gronddeel } from './typen';

const vlak = (x1: number, z1: number, x2: number, z2: number): Punt[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
/** Een gracht van noord naar zuid, met een brug van twee stukken eroverheen die op de kades doorloopt. */
const DELEN: Gronddeel[] = [
  { soort: 'stoeptegel', peil: 'hoog', ringen: [vlak(-20, -30, 0, 30)] },
  { soort: 'water', peil: 'water', ringen: [vlak(0, -30, 10, 30)] },
  { soort: 'stoeptegel', peil: 'hoog', ringen: [vlak(10, -30, 30, 30)] },
  { soort: 'klinkerKeper', peil: 'laag', brug: true, ringen: [vlak(-2, -3, 12, 0)] },
  { soort: 'stoeptegel', peil: 'hoog', brug: true, ringen: [vlak(-2, 0, 12, 4)] },
];
const randen = zoekBrugranden(DELEN, maakZoeker(DELEN));

test('een brug heeft alleen een leuning waar water naast ligt, van oever tot oever', () => {
  expect(randen).toHaveLength(2);
  for (const { a, b } of randen) {
    expect(Math.abs(b[0] - a[0])).toBeGreaterThan(9.2);
    expect(Math.abs(b[0] - a[0])).toBeLessThan(10.8);
  }
  expect(randen.map(({ a }) => a[1]).sort((p, q) => p - q)).toEqual([-3, 4]);
});

test('onder de boog kun je door, en bij de oever staat hij in het water', () => {
  expect(boogOnder(5, 10, -1.6)).toBeCloseTo(-0.38, 5);
  expect(boogOnder(0, 10, -1.6)).toBeLessThan(PEILHOOGTE.water);
});

test('fietsen staan op de brug en niet door elkaar', () => {
  const fietsen = zetBrugfietsen(randen);
  expect(fietsen.length).toBeGreaterThan(0);
  for (const { x, z } of fietsen) {
    expect(z).toBeGreaterThan(-3);
    expect(z).toBeLessThan(4);
    expect(fietsen.filter((ander) => Math.hypot(ander.x - x, ander.z - z) < 1.9)).toHaveLength(1);
  }
});

test('een leuning loopt over het stenen landhoofd door tot op de straat', () => {
  // De boog is 4 meter breed; aan weerszijden steekt het landhoofd 3 meter de gracht in.
  const delen: Gronddeel[] = [
    { soort: 'stoeptegel', peil: 'hoog', ringen: [[[-20, -30], [0, -30], [0, -2.1], [3, -2.1], [3, 2.1], [0, 2.1], [0, 30], [-20, 30]]] },
    { soort: 'stoeptegel', peil: 'hoog', ringen: [[[30, -30], [10, -30], [10, -2.1], [7, -2.1], [7, 2.1], [10, 2.1], [10, 30], [30, 30]]] },
    { soort: 'water', peil: 'water', ringen: [vlak(0, -30, 10, -2.1)] },
    { soort: 'water', peil: 'water', ringen: [vlak(0, 2.1, 10, 30)] },
    { soort: 'water', peil: 'water', ringen: [vlak(3, -2.1, 7, 2.1)] },
    { soort: 'klinkerKeper', peil: 'laag', brug: true, ringen: [vlak(3, -2, 7, 2)] },
  ];
  const zoek = maakZoeker(delen);
  const boog = zoekBrugranden(delen, zoek);
  const hek = zoekLeuningen(boog, zoek);
  for (const kant of [-1, 1]) {
    const x = hek.filter(({ a }) => Math.sign(a[1]) === kant).flatMap(({ a, b }) => [a[0], b[0]]);
    expect(Math.min(...x)).toBeLessThan(0);
    expect(Math.min(...x)).toBeGreaterThan(-0.8);
    expect(Math.max(...x)).toBeGreaterThan(10);
    expect(Math.max(...x)).toBeLessThan(10.8);
  }
  // Alles loopt dezelfde kant op als de boog: het water ligt rechts.
  for (const { a, b } of hek) expect(Math.sign(b[0] - a[0])).toBe(Math.sign(a[1]));
});

test('op een smalle voetbrug staan geen fietsen in de weg', () => {
  const smal: Gronddeel[] = [...DELEN.slice(0, 3), { soort: 'stoeptegel', peil: 'hoog', brug: true, ringen: [vlak(-2, 0, 12, 2.3)] }];
  const kanten = zoekBrugranden(smal, maakZoeker(smal));
  expect(kanten).toHaveLength(2);
  expect(ruimeBruggen(kanten)).toEqual([]);
  expect(ruimeBruggen(randen)).toHaveLength(2);
});

test('tussen twee bogen van dezelfde brug zit geen gat in het hek', () => {
  const [een, twee] = [{ a: [0, 0] as Punt, b: [4, 0] as Punt, water: -1.6 }, { a: [4.8, 0.1] as Punt, b: [9, 0.1] as Punt, water: -1.6 }];
  expect(zoekPijlers([een, twee])).toEqual([{ a: [4, 0], b: [4.8, 0.1], water: -1.6 }]);
  // De pijler staat tot in het water, zonder opening.
  for (const s of [0, 0.4, 0.8]) expect(boogOnder(s, 0.8, -1.6)).toBeLessThan(-1.6);
  expect(zoekPijlers(randen)).toEqual([]);
});
