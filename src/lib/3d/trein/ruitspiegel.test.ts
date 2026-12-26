import { expect, test } from 'vitest';
import { moetOpnieuw } from './ruitspiegel';

const hier = { langs: 40, opzij: 0, hoogte: 0.7 };

test('we kijken alleen opnieuw rond als de speler echt verderop is', () => {
  expect(moetOpnieuw(null, hier)).toBe(true);
  expect(moetOpnieuw(hier, { ...hier, langs: 41 })).toBe(false);
  expect(moetOpnieuw(hier, { ...hier, langs: 44 })).toBe(true);
});

test('boven in een dubbeldekker ziet de coupé er anders uit dan beneden', () => {
  expect(moetOpnieuw(hier, { ...hier, hoogte: 2.6 })).toBe(true);
});
