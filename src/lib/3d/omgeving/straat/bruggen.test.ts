import { expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { zetBrugfietsen } from '../spullen/straatfietsen';
import { boogOnder } from './bruggen';
import { zoekBrugranden } from './kaart/brugranden';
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
