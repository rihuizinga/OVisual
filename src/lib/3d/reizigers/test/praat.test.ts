import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import * as teksten from '@/gesprekken';
import { kortsteDraai } from '@/lib/rekenen/getal';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Bedienbaar, Stand } from '../../wereld/typen';
import { maakDelft, zetKlok, type Delft } from '../../winkel/station/test/delfthulp';
import { maakReizigers, type Praatstand, type Reizigers, type Wolk } from '../index';
import type { Reiziger } from '../typen';

let [delft, reizigers]: [Delft, Reizigers] = [null!, null!];
let gesprek: Praatstand | null = null;
let wolk: Wolk | null = null;

beforeEach(() => {
  localStorage.clear();
  zetKlok('2026-12-28T08:00:00+01:00');
  delft = maakDelft(4);
  const { station, navigatie, speler } = delft;
  reizigers = maakReizigers({ station, navigatie, ik: speler.stand(), toeval: maakGemengdToeval(4), teksten });
  reizigers.praat!.zetScherm({ bijGesprek: (nu) => (gesprek = nu), bijWolk: (nu) => (wolk = nu), bijBericht: vi.fn() });
});
afterEach(() => {
  reizigers.opruimen();
  delft.opruimen();
  [gesprek, wolk] = [null, null];
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const speel = (sec: number, ik: Stand) => {
  for (let t = 0; t < sec; t += 0.1) {
    delft.navigatie.werk(1000);
    reizigers.ververs(0.1, ik);
  }
};
const zoek = (past: (r: Reiziger) => boolean) =>
  reizigers.mensen().find((r) => r.fase === 'is er' && r.nog > 12 && !r.haast && r.uiterlijk.lijf.leeftijd !== 'kind'
    && !r.uiterlijk.accessoires.koptelefoon && past(r))!;
const voor = ({ loper: { plek, hoek } }: Reiziger, ver = 1.1): Stand =>
  ({ ...delft.navigatie.stap(plek, Math.sin(hoek) * ver, -Math.cos(hoek) * ver), hoek: hoek + Math.PI });
const ding = (r: Reiziger, ik: Stand): Bedienbaar | undefined => reizigers.praat!.dingen(ik).find(({ id }) => id === `reiziger-${r.wie}`);

async function spreekAan(r: Reiziger, ik: Stand) {
  speel(0.2, ik);
  ding(r, ik)!.handelingen()[0]!.doe();
  await vi.waitFor(() => expect(gesprek ?? wolk).not.toBeNull());
}

/** Zoekt iemand die wil praten; niet iedereen heeft daar zin in. */
async function gesprekMet(past: (r: Reiziger) => boolean): Promise<[Reiziger, Stand]> {
  const geprobeerd = new Set<Reiziger>();
  const nieuw = () => zoek((een) => past(een) && !geprobeerd.has(een));
  for (;;) {
    // Loopt iedereen net, wacht dan tot er iemand staat. Gevonden wegen komen als belofte binnen.
    for (let i = 0; i < 1200 && !nieuw(); i++) {
      speel(0.1, delft.speler.stand());
      await Promise.resolve().then(() => {}).then(() => {});
    }
    const r = nieuw();
    geprobeerd.add(r);
    const ik = voor(r);
    speel(0.2, ik);
    ding(r, ik)!.handelingen()[0]!.doe();
    await vi.dynamicImportSettled();
    speel(0.1, ik);
    if (gesprek) return [r, ik];
    speel(8, ik);
  }
}

test('wie je aanspreekt, blijft staan, kijkt je aan en geeft echt antwoord', async () => {
  const [r, ik] = await gesprekMet(({ gezelschap, zit }) => gezelschap !== null && zit === 0);
  const plek = { ...r.loper.plek };
  speel(3, ik);
  const naarMij = Math.atan2(ik.x - r.houding.x, r.houding.z - ik.z);
  expect(Math.abs(kortsteDraai(naarMij - r.houding.hoek))).toBeLessThan(0.3);
  const eerste = gesprek!;
  const gehoord = vi.fn();
  reizigers.praat!.bijZeg(gehoord);
  expect(eerste.keuzes.length).toBeGreaterThan(1);
  reizigers.praat!.antwoord(0);
  expect(gesprek).toMatchObject({ jij: eerste.keuzes[0] });
  expect(gesprek!.bellen).not.toEqual(eerste.bellen);
  expect(gehoord).toHaveBeenCalledExactlyOnceWith(r, gesprek!.bellen.join(' '), true);
  speel(60, ik);
  expect(Math.hypot(r.loper.plek.x - plek.x, r.loper.plek.z - plek.z)).toBeLessThan(0.5);
  expect(r.gebaar).toBe('luisteren');
  expect(r.gezelschap!.leden.every((lid) => lid.houding.snelheid === 0)).toBe(true);
});

test('zeg je gedag of loop je weg, dan gaat iedereen verder', async () => {
  const [r, ik] = await gesprekMet(({ zit }) => zit === 0);
  reizigers.praat!.stop();
  expect(gesprek).toBeNull();
  speel(0.1, ik);
  expect(wolk).toMatchObject({ voorJou: true });
  speel(8, ik);
  expect(r.aandacht).toBeNull();

  const [ander, hier] = await gesprekMet((een) => een !== r && een.zit === 0);
  speel(0.2, { ...hier, x: hier.x + 20 });
  expect(gesprek).toBeNull();
  speel(8, { ...hier, x: hier.x + 20 });
  expect(ander.aandacht).toBeNull();
});

test('iemand onthoudt je als je terugkomt', async () => {
  const [r, ik] = await gesprekMet(() => true);
  while (gesprek!.keuzes.length > 0) reizigers.praat!.antwoord(0);
  reizigers.praat!.stop();
  expect(gesprek).toBeNull();
  speel(1, ik);
  await spreekAan(r, ik);
  expect(gesprek!.bellen.length).toBeGreaterThan(1);
});

test('door een muur, op een trap of van een andere verdieping spreek je niemand aan', () => {
  const r = zoek(({ zit }) => zit === 0);
  const ik = voor(r);
  speel(0.1, ik);
  expect(ding(r, ik)).toBeDefined();
  expect(ding(r, { ...ik, y: ik.y + 5 })).toBeUndefined();
  for (const mens of reizigers.mensen()) {
    const soort = delft.navigatie.vloerBij(mens.loper.plek)?.soort;
    if (soort === 'trap' || soort === 'roltrap') expect(ding(mens, { ...mens.loper.plek, hoek: 0 })).toBeUndefined();
  }
});

test('vlak bij je hoor je af en toe iets, maar niet terwijl je zelf praat', async () => {
  const r = zoek(({ gezelschap }) => gezelschap !== null);
  const ik = voor(r, 2);
  speel(0.2, ik);
  await vi.dynamicImportSettled();
  const gehoord = new Set<string>();
  for (let i = 0; i < 400; i++) {
    speel(0.1, ik);
    if (wolk) gehoord.add(wolk.tekst);
  }
  expect(gehoord.size).toBeGreaterThan(1);
  await gesprekMet(({ zit }) => zit === 0);
  expect(wolk).toBeNull();
});

test('ren je tegen iemand op, dan zegt die er iets van', async () => {
  const r = zoek(({ zit, gezelschap }) => zit === 0 && !gezelschap);
  const ver = voor(r, 1.6);
  speel(0.2, ver);
  await vi.dynamicImportSettled();
  const gehoord = vi.fn();
  reizigers.praat!.bijZeg(gehoord);
  for (let weg = 1.5; weg > 0.4; weg -= 0.3) reizigers.ververs(0.1, voor(r, weg));
  expect(wolk).toMatchObject({ voorJou: true });
  expect(gehoord).toHaveBeenCalledExactlyOnceWith(r, wolk!.tekst, true);
  reizigers.ververs(0.1, voor(r, 0.6));
  expect(r.houding.gezicht).toBe('verbaasd');
});
