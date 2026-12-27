import { expect, test } from 'vitest';
import type { Pand } from '../wanden';
import { staatBuiten, winkelsInZicht } from '../inZicht';

const pand = (x: number, z: number, hoek: number): Pand => ({ plek: { x, y: 0, z, hoek }, breed: 8, diep: 6, hoog: 3 });
// Twee winkels naast elkaar, één aan de overkant van de hal en één die met de rug naar de hal staat.
const [links, rechts, overkant, rug] = [
  { pand: pand(-5, 0, 0) }, { pand: pand(5, 0, 0) }, { pand: pand(0, 20, Math.PI) }, { pand: pand(30, -6, Math.PI) },
];
const allemaal = [links, rechts, overkant, rug];
const ziet = (x: number, z: number, y = 1.7) => allemaal.filter((een) => winkelsInZicht(allemaal, { x, y, z }).has(een));

test('uit de hal zie je elke winkel die met de open kant naar je toe ligt', () => {
  expect(ziet(0, 10)).toEqual([links, rechts, overkant]);
});

test('ver in een winkel zie je de overkant nog wel, maar de buren niet', () => {
  expect(ziet(-5, -4)).toEqual([links, overkant]);
});

test('in de deuropening verdwijnen de buren niet', () => {
  expect(ziet(-5, -0.2)).toEqual([links, rechts, overkant]);
});

test('van bovenaf zie je alles', () => {
  expect(ziet(0, -30, 25)).toEqual(allemaal);
});

test('wie naar buiten loopt, blijft in beeld', () => {
  expect(staatBuiten(links.pand, { x: -5, y: 0, z: 1 })).toBe(true);
  expect(staatBuiten(links.pand, { x: -5, y: 0, z: -3 })).toBe(false);
});
