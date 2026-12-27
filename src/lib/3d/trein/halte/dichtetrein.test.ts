import { describe, expect, test } from 'vitest';
import { maakPadzoeker } from '../../spoor/spoorpad';
import { zetTrein } from '../../navigatie/test/dubbeldekker';
import { STIL } from '../../wereld/bediening';
import { zoekLoopplekken } from '../../wereld/plaats/tikplek';
import { OPEN_LUCHT } from '../../wereld/plaats/ruimte';
import { maakSpeler } from '../../wereld/speler';
import type { Plaats } from '../../wereld/typen';
import { maakLoopdeel, TREINSTELSEL } from '../loopvlakken';
import { maakBinnenruimte, maakStoelruimte } from '../plan/binnenruimte';
import { omtrekVan } from '../plan/maakPlan';
import { toiletwanden } from '../plan/toilet';
import type { Treinwereld } from '../treinwereld';
import { inTrein, treinwanden } from './binnen';
import { metTreinvloer, type Treinstand } from './treinvloer';

const STAP_S = 1 / 30;

/** Een trein in Delft met alle deuren dicht, zoals vlak voor het vertrek. */
function dichteTrein(soort: string) {
  const { navigatie: perrons, plan, romp, bocht, station } = zetTrein(() => false, soort);
  const bakken = [...plan.prullenbakken, ...toiletwanden(plan)];
  const trein = {
    lengte: plan.lengte, naarTrein: (plek) => bocht.naarTrein(plek), naarWereld: (plek) => bocht.naarWereld(plek),
    vrijBinnen: maakBinnenruimte([{ begin: 0, plan, omtrek: omtrekVan(romp) }]), inStoel: maakStoelruimte(plan.stoelen),
    lokaal: maakLoopdeel(TREINSTELSEL, { ...plan, bakken }, { kant: 1, naam: 'trein', open: () => false }),
    deuren: { dicht: true },
  } as Treinwereld;
  const stand: Treinstand = { fase: 'weg', trein };
  const navigatie = metTreinvloer(perrons, () => stand);
  const inWereld = ({ x, y, z }: Plaats) => trein.naarWereld({ langs: x, opzij: z, hoogte: y });
  return { navigatie, plan, bocht, trein, inWereld, station };
}

describe.each(['virm_4', 'ddz_4', 'sng_3', 'icng_5', 'slt_4', 'icm_3', 'nsr_flirt_3'])('%s met dichte deuren', (soort) => {
  test('waar je ook tikt, je loopt naar een plek in de trein', () => {
    const { navigatie, plan, trein, bocht } = dichteTrein(soort);
    let [tikken, mis, buiten] = [0, 0, 0];
    for (const { van, tot, links, rechts, begin, eind } of plan.vloeren.filter((_, i) => i % 7 === 0)) {
      const hier = trein.naarWereld({ langs: (van + tot) / 2, opzij: (links + rechts) / 2, hoogte: (begin + eind) / 2 });
      if (!navigatie.vloerBij(hier)) continue;
      const vooruit = bocht.hoek((van + tot) / 2, [1, 0]);
      for (let kant = 0; kant < 8; kant++) {
        for (const op of [0.1, -0.1, -0.3, -0.6]) {
          const hoek = vooruit + (kant * Math.PI) / 4;
          const richting = { x: Math.sin(hoek) * Math.cos(op), y: Math.sin(op), z: -Math.cos(hoek) * Math.cos(op) };
          const plekken = zoekLoopplekken({ ...hier, y: hier.y + 1.6 }, richting, navigatie, OPEN_LUCHT, treinwanden(trein));
          tikken++;
          if (!plekken.some((plek) => navigatie.route(hier, plek))) mis++;
          if (plekken.some((plek) => !inTrein(trein, plek))) buiten++;
        }
      }
    }
    expect(tikken).toBeGreaterThan(100);
    expect([mis, buiten]).toEqual([0, 0]);
  });
});

test('terwijl de trein wegrijdt loop je binnen naar boven, en je komt er nergens uit', () => {
  const { navigatie, plan, trein, bocht, inWereld, station } = dichteTrein('virm_4');
  const spoor = maakPadzoeker(station.treinsporen.reduce((een, twee) => (een.length > twee.length ? een : twee)));
  const deur = plan.deuren[2]!;
  const begin = trein.naarWereld({ langs: (deur.van + deur.tot) / 2, opzij: 0, hoogte: plan.instap });
  const speler = maakSpeler({ ...begin, hoek: 0 });
  const boven = trein.lokaal.zitplekken.reduce((een, twee) => (twee.y > een.y ? twee : een)).gang;
  speler.volg(navigatie.route(begin, inWereld(boven))!);
  const hoogte = bocht.nul.y;
  for (let i = 0; i < 1500 && speler.onderweg(); i++) {
    speler.ververs(STAP_S, STIL, 0, 5, { navigatie, landing: () => null, zweefhoogte: 45 });
    const plek = trein.naarTrein(speler.stand());
    expect(inTrein(trein, speler.stand())).not.toBeNull();
    const was = bocht.hoek(plek.langs, [1, 0]);
    bocht.leg((langs) => spoor(20 + i * 0.03 + langs), hoogte);
    speler.gaMee(trein.naarWereld(plek), bocht.hoek(plek.langs, [1, 0]) - was);
  }
  expect(speler.onderweg()).toBe(false);
  const { langs, hoogte: y } = trein.naarTrein(speler.stand());
  expect(langs).toBeCloseTo(boven.x, 0);
  expect(y).toBeCloseTo(boven.y, 1);
  // Tegen de dichte deur blijf je staan, aan beide kanten.
  for (const kant of [-1, 1]) {
    let ik = trein.naarWereld({ langs: (deur.van + deur.tot) / 2, opzij: 0, hoogte: plan.instap });
    const naar = trein.naarWereld({ langs: (deur.van + deur.tot) / 2, opzij: kant, hoogte: plan.instap });
    const [dx, dz] = [(naar.x - ik.x) / 10, (naar.z - ik.z) / 10];
    for (let i = 0; i < 60; i++) ik = navigatie.stap(ik, dx, dz);
    expect(Math.abs(trein.naarTrein(ik).opzij)).toBeLessThan(1.2);
  }
  expect(navigatie.route(begin, trein.naarWereld({ langs: 20, opzij: 4, hoogte: 0.8 }))).toBeNull();
});
