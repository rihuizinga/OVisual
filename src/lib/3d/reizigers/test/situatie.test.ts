import { afterEach, beforeEach, expect, test } from 'vitest';
import { laadGesprekken } from '@/gesprekken';
import { past } from '@/lib/gesprek';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Plaats } from '../../wereld/typen';
import { maakDelft, zetKlok, type Delft } from '../../winkel/station/test/delfthulp';
import { maakReizigers, type Reizigers } from '../index';
import { omgevingVan } from '../praat/wie';
import type { Reiziger } from '../typen';

let [delft, reizigers]: [Delft, Reizigers] = [null!, null!];
beforeEach(() => {
  zetKlok('2026-12-28T08:00:00+01:00');
  delft = maakDelft(4);
  const { station, navigatie, speler } = delft;
  reizigers = maakReizigers({ station, navigatie, ik: speler.stand(), toeval: maakGemengdToeval(4) });
});
afterEach(() => {
  reizigers.opruimen();
  delft.opruimen();
});

/** Dezelfde persoon, maar dan op deze plek. */
const nu = (deel: Partial<Reiziger>, plek: Plaats) => {
  const [r] = reizigers.mensen();
  const { station: { plekken }, navigatie } = delft;
  const hier = { ...r!, ...deel, loper: { ...r!.loper, plek } };
  return omgevingVan(hier, navigatie, { plekken, weer: null, vertrekken: [], moment: Date.now() });
};
const eerste = (soort: string) => delft.station.plekken.find((plek) => plek.soort === soort)!;

test('alleen wie bij de roltrap staat of loopt, praat over de roltrap', async () => {
  const { als } = (await laadGesprekken()).find(({ id }) => id === 'bang-voor-roltrap')!;
  const { x, y, z } = eerste('roltrap');
  expect(nu({ zit: 0, fase: 'is er' }, { x, y, z })).toMatchObject({ houding: 'staat', bij: expect.arrayContaining(['roltrap']) });
  expect(past(als, nu({ zit: 0, fase: 'loopt' }, { x, y, z }))).toBe(true);
  expect(past(als, nu({ zit: 1, fase: 'is er' }, { x, y, z }))).toBe(false);
  expect(nu({}, { x, y: y + 6, z }).bij).not.toContain('roltrap');

  const bank = delft.station.plekken.find((plek) => plek.soort === 'bank' && !nu({}, plek).bij!.includes('roltrap'))!;
  expect(nu({ zit: 1, fase: 'is er' }, bank)).toMatchObject({ houding: 'zit', bij: expect.arrayContaining(['bank']) });
  expect(past(als, nu({ zit: 1, fase: 'is er' }, bank))).toBe(false);
  expect(past(als, nu({ zit: 0, fase: 'is er' }, bank))).toBe(false);
});

test('wat iemand draagt, telt mee', () => {
  const { uiterlijk } = reizigers.mensen()[0]!;
  const met = (deel: Partial<typeof uiterlijk.accessoires>) =>
    nu({ uiterlijk: { ...uiterlijk, accessoires: { ...uiterlijk.accessoires, ...deel } } }, eerste('bank')).heeft;
  expect(met({ koffer: '#224466', bril: 'geen', tas: { soort: 'geen', kleur: '#000000' } })).toEqual(['koffer']);
  expect(met({ koffer: null, bril: 'geen', tas: { soort: 'rugzak', kleur: '#000000' } })).toEqual(['tas']);
});
