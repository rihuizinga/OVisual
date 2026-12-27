import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import * as teksten from '@/gesprekken';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import { STANDAARD } from '../personage/uiterlijk';
import { maakReizigers, type Praatstand, type Reizigers, type Wolk } from '../reizigers';
import { omgevingVan, persoonVan } from '../reizigers/praat/wie';
import { maakReiziger } from '../reizigers/reiziger';
import type { Reiziger } from '../reizigers/typen';
import type { Stand } from '../wereld/typen';
import { maakDelft, zetKlok, type Delft } from '../winkel/station/test/delfthulp';

let [delft, reizigers, voorbij]: [Delft, Reizigers, Reiziger] = [null!, null!, null!];
let gesprek: Praatstand | null = null;
let wolk: Wolk | null = null;
let ik: Stand;

beforeEach(() => {
  localStorage.clear();
  zetKlok('2026-12-28T13:00:00+01:00');
  delft = maakDelft(4);
  const { station, navigatie, speler } = delft;
  ik = speler.stand();
  const plek = { ...navigatie.stap(ik, Math.sin(ik.hoek) * 1.1, -Math.cos(ik.hoek) * 1.1), hoek: ik.hoek + Math.PI };
  voorbij = Object.assign(maakReiziger(3), {
    aanwezig: true, wie: 12, reisdoel: 'in de stad', bijZich: 'hond', uiterlijk: STANDAARD, nog: 30,
  });
  Object.assign(voorbij.loper, { plek, hoek: plek.hoek });
  Object.assign(voorbij.houding, plek);
  // Alleen deze ene persoon, zodat het altijd over hem gaat.
  reizigers = maakReizigers({
    station, navigatie, ik, toeval: maakGemengdToeval(4), teksten, meeste: 1,
    opStraat: { mensen: () => [voorbij], bij: () => ['orgel'] },
  });
  reizigers.praat!.zetScherm({ bijGesprek: (nu) => (gesprek = nu), bijWolk: (nu) => (wolk = nu), bijBericht: vi.fn() });
});
afterEach(() => {
  reizigers.opruimen();
  delft.opruimen();
  [gesprek, wolk] = [null, null];
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('iemand op straat kun je aanspreken, en in een rijdende trein niet meer', async () => {
  reizigers.ververs(0.1, ik);
  const ding = () => reizigers.praat!.dingen(ik).find(({ id }) => id === 'reiziger-12');
  expect(ding()?.naam).toBe('Voorbijganger met een hond');
  ding()!.handelingen()[0]!.doe();
  expect(voorbij.aandacht).not.toBeNull();
  await vi.waitFor(() => expect(gesprek ?? wolk).not.toBeNull());
  reizigers.praat!.vertrek();
  expect(ding()).toBeUndefined();
});

test('loop je tegen iemand op straat aan, dan kijkt die op en zegt er iets van', async () => {
  reizigers.ververs(0.1, ik);
  await vi.dynamicImportSettled();
  const { plek } = voorbij.loper;
  for (let n = 1; n <= 8; n++) {
    const deel = n / 10;
    reizigers.ververs(0.05, { x: ik.x + (plek.x - ik.x) * deel, y: ik.y, z: ik.z + (plek.z - ik.z) * deel });
  }
  expect((await teksten.laadStadszinnen()).bots).toContain(wolk!.tekst);
  expect(voorbij.houding.gezicht).toBe('verbaasd');
});

test('een gesprek past bij wie je ziet: alleen met een hond over een hond', () => {
  const nu = { plekken: [], weer: null, vertrekken: [], moment: Date.now(), stadBij: () => ['orgel' as const] };
  expect(omgevingVan(voorbij, delft.navigatie, nu)).toMatchObject({ plek: 'stad', houding: 'staat', bij: ['orgel'] });
  expect(omgevingVan({ ...voorbij, reisdoel: 'vertrekt' }, delft.navigatie, nu).bij).not.toContain('orgel');
  const kenmerk = (bijZich: Reiziger['bijZich']) => persoonVan({ ...voorbij, bijZich }).kenmerk;
  expect(kenmerk('hond')).toBe('hond');
  expect(kenmerk('buggy')).toBe('metKind');
  expect(kenmerk('kinderwagen')).toBe('metKind');
  expect(['hond', 'metKind']).not.toContain(kenmerk('rollator'));
  expect(['hond', 'metKind']).not.toContain(kenmerk(null));
});
