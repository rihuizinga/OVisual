import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import * as teksten from '@/gesprekken';
import { maakToeval } from '@/lib/rekenen/toeval';
import { maakNavigatie } from '../../navigatie';
import { PROEFTREINEN } from '../../trein/plan/proeftrein';
import { bouwProeftrein } from '../../wereld/halte/test/proefreis';
import type { Passagier } from '../../trein/reizigers/passagier';
import type { Plaats, Stand } from '../../wereld/typen';
import { maakPraat, type Praatstand } from '../praat/maakPraat';
import { omgevingVan } from '../praat/wie';
import { draaiZittend } from '../praat/zittend';

const nepstift: object = new Proxy(() => nepstift, {
  get: (_, naam) => (naam === Symbol.toPrimitive ? () => 10 : nepstift),
  set: () => true,
});
beforeEach(() => {
  localStorage.clear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(nepstift as never);
});
afterEach(() => void vi.restoreAllMocks());

const HOEK = 0.7;
const MOMENT = Date.parse('2026-12-28T01:00:00+01:00');

/** Een rijdende trein in een bocht, midden in de nacht, met jou in het gangpad. */
async function maak(type: string) {
  const trein = bouwProeftrein({ basis: 0, zitters: { drukte: 0, zaad: 3017 } }, type);
  let gereden = 0;
  const rijd = () => trein.zetOnderweg((langs) => {
    const hoek = HOEK + (langs + gereden) / 900;
    return { x: 900 * Math.sin(hoek), z: -900 * Math.cos(hoek), dx: Math.cos(hoek), dz: Math.sin(hoek) };
  });
  rijd();
  const speler = { plek: { x: 0, y: 0, z: 0 }, vx: 0, vz: 0 };
  const navigatie = maakNavigatie({ vloeren: trein.vloeren, hindernissen: trein.hindernissen });
  let gesprek: Praatstand | null = null;
  const nieuwePraat = () => {
    const praat = maakPraat({
      mensen: () => [], passagiers: trein.passagiers, navigatie, speler, teksten, toeval: maakToeval(2), rustig: false,
      omgeving: (r) => omgevingVan(r, navigatie, {
        plekken: [], station: { code: 'DT', naam: 'Delft' }, weer: null, vertrekken: [], moment: MOMENT,
      }),
    });
    praat.zetScherm({ bijGesprek: (nu) => (gesprek = nu), bijWolk: () => {}, bijBericht: () => {} });
    return praat;
  };
  const praat = nieuwePraat();
  praat.vertrek();
  // Zonder werker trekt de trein de kleren hier een voor een aan.
  for (let i = 0; i < 600 && trein.passagiers().length < 4; i++) {
    trein.ververs(0.03, trein.naarWereld({ langs: 20, opzij: 0, hoogte: 1 }));
    await Promise.resolve();
  }
  return {
    trein, praat, nieuwePraat, gesprek: () => gesprek,
    speel(sec: number, waar: () => Stand, nu = praat) {
      for (let t = 0; t < sec; t += 0.1) {
        gereden += 2;
        rijd();
        const ik = waar();
        speler.plek = ik;
        trein.ververs(0.1, ik);
        nu.ververs(0.1);
      }
    },
  };
}

test.each(PROEFTREINEN)('in een rijdende %s kun je vanuit het gangpad met iedereen naast je praten', { timeout: 60_000 }, async (type) => {
  const { trein, praat, speel, gesprek } = await maak(type);
  const gesproken = new Set<number>();
  for (const y of new Set(trein.lokaal.zitplekken.map((stoel) => stoel.y))) {
    for (let langs = 2; langs < trein.lengte; langs += 3) {
      const ik = (): Stand => ({ ...trein.naarWereld({ langs, opzij: 0, hoogte: y }), hoek: 0 });
      speel(0.8, ik);
      const ver = ({ x, y: hoog, z }: Plaats) => (Math.abs(hoog - ik().y) < 0.5 ? Math.hypot(x - ik().x, z - ik().z) : Infinity);
      const dingen = praat.dingen(ik());
      const bij = trein.passagiers().filter(({ houding }) => ver(houding) < 1.6);
      const dingVan = ({ houding: { x, z } }: Passagier) => dingen.find((een) => Math.hypot(een.plek().x - x, een.plek().z - z) < 0.01);
      expect(bij.filter((wie) => !dingVan(wie))).toEqual([]);
      const wie = bij.find(({ nummer }) => !gesproken.has(nummer));
      if (!wie) continue;
      gesproken.add(wie.nummer);
      dingVan(wie)!.handelingen()[0]!.doe();
      await vi.waitFor(() => expect(gesprek()).not.toBeNull());
      expect(gesprek()!.keuzes.length).toBeGreaterThan(0);
      const zat = trein.naarTrein(wie.houding);
      speel(2, ik);
      // Ook met tachtig kilometer per uur blijft wie praat op zijn stoel.
      expect(trein.naarTrein(wie.houding).langs).toBeCloseTo(zat.langs, 1);
      expect(wie.houding.blik).toBeCloseTo(draaiZittend(wie.houding, ik()), 1);
      praat.stop();
      speel(6, ik);
    }
  }
  expect(gesproken.size).toBeGreaterThan(2);
  trein.opruimen();
});

test('op het volgende station praat je gewoon door met dezelfde persoon', async () => {
  const { trein, praat, nieuwePraat, speel, gesprek } = await maak('virm_4');
  const [wie] = trein.passagiers();
  const { langs, hoogte } = trein.naarTrein(wie!.houding);
  const ik = (): Stand => ({ ...trein.naarWereld({ langs, opzij: 0, hoogte }), hoek: 0 });
  speel(0.2, ik);
  const id = praat.dingen(ik())[0]!.id;
  praat.dingen(ik())[0]!.handelingen()[0]!.doe();
  await vi.waitFor(() => expect(gesprek()).not.toBeNull());
  const volgend = nieuwePraat();
  volgend.neemOver(praat.geefDoor());
  expect(praat.met()).toBeNull();
  speel(1, ik, volgend);
  expect(`reiziger-${volgend.met()!.wie}`).toBe(id);
  const vorige = gesprek();
  volgend.antwoord(0);
  expect(gesprek()).not.toEqual(vorige);
  trein.opruimen();
});
