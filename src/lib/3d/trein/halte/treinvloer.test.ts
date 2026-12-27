import { describe, expect, test, vi } from 'vitest';
import { maakNavigatie } from '../../navigatie';
import { kiesDing } from '../../wereld/gebruik/kiesDing';
import { maakZitten } from '../../wereld/gebruik/zitten';
import type { Bedienbaar, Plaats, Stand } from '../../wereld/typen';
import { maakLoopdeel, TREINSTELSEL, type Stelsel } from '../loopvlakken';
import { PROEFTREINEN, proefdeel } from '../plan/proeftrein';
import { toiletwanden } from '../plan/toilet';
import type { TreinPlek } from '../vorm/spoorbocht';
import { stoelenBij } from './binnen';
import { metTreinvloer, type Treinstand } from './treinvloer';

/** Zo dichtbij sta je naast een stoel. */
const NAAST_M = 1.2;
const VAART_MS = 15;

/** Een trein met dichte deuren die in een wijde bocht rijdt, ver van waar de navigatie van het station vloeren kent. */
function rijdend(beeld: string) {
  const { plan } = proefdeel(beeld);
  let weg = 0;
  const hoek = () => 0.4 + weg / 900;
  const naarWereld = ({ langs, opzij, hoogte }: TreinPlek): Plaats => {
    const [c, s] = [Math.cos(hoek()), Math.sin(hoek())];
    return { x: weg + langs * c - opzij * s, y: hoogte - 7, z: 40 + langs * s + opzij * c };
  };
  const naarTrein = ({ x, y, z }: Plaats): TreinPlek => {
    const [c, s, dx, dz] = [Math.cos(hoek()), Math.sin(hoek()), x - weg, z - 40];
    return { langs: dx * c + dz * s, opzij: dz * c - dx * s, hoogte: y + 7 };
  };
  const stelsel: Stelsel = {
    naar: (langs, opzij, hoogte) => naarWereld({ langs, opzij, hoogte }),
    terug: (x, z) => naarTrein({ x, y: 0, z }),
    hoek: (_, [vooruit, zij]) => Math.atan2(vooruit, -zij) + hoek(),
    spoorhoogte: -7,
  };
  const indeling = { ...plan, bakken: [...plan.prullenbakken, ...toiletwanden(plan)] };
  const deel = (in_: Stelsel) => maakLoopdeel(in_, indeling, { kant: 1, naam: 't', open: () => false });
  const lokaal = deel(TREINSTELSEL);
  const mijn: Treinstand & { fase: string } = {
    fase: 'weg', trein: { lokaal, lengte: plan.lengte, naarTrein, naarWereld, deuren: { dicht: true } },
  };
  const station = maakNavigatie();
  return {
    plan, mijn, station, naarWereld, naarTrein, navigatie: metTreinvloer(station, () => mijn),
    stoelen: () => deel(stelsel).zitplekken,
    rijd: (sec: number) => void (weg += VAART_MS * sec),
  };
}

type Rijdend = ReturnType<typeof rijdend>;

function aanbod({ navigatie, stoelen }: Rijdend, ik: Stand, gaZitten = vi.fn()): Bedienbaar | null {
  const speler = { stand: () => ik, bezig: () => 'lopen' as const, stoel: () => null, gaZitten, staOp: () => {} };
  const bij = stoelenBij(stoelen(), ik);
  return kiesDing(maakZitten({ stoelen: () => bij, mensen: () => [], speler, navigatie }).dingen(), ik, navigatie, null);
}

describe.each(PROEFTREINEN)('%s, tijdens het rijden', (beeld) => {
  const trein = rijdend(beeld);
  const { plan, naarWereld, naarTrein, navigatie, rijd } = trein;

  test('overal in het gangpad waar een stoel naast je staat, kun je gaan zitten', () => {
    let geteld = 0;
    const mis: string[] = [];
    // De smalle gang langs een rolstoeltoilet telt niet mee: daar staan de stoelen om de hoek van een wand.
    const gangen = plan.vloeren.filter(({ soort, links, rechts }) => soort === 'gang' && links < 0 && rechts > 0);
    for (const { van, tot, begin } of gangen) {
      for (let langs = van + 0.1; langs < tot; langs += 0.8) {
        rijd(0.1);
        if (!plan.stoelen.some((een) => Math.hypot(een.langs - langs, een.opzij) < NAAST_M && Math.abs(een.hoogte - begin) < 0.3)) continue;
        geteld++;
        const ding = aanbod(trein, { ...naarWereld({ langs, opzij: 0, hoogte: begin }), hoek: geteld });
        if (ding?.handelingen()[0]?.naam !== 'Ga zitten') mis.push(`${langs.toFixed(1)} op ${begin}`);
      }
    }
    expect(geteld).toBeGreaterThan(20);
    expect(mis).toEqual([]);
  });

  test('je loopt gewoon door terwijl de trein rijdt', () => {
    const [gang] = plan.vloeren.filter(({ soort, van, tot }) => soort === 'gang' && tot - van > 4);
    let plek: TreinPlek = { langs: gang!.van + 0.6, opzij: 0, hoogte: gang!.begin };
    const begin = plek.langs;
    for (let i = 0; i < 20; i++) {
      const [ik, verder] = [naarWereld(plek), naarWereld({ ...plek, langs: plek.langs + 0.1 })];
      plek = naarTrein(navigatie.stap(ik, verder.x - ik.x, verder.z - ik.z));
      rijd(1 / 30);
    }
    expect(plek.langs - begin).toBeCloseTo(2, 1);
    expect(plek.hoogte).toBeCloseTo(gang!.begin, 2);
  });
});

