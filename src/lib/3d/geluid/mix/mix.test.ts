import { expect, test } from 'vitest';
import { dichtstbij, doppler, plaats, type Oor } from './plaatsing';
import { kiesStemmen } from './stemmen';
import { AKOESTIEK, galmGolf } from './ruimte';

const oor: Oor = { plek: { x: 0, y: 0, z: 0 }, hoek: 0 };
const op = (x: number, z: number) => ({ x, y: 1.6, z });
const bereik = { dichtbij: 2, ver: 50 };

test('links en rechts draaien mee met je blik', () => {
  expect(plaats(oor, op(10, 0), bereik).pan).toBeGreaterThan(0.7);
  expect(plaats(oor, op(-10, 0), bereik).pan).toBeLessThan(-0.7);
  // Kijk je naar het oosten, dan is het zuiden rechts.
  const oost = { ...oor, hoek: Math.PI / 2 };
  expect(plaats(oost, op(0, 10), bereik).pan).toBeGreaterThan(0.7);
  expect(plaats(oost, op(10, 0), bereik).pan).toBeCloseTo(0);
});

test('verder is zachter en doffer, buiten bereik is het stil', () => {
  const reeks = [0, 2, 5, 20, 40, 49.9].map((z) => plaats(oor, op(0, -z), bereik));
  for (let i = 1; i < reeks.length; i++) {
    expect(reeks[i]!.volume).toBeLessThanOrEqual(reeks[i - 1]!.volume);
    expect(reeks[i]!.helderHz).toBeLessThanOrEqual(reeks[i - 1]!.helderHz);
  }
  expect(reeks[0]!.volume).toBe(1);
  expect(reeks.at(-1)!.volume).toBeLessThan(0.002);
  expect(plaats(oor, op(0, 60), bereik).volume).toBe(0);
  expect(plaats(oor, op(0, 10), bereik).helderHz).toBeLessThan(plaats(oor, op(0, -10), bereik).helderHz);
});

test('kapotte plekken geven stilte, geen NaN', () => {
  for (const plek of [op(NaN, 0), op(0, Infinity)]) expect(plaats(oor, plek, bereik)).toMatchObject({ volume: 0, pan: 0 });
  expect(Number.isFinite(plaats({ ...oor, hoek: NaN }, op(3, 3), bereik).pan)).toBe(true);
});

test('een trein klinkt vanaf het dichtstbijzijnde stuk', () => {
  expect(dichtstbij(oor, op(-50, 5), op(100, 5))).toMatchObject({ x: 0, z: 5 });
  expect(dichtstbij(oor, op(20, 5), op(100, 5)).x).toBe(20);
  expect(dichtstbij(oor, op(20, 5), op(20, 5)).x).toBe(20);
});

test('naderen klinkt hoger, weggaan lager, verspringen doet niets', () => {
  expect(doppler(98, 100, 0.05)).toBeGreaterThan(1.08);
  expect(doppler(102, 100, 0.05)).toBeLessThan(0.93);
  expect(doppler(100, 100, 0.05)).toBe(1);
  expect(doppler(5000, 100, 0.05)).toBe(1);
  expect(doppler(NaN, 100, 0)).toBe(1);
});

test('hoogstens elf lussen, het hardst en belangrijkst eerst', () => {
  const kandidaten = Array.from({ length: 30 }, (_, i) => ({ bron: i, volume: i / 30, belang: 1 }));
  const keuze = kiesStemmen(kandidaten, () => false);
  expect([...keuze].sort((a, b) => a - b)).toEqual([19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]);
  expect(kiesStemmen([{ bron: 'stil', volume: 0, belang: 9 }], () => true).size).toBe(0);
  expect([...kiesStemmen([{ bron: 'a', volume: 0.5, belang: 1 }, { bron: 'b', volume: 0.3, belang: 2 }], () => false, 1)]).toEqual(['b']);
});

test('wat klinkt, wisselt niet om een klein verschil', () => {
  const kandidaten = [{ bron: 'oud', volume: 0.5, belang: 1 }, { bron: 'nieuw', volume: 0.55, belang: 1 }];
  expect([...kiesStemmen(kandidaten, (bron) => bron === 'oud', 1)]).toEqual(['oud']);
});

test('galm sterft uit; onder de grond duurt hij het langst', () => {
  const duur = Object.values(AKOESTIEK).map(({ galm }) => galm?.sec ?? 0);
  expect(Math.max(...duur)).toBe(AKOESTIEK.ondergronds.galm?.sec);
  expect(AKOESTIEK.buiten.galm).toBeNull();
  const golf = galmGolf(AKOESTIEK.hal.galm!, 8000);
  expect(golf.every(Number.isFinite)).toBe(true);
  expect(Math.abs(golf.at(-1)!)).toBeLessThan(0.001);
});
