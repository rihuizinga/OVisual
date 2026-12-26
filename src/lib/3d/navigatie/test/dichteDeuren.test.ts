import { describe, expect, it } from 'vitest';
import { maakIndeling } from '../../winkel/indeling';
import { maakLoopdeel, PERRON_HOOGTE, TREINSTELSEL } from '../../trein/loopvlakken';
import { PROEFTREINEN, proefdeel } from '../../trein/plan/proeftrein';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Plaats, Vloer } from '../../wereld/typen';
import { beginRoute, maakNavigatie, volgRoute } from '../index';
import { delftseLift, NIVEAUS, plek } from './delftseLift';
import { maakToeval, vierkant, vloer } from './hulp';

type Deel = { vloeren: readonly Vloer[]; hindernissen: readonly Hindernis[] };

/** Dezelfde plek, maar gedraaid en verschoven: hoe de deur op het raster ligt mag niets uitmaken. */
const STANDEN = [0, 0.3, 0.79, 1.2].flatMap((draai) => [0, 0.37, 0.61].map((schuif) => ({ draai, schuif })));

function zetNeer({ vloeren, hindernissen }: Deel, { draai, schuif }: (typeof STANDEN)[number]) {
  const [cos, sin] = [Math.cos(draai), Math.sin(draai)];
  const naar = (x: number, z: number): [number, number] => [x * cos - z * sin + schuif, x * sin + z * cos + schuif * 1.7];
  const terug = (a: number, b: number): [number, number] => {
    const [x, z] = [a - schuif, b - schuif * 1.7];
    return [x * cos + z * sin, z * cos - x * sin];
  };
  const mee = (rand: readonly Punt[]) => rand.map(([x, z]) => naar(x, z));
  const navigatie = maakNavigatie({
    vloeren: vloeren.map((een) => ({
      ...een, vlak: mee(een.vlak), gaten: een.gaten?.map(mee), hoogte: (x: number, z: number) => een.hoogte(...terug(x, z)),
    })),
    hindernissen: hindernissen.map((een) => ({ ...een, vlak: mee(een.vlak) })),
  });
  return { navigatie, op: ({ x, y, z }: Plaats): Plaats => ({ x: naar(x, z)[0], y, z: naar(x, z)[1] }) };
}

/** Duwt een loper met alle macht naar het doel, met zijstapjes, en meldt hoe dichtbij hij komt. */
function dring({ stap }: ReturnType<typeof maakNavigatie>, van: Plaats, doel: Plaats, zaad: number): number {
  const toeval = maakToeval(zaad);
  let [hier, dichtst] = [van, Infinity];
  for (let i = 0; i < 300; i++) {
    const hoek = Math.atan2(doel.z - hier.z, doel.x - hier.x) + (toeval() - 0.5) * (i % 3 === 0 ? 5 : 1.5);
    const ver = 0.02 + toeval() * 0.35;
    hier = stap(hier, Math.cos(hoek) * ver, Math.sin(hoek) * ver);
    dichtst = Math.min(dichtst, Math.hypot(doel.x - hier.x, doel.z - hier.z) + Math.abs(doel.y - hier.y));
  }
  return dichtst;
}

/** Open: je komt er. Dicht: geen route, en ook wie duwt of al onderweg is komt er niet door. Beide kanten op. */
function keur(maak: (open: () => boolean) => Deel, a: Plaats, b: Plaats, standen = STANDEN) {
  const mis: string[] = [];
  for (const stand of standen) {
    let open = true;
    const { navigatie, op } = zetNeer(maak(() => open), stand);
    for (const kant of ['heen', 'terug']) {
      const [van, naar] = kant === 'heen' ? [op(a), op(b)] : [op(b), op(a)];
      open = true;
      const route = navigatie.route(van, naar);
      const meld = (wat: string) => mis.push(`${wat} ${JSON.stringify(stand)} ${kant}`);
      if (!route) { meld('open maar geen route'); continue; }
      open = false;
      if (navigatie.route(van, naar)) meld('route door dichte deur');
      const loper = beginRoute(van, route, 1.4);
      for (let i = 0; i < 300; i++) volgRoute(navigatie, loper, 1 / 15);
      const over = Math.hypot(loper.plek.x - naar.x, loper.plek.z - naar.z);
      if (over < 0.3) meld('doorgelopen');
      for (const zaad of [3, 8]) if (dring(navigatie, van, naar, zaad) < 0.3) meld('erdoor geduwd');
    }
  }
  expect(mis).toEqual([]);
}

