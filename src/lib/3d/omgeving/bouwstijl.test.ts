import { expect, test } from 'vitest';
import { BOUWSTIJL, kiesBouwstijl } from './bouwstijl';

test.each([
  [1888, 12, BOUWSTIJL.oudeBaksteen],
  [1932, 12, BOUWSTIJL.jarenDertig],
  [1965, 40, BOUWSTIJL.naoorlogs],
  [1985, 9, BOUWSTIJL.woonwijk],
  [2012, 9, BOUWSTIJL.nieuwbouw],
  [2012, 60, BOUWSTIJL.glas],
])('kiest de gevel bij bouwjaar %i en hoogte %i', (bouwjaar, hoogte, stijl) => {
  expect(kiesBouwstijl({ bouwjaar, hoogte, glasdak: false })).toBe(stijl);
});
