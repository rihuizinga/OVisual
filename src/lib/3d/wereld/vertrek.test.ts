import { expect, test } from 'vitest';
import { fluitNu, vertrekstand } from './vertrek';

const aftellen = Array.from({ length: 900 }, (_, i) => 45 - i * 0.05);

test('eerst het fluitje, dan de deuren, dan pas rijden', () => {
  const eerste = (klopt: (nog: number) => boolean) => aftellen.find(klopt)!;
  const fluit = eerste((nog) => vertrekstand(nog).conducteur.gebaar === 'fluiten');
  const deuren = eerste((nog) => vertrekstand(nog).deuren === 'dicht');
  const eigen = eerste((nog) => vertrekstand(nog).eigenDeur === 'dicht');
  expect(fluit).toBeGreaterThan(deuren);
  // Een deur knippert 1,8 en beweegt 2,6 seconden; dat moet er helemaal tussen passen.
  expect(deuren - eigen).toBeGreaterThan(4.4);
  expect(eigen).toBeGreaterThan(4.4);
});

test('de conducteur staat nooit op het perron als de deuren dichtgaan', () => {
  for (const nog of aftellen) {
    const { conducteur, deuren, eigenDeur, rijdt } = vertrekstand(nog);
    if (deuren === 'dicht') expect(conducteur.plek).not.toBe('perron');
    if (eigenDeur === 'dicht' || rijdt) expect(conducteur.plek).toBe('binnen');
  }
});

test('het fluitje klinkt precies één keer', () => {
  const keer = aftellen.slice(1).filter((nog, i) => fluitNu(aftellen[i]!, nog));
  expect(keer).toHaveLength(1);
});