const wand = (x1: number, z1: number, x2: number, z2: number): Hindernis => ({ vlak: vierkant(x1, z1, x2, z2), van: 0, tot: 2.5 });
const p = (x: number, z: number, y = 0): Plaats => ({ x, y, z });

describe('een dichte deur houdt iedereen tegen', () => {
  // Bij de wc en een poortje raken of overlappen de vloeren aan weerskanten elkaar onder de deur.
  it.each([0, 0.05, 0.4, -0.05])('van een wc of poortje, met %s meter overlap tussen de vloeren', (overlap) => {
    keur((open) => ({
      vloeren: [
        vloer('hal', 'hal', vierkant(-3, -4, 3, overlap / 2)),
        vloer('hok', 'hal', vierkant(-1, -overlap / 2, 1, 2)),
        vloer('deur', 'deur', vierkant(-0.5, -0.5, 0.5, 0.5), 0, { open }),
      ],
      hindernissen: [wand(-3, -0.06, -0.5, 0.06), wand(0.5, -0.06, 3, 0.06)],
    }), p(0.4, -2.5), p(0, 1.2));
  });

  it('van de poortjes in de winkel', () => {
    const maak = (open: () => boolean) => maakIndeling(
      { soort: 'supermarkt', breed: 9, diep: 11 } as Parameters<typeof maakIndeling>[0], maakToeval(4), { ingang: open, uitgang: open });
    const { plekken, sluis } = maak(() => true);
    expect(sluis).not.toBeNull();
    const binnen = maak(() => true).vakken.find(({ sta }) => sta.z < sluis!.z - 1.5)!.sta;
    expect(plekken).toBeDefined();
    keur(maak, p(0, 0.2), p(binnen.x, binnen.z));
  });

  it('van de lift, op elke verdieping', () => {
    NIVEAUS.forEach((y, i) => {
      const k = i === 2 ? -1 : 1;
      let open = true;
      const navigatie = maakNavigatie(delftseLift((niveau) => niveau === i && open));
      const [hal, cabine] = [plek(k * 3, 0.2, y), plek(0, 0, y)];
      open = false;
      for (const zaad of [1, 2, 3, 4]) {
        expect(dring(navigatie, hal, cabine, zaad)).toBeGreaterThan(0.5);
        expect(dring(navigatie, cabine, hal, zaad)).toBeGreaterThan(0.5);
      }
    });
  });
});

/** Van elke soort één lengte; de langere is dezelfde trein met meer bakken. */
const SOORTEN = PROEFTREINEN.filter((beeld, i) => beeld.split('_')[0] !== PROEFTREINEN[i - 1]?.split('_')[0]);

describe.each(SOORTEN)('in %s', (beeld) => {
  const { plan } = proefdeel(beeld);
  const indeling = { vloeren: plan.vloeren, deuren: plan.deuren, stoelen: plan.stoelen, bakken: plan.prullenbakken };
  const maak = (soort: 'deur' | 'wc') => (open: () => boolean) => {
    const trein = maakLoopdeel(TREINSTELSEL, indeling, {
      kant: 1, naam: 't', open: () => soort === 'wc' || open(), toiletOpen: () => soort === 'deur' || open(),
    });
    return { ...trein, vloeren: [...trein.vloeren, vloer('perron', 'perron', vierkant(-5, 1.62, plan.lengte + 5, 6), PERRON_HOOGTE)] };
  };
  const standen = STANDEN.filter((_, i) => i % 5 === 0);

  it('kom je niet door een dichte buitendeur', () => {
    const { van, tot } = plan.deuren[0]!;
    keur(maak('deur'), p((van + tot) / 2, 4, PERRON_HOOGTE), maak('deur')(() => true).zitplekken[0]!.gang, standen);
  });

  it('kom je niet in een bezet toilet', () => {
    const wc = plan.vloeren.find(({ soort }) => soort === 'toilet');
    const deur = plan.vloeren.find(({ soort }) => soort === 'toiletdeur');
    // In de oude intercity is deze drempel 23 centimeter breed; daar past niemand door.
    if (!wc || !deur || deur.tot - deur.van < 0.4) return;
    const binnen = p((wc.van + wc.tot) / 2, (wc.links + wc.rechts) / 2, wc.begin);
    keur(maak('wc'), maak('wc')(() => true).zitplekken[0]!.gang, binnen, standen);
  });
});
