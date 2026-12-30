import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import * as teksten from '@/gesprekken';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Stand } from '../../wereld/typen';
import { maakDelft, zetKlok, type Delft } from '../../winkel/station/test/delfthulp';
import { stap, ver } from '../plek/meten';
import { maakReizigers, type Praatstand, type Reizigers } from '../index';

let [delft, reizigers]: [Delft, Reizigers] = [null!, null!];
let gesprek: Praatstand | null = null;

beforeAll(async () => void (await teksten.laadGesprekken()), 60_000);
beforeEach(() => localStorage.clear());
afterEach(() => {
  reizigers.opruimen();
  delft.opruimen();
  gesprek = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const loket = () => delft.station.informatie!.loket;
/** In de hal, een eindje van de balie. */
const verderop = (): Stand => stap(loket(), -6);

function begin(tijd = '2026-12-28T11:00:00+01:00', rustig = false, zaad = 4) {
  zetKlok(tijd);
  delft = maakDelft(4);
  const { station, navigatie } = delft;
  reizigers = maakReizigers({ station, navigatie, ik: verderop(), toeval: maakGemengdToeval(zaad), teksten, rustig });
  reizigers.praat!.zetScherm({ bijGesprek: (nu) => (gesprek = nu), bijWolk: vi.fn(), bijBericht: vi.fn() });
}

/** Gevonden wegen komen als belofte binnen. */
async function speel(sec: number, ik: Stand, elk = () => {}) {
  for (let t = 0; t < sec; t += 0.1) {
    delft.navigatie.werk(200);
    reizigers.ververs(0.1, ik);
    elk();
    await Promise.resolve().then(() => {}).then(() => {});
  }
}
const dingen = (ik: Stand) => reizigers.praat!.dingen(ik).filter(({ naam }) => naam === 'Reisinformatie');

async function vraag(welke: 0 | 1) {
  const r = reizigers.personeel()[welke]!;
  const ik = r.balie!.loket;
  const zoek = () => dingen(ik).find(({ id }) => id === `reiziger-${r.wie}`);
  // Staat er net iemand voor je, dan is die binnen een paar tellen klaar.
  for (let i = 0; i < 20 && !zoek(); i++) await speel(0.5, ik);
  const ding = zoek()!;
  expect(ver(ding.sta!(), r.balie!.loket)).toBeLessThan(0.01);
  ding.handelingen()[0]!.doe();
  await vi.waitFor(() => expect(gesprek).not.toBeNull());
  await speel(0.5, ik);
  return r;
}

test('overdag zit er iemand achter het loket en staat er iemand naast; vroeg in de ochtend is er niemand', () => {
  begin();
  const { zit, sta } = delft.station.informatie!;
  const [achter, ernaast] = reizigers.personeel();
  expect(ver(achter!.houding, zit)).toBeLessThan(0.01);
  expect(ver(ernaast!.houding, sta)).toBeLessThan(0.01);
  expect(achter!.houding.zit).toBe(true);
  // Elke keer dezelfde mensen: zij kennen jou nog.
  const wie = reizigers.personeel().map((r) => r.wie);
  reizigers.opruimen();
  delft.opruimen();
  begin('2026-12-28T05:00:00+01:00');
  expect(reizigers.personeel()).toEqual([]);
  reizigers.opruimen();
  delft.opruimen();
  begin();
  expect(reizigers.personeel().map((r) => r.wie)).toEqual(wie);
});

test.each([0, 1] as const)('medewerker %i kijkt je aan en praat met je', async (welke) => {
  begin();
  const r = await vraag(welke);
  expect(gesprek).toMatchObject({ naam: 'Reisinformatie' });
  expect(gesprek!.keuzes.length).toBeGreaterThan(1);
  // Soms gaat de blik even naar het scherm, maar steeds weer terug naar jou.
  let [bijJou, tellen] = [0, 0];
  await speel(8, r.balie!.loket, () => {
    tellen++;
    if (Math.abs(r.houding.blik ?? 0) < 0.2) bijJou++;
  });
  expect(bijJou / tellen).toBeGreaterThan(0.6);
});

test('zonder vertrektijden noemt niemand een trein, en met vertrektijden alleen de echte', async () => {
  const gezegd = new Set<string>();
  for (const echt of [false, true]) {
    for (let keer = 0; keer < 6; keer++) {
      localStorage.clear();
      begin(`2026-12-28T1${keer}:00:00+01:00`);
      if (echt) {
        const verwacht = `2026-12-28T1${keer}:17:00+01:00`;
        reizigers.zetVertrekken([{ spoor: '2', gepland: verwacht, verwacht, bestemming: 'Venlo' }]);
      }
      await vraag(0);
      for (let i = 0; i < 4 && gesprek!.keuzes.length > 0; i++) {
        gezegd.add(`${echt}: ${gesprek!.bellen.join(' ')}`);
        reizigers.praat!.antwoord(0);
      }
      if (keer < 5 || !echt) {
        reizigers.opruimen();
        delft.opruimen();
        gesprek = null;
      }
    }
  }
  expect([...gezegd].filter((zin) => zin.startsWith('false') && /Venlo|\d\d:\d\d|{/.test(zin))).toEqual([]);
  expect([...gezegd].filter((zin) => zin.includes('{'))).toEqual([]);
}, 120_000);

test('reizigers komen iets vragen, wachten op hun beurt en laten jou voorgaan', async () => {
  // Een trekking met genoeg vragen: hoeveel mensen naar het loket gaan, verschilt per keer.
  begin('2026-12-28T08:00:00+01:00', false, 8);
  const wachtend = () => reizigers.mensen().filter(({ stap: nu, gezelschap }) =>
    nu?.naam.includes('Reisinformatie') && (!gezelschap || gezelschap.leden[0]!.stap === nu));
  const [geholpen, teDicht] = [new Set<number>(), new Set<string>()];
  await speel(420, verderop(), () => {
    const er = wachtend().filter(({ fase }) => fase === 'is er');
    for (const r of er) {
      if (ver(r.houding, loket()) < 0.6 && ['praten', 'luisteren'].includes(r.gebaar)) geholpen.add(r.wie);
      for (const ander of er) if (r !== ander && ver(r.houding, ander.houding) < 0.35) teDicht.add(`${r.nr} en ${ander.nr}`);
    }
  });
  expect(geholpen.size).toBeGreaterThan(1);
  expect([...teDicht]).toEqual([]);
  // Jij sluit aan: binnen een halve minuut is het loket vrij en ben je aan de beurt.
  const achteraan = stap(loket(), -0.9);
  await speel(30, achteraan);
  expect(dingen(achteraan).some(({ id }) => id === `reiziger-${reizigers.personeel()[0]!.wie}`)).toBe(true);
}, 240_000);

test('met weinig beweging staat er niemand voor altijd in de rij', async () => {
  begin('2026-12-28T08:00:00+01:00', true);
  await speel(20, verderop());
  expect(reizigers.mensen().filter(({ stap: nu }) => nu?.rij !== undefined && nu.naam.includes('Reisinformatie'))).toEqual([]);
  expect(reizigers.personeel().filter(({ dienst }) => dienst === 'reisinfo')).toHaveLength(2);
});

test('sta je voor het loket, dan gaat de medewerker voor op wie er naast je staat', async () => {
  begin();
  const aankomst = delft.station.plekken.find(({ id }) => id === 'reisinformatie')!;
  const zitter = reizigers.personeel()[0]!;
  const voorrang = (ik: Stand) => dingen(ik).find(({ id }) => id === `reiziger-${zitter.wie}`)?.eerst?.() ?? false;
  await speel(8, aankomst);
  expect(voorrang(aankomst)).toBe(true);
  expect(voorrang(stap(loket(), -2))).toBe(false);
  // Voor het gesprek schuif je naar het midden van het loket, recht voor de medewerker.
  const ding = dingen(aankomst).find(({ id }) => id === `reiziger-${zitter.wie}`)!;
  expect(ver(ding.sta!(), loket())).toBeLessThan(0.01);
});
