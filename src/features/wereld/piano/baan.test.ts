import { expect, test } from 'vitest';
import { ALLE_LIEDJES, melodieVan } from '@/lib/3d/piano/liedjes';
import { isZwart } from '@/lib/3d/piano/maten';
import { legNoten, zichtVan } from './baan';
import { legOm, toetsOp } from './bereik';

test('elke noot valt recht op zijn toets, en raakt de lijn op het moment dat je moet spelen', () => {
  for (const lied of ALLE_LIEDJES) {
    const noten = melodieVan(lied);
    const bereik = legOm(noten.map(({ toets }) => toets), 8);
    const zicht = zichtVan(noten);
    expect(zicht).toBeGreaterThanOrEqual(1.5);
    legNoten(noten, bereik, zicht).forEach(({ plek, onder, hoog }, i) => {
      expect(toetsOp(bereik, plek, isZwart(noten[i]!.toets) ? 0.3 : 0.9)).toBe(noten[i]!.toets);
      expect(onder * zicht).toBeCloseTo(noten[i]!.begin);
      expect(hoog).toBeGreaterThan(0.05);
    });
  }
});