test('de weg door een rijdende trein klopt, en naar buiten is er geen', () => {
  const { plan, naarWereld, naarTrein, navigatie, station } = rijdend('virm_4');
  const naast = (stoel: number) => naarWereld({ langs: plan.stoelen[stoel]!.langs, opzij: 0, hoogte: plan.stoelen[stoel]!.hoogte });
  const [van, naar] = [naast(10), naast(40)];
  const eind = naarTrein(navigatie.route(van, naar)!.at(-1)!);
  expect(eind.langs).toBeCloseTo(plan.stoelen[40]!.langs, 0);
  expect(navigatie.route(van, naarWereld({ langs: 20, opzij: 6, hoogte: 1 }))).toBeNull();
  expect(station.vloerBij(van)).toBeNull();
  const vloer = navigatie.vloerBij(van)!;
  expect([vloer.soort, vloer.hoogte(van.x, van.z)]).toEqual(['trein', expect.closeTo(van.y, 2)]);
});

test('wat je in de trein nodig hebt is al uitgezocht voordat je tikt', () => {
  const eersteTik = (vooraf: boolean) => {
    const { plan, mijn, naarWereld, navigatie } = rijdend('sng_3');
    let gevraagd = 0;
    for (const vloer of mijn.trein.lokaal.vloeren) {
      const { hoogte } = vloer;
      vloer.hoogte = (x, z) => (gevraagd++, hoogte(x, z));
    }
    const klok = vi.spyOn(performance, 'now');
    // Elke blik op de klok duurt even: zo hangt de proef niet af van hoe snel de computer is.
    let nu = 0;
    klok.mockImplementation(() => (nu += 0.05));
    for (let beeld = 0; vooraf && beeld < 4000; beeld++) navigatie.werk(2);
    klok.mockRestore();
    gevraagd = 0;
    const plek = (langs: number) => naarWereld({ langs, opzij: 0, hoogte: plan.instap });
    const [eerste, laatste] = [plan.deuren[0]!, plan.deuren.at(-1)!];
    expect(navigatie.route(plek((eerste.van + eerste.tot) / 2), plek((laatste.van + laatste.tot) / 2))).not.toBeNull();
    return gevraagd;
  };
  expect(eersteTik(true)).toBeLessThan(eersteTik(false) / 5);
});

test('met open deuren aan het perron, of zonder trein, beslist het station', () => {
  const trein = rijdend('sng_3');
  const plek = trein.naarWereld({ langs: 20, opzij: 0, hoogte: 0.8 });
  trein.mijn.fase = 'staat';
  trein.mijn.trein.deuren.dicht = false;
  expect(trein.navigatie.vloerBij(plek)).toBeNull();
  expect(metTreinvloer(trein.station, () => null).vloerBij(plek)).toBeNull();
});

test.each(['staat', 'weg', 'komt'])('met dichte deuren kun je gaan zitten als de trein "%s"', (fase) => {
  const trein = rijdend('virm_6');
  trein.mijn.fase = fase;
  for (const { langs, hoogte } of trein.plan.stoelen.filter((_, i) => i % 40 === 0)) {
    const gaZitten = vi.fn();
    const ik = { ...trein.naarWereld({ langs, opzij: 0, hoogte }), hoek: 0 };
    aanbod(trein, ik, gaZitten)!.handelingen()[0]!.doe();
    expect(Math.hypot(gaZitten.mock.calls[0]![0].x - ik.x, gaZitten.mock.calls[0]![0].z - ik.z)).toBeLessThan(1.5);
  }
});
