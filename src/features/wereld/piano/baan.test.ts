import { expect, test } from 'vitest';
import { ALLE_LIEDJES, melodieVan } from '@/lib/3d/piano/liedjes';
import { isZwart } from '@/lib/3d/piano/maten';
import { isDichtbij, laatsteRaak, legNoten, lijnen, opRij, zichtVan } from './baan';
import { legOm, toetsOp } from './bereik';

test('elke noot valt recht op zijn toets, en raakt de lijn op het moment dat je moet spelen', () => {
  for (const lied of ALLE_LIEDJES) {
    const noten = melodieVan(lied);
    const bereik = legOm(noten.map(({ toets }) => toets), 8);
    const zicht = zichtVan(noten);
    expect(zicht).toBeGreaterThanOrEqual(2);
    legNoten(noten, bereik, zicht).forEach(({ plek, onder, hoog }, i) => {
      expect(toetsOp(bereik, plek, isZwart(noten[i]!.toets) ? 0.3 : 0.9)).toBe(noten[i]!.toets);
      expect(onder * zicht).toBeCloseTo(noten[i]!.begin);
      expect(hoog).toBeGreaterThan(0.05);
    });
  }
});

test('elke noot die je kunt zien wordt getekend, en nooit het hele liedje tegelijk', () => {
  const noten = melodieVan(ALLE_LIEDJES.find(({ id }) => id === 'elise')!);
  const baan = legNoten(noten, legOm(noten.map(({ toets }) => toets), 8), zichtVan(noten));
  for (let nu = 0; nu < 20; nu += 0.1) {
    const getekend = baan.filter((een) => isDichtbij(een, Math.floor(nu)));
    const zichtbaar = baan.filter(({ onder, hoog }) => onder < nu + 1 && onder + hoog > nu);
    expect(getekend).toEqual(expect.arrayContaining(zichtbaar));
    expect(getekend.length).toBeLessThan(45);
  }
});

test('alleen de laatste rake noten geven licht', () => {
  expect(laatsteRaak('rrgr.r..', 2)).toEqual([3, 5]);
  expect(laatsteRaak('....', 2)).toEqual([]);
});

test('op rij telt door tot de eerste gemiste noot', () => {
  for (const [uitslag, aantal] of [['....', 0], ['rrr.', 3], ['rrgrr..', 2], ['rrg.', 0], ['rr', 2]] as const) {
    expect(opRij(uitslag), uitslag).toBe(aantal);
  }
});

test('de lijnen liggen tussen twee witte toetsen, nooit op een zwarte of op de rand', () => {
  expect(lijnen(legOm([60, 77], 8)).map((plek) => Math.round(plek * 11))).toEqual([3, 7, 10]);
});
