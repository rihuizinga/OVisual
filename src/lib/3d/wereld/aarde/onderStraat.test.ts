import { expect, test } from 'vitest';
import type { Vloer } from '../typen';
import { zoekOnderStraat } from './onderStraat';

const vloer = (hoogte: Vloer['hoogte']): Vloer => ({ id: 'x', soort: 'gang', vlak: [[0, 0], [4, 0], [4, 10], [0, 10]], hoogte });

test('alleen ruimtes vlak onder de straat tellen mee, ook als een helling boven begint', () => {
  const [straat, perron] = [vloer(() => 0), vloer(() => -9)];
  expect(zoekOnderStraat([straat, perron])).toEqual([]);
  expect(zoekOnderStraat([vloer(() => -4.2), vloer((_, z) => -z * 0.4)])).toHaveLength(2);
});

test('het vlak loopt door tot in de muren', () => {
  const [ruim] = zoekOnderStraat([vloer(() => -4)]);
  expect(ruim![0]![0]).toBeLessThan(0);
  expect(ruim![2]![1]).toBeGreaterThan(10);
});
