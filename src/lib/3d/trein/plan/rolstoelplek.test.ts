import { expect, test } from 'vitest';
import { proefdeel, PROEFTREINEN } from './proeftrein';
import { vindRolstoelplekken } from './rolstoelplek';

test.each(PROEFTREINEN)('%s: de rolstoelplek ligt op een balkon, en is onbekend waar NS hem niet tekent', (beeld) => {
  const { plan } = proefdeel(beeld);
  const plekken = vindRolstoelplekken(beeld, plan);
  if (/^(icm|virm)/.test(beeld)) return expect(plekken).toEqual([]);
  expect(plekken.length).toBeGreaterThan(0);
  const balkons = plan.vloeren.filter(({ soort }) => soort === 'balkon');
  for (const { langs, hoogte } of plekken) {
    expect(balkons.some(({ van, tot, begin }) => van < langs - 0.6 && tot > langs + 0.6 && begin === hoogte)).toBe(true);
  }
});
