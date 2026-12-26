import { expect, test } from 'vitest';
import type { Grond } from './grond';
import { pakIn, pakUit } from './inpakken';

const HOEK: [number, number][] = [[52.0034484, 4.3536779], [52.0034737, 4.3537399], [52.0034001, 4.3537001], [52.0034484, 4.3536779]];
const GAT: [number, number][] = [[52.00345, 4.3537], [52.00346, 4.35371], [52.00344, 4.35372], [52.00345, 4.3537]];
const GROND: Grond = {
  wegdelen: [
    { soort: 'straat', verharding: 'klinkers', hoogte: 0, randen: [HOEK, GAT],
      functie: 'rijbaan lokale weg', oppervlak: 'gebakken klinkers' },
    { soort: 'fietspad', verharding: null, hoogte: 1, randen: [HOEK], functie: null, oppervlak: null },
  ],
  terrein: [{ laag: 'water', functie: 'waterloop', oppervlak: null, hoogte: 0, randen: [HOEK] }],
};

test('uitpakken geeft precies terug wat erin ging', () => {
  expect(pakUit(JSON.parse(JSON.stringify(pakIn(GROND))))).toEqual(GROND);
});

test('een punt dat buren delen staat er één keer in', () => {
  expect(pakIn(GROND).lat).toHaveLength(6);
});

test('een lege kaart blijft leeg', () => {
  expect(pakUit(pakIn({ wegdelen: [], terrein: [] }))).toEqual({ wegdelen: [], terrein: [] });
});
