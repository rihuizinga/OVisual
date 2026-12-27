import { describe, expect, test } from 'vitest';
import { beginRoute, maakNavigatie, volgRoute } from '../navigatie';
import type { Punt } from '../spoor/spoorpad';
import type { Plaats, Vloer } from '../wereld/typen';
import { maakLoopdeel, PERRON_HOOGTE, TREINSTELSEL, WAND, type Stelsel } from './loopvlakken';
import { PROEFTREINEN, proefdeel } from './plan/proeftrein';
import { vindRolstoelplekken } from './plan/rolstoelplek';
import { toiletwanden } from './plan/toilet';

/** Zo breed moet een doorgang zijn; naar een toilet voor een rolstoel nog wat ruimer. */
const [VRIJ_M, VRIJ_RUIM_M] = [0.6, 0.7];
/** Groter mag het gat tussen perron en deurvloer van Navigatie niet zijn. */
const KIER_M = 0.1;
/** Afstand van het midden van de trein tot de perronrand. */
const RAND_M = 1.55;

/** Hoe de trein op het raster van Navigatie ligt: overal moet je erin kunnen, waar hij ook stilstaat. */
const LIGGINGEN = [[0.21, 0.17, 0], [0.33, 0.05, 0.35], [0.07, 0.43, 1.1]] as const;
type Ligging = readonly [dx: number, dz: number, hoek: number];

function gedraaid([dx, dz, hoek]: Ligging): Stelsel {
  const [c, s] = [Math.cos(hoek), Math.sin(hoek)];
  return {
    naar: (langs, opzij, y) => ({ x: langs * c - opzij * s + dx, y, z: langs * s + opzij * c + dz }),
    terug: (x, z) => ({ langs: (x - dx) * c + (z - dz) * s, opzij: (z - dz) * c - (x - dx) * s }),
    hoek: () => 0,
    spoorhoogte: 0,
  };
}

/** Een trein aan een perron, met alle deuren open. */
function aanPerron(beeld: string, ligging: Ligging) {
  const { plan } = proefdeel(beeld);
  const stelsel = gedraaid(ligging);
  const indeling = {
    vloeren: plan.vloeren, deuren: plan.deuren, stoelen: plan.stoelen, bakken: [...plan.prullenbakken, ...toiletwanden(plan)],
    rolstoel: vindRolstoelplekken(beeld, plan),
  };
  const trein = maakLoopdeel(stelsel, indeling, { kant: 1, naam: 't', open: () => true });
  const rand = [[-5, RAND_M], [plan.lengte + 5, RAND_M], [plan.lengte + 5, 8], [-5, 8]] as const;
  const perron: Vloer = {
    id: 'perron', soort: 'perron', hoogte: () => PERRON_HOOGTE,
    vlak: rand.map(([langs, opzij]): Punt => {
      const { x, z } = stelsel.naar(langs, opzij, 0);
      return [x, z];
    }),
  };
  return { plan, stelsel, trein, navigatie: maakNavigatie({ vloeren: [perron, ...trein.vloeren], hindernissen: trein.hindernissen }) };
}

/** Loopt echt over de vloeren; geeft terug hoe ver van het doel iemand uitkomt. */
function loop(navigatie: ReturnType<typeof maakNavigatie>, van: Plaats, naar: Plaats): number {
  const route = navigatie.route(van, naar);
  if (!route) return Infinity;
  const loper = beginRoute(van, route, 1.4, 0);
  for (let i = 0; i < 4000 && volgRoute(navigatie, loper, 0.05) === 'onderweg'; i++);
  return Math.hypot(loper.plek.x - naar.x, loper.plek.z - naar.z);
}

describe.each(PROEFTREINEN)('%s', (beeld) => {
  const { plan } = proefdeel(beeld);
  const treinen = LIGGINGEN.map((ligging) => aanPerron(beeld, ligging));
  const midden = ({ van, tot }: { van: number; tot: number }) => (van + tot) / 2;

  test('elke deur is breed genoeg en de deurvloer sluit aan op het perron', () => {
    const recht = maakLoopdeel(TREINSTELSEL, { ...plan, bakken: [] }, { kant: 1, naam: 't', open: () => true });
    for (const { vlak } of recht.vloeren.filter(({ id }) => id.startsWith('t-deur-'))) {
      const [langs, opzij] = [vlak.map(([x]) => x), vlak.map(([, z]) => z)];
      expect(Math.max(...langs) - Math.min(...langs)).toBeGreaterThanOrEqual(VRIJ_M);
      expect(Math.max(...opzij) - RAND_M).toBeGreaterThanOrEqual(-KIER_M);
      expect(Math.min(...opzij)).toBeLessThan(WAND - KIER_M);
    }
  });

  test('door elke deur kun je van het perron naar een stoel lopen', () => {
    for (const { stelsel, trein, navigatie } of treinen) {
      for (const deur of plan.deuren) {
        const van = stelsel.naar(midden(deur), 3.5, PERRON_HOOGTE);
        const ver = ({ x, z }: Plaats) => Math.hypot(x - van.x, z - van.z);
        const stoel = trein.zitplekken.map(({ gang }) => gang).sort((a, b) => ver(a) - ver(b))[0]!;
        expect(loop(navigatie, van, stoel)).toBeLessThan(0.3);
      }
    }
  });

  test('van het perron kom je op elke rolstoelplek, en er weer af', () => {
    for (const { stelsel, trein, navigatie } of treinen) {
      for (const plek of trein.rolstoelplekken) {
        const buiten = stelsel.naar(stelsel.terug(plek.x, plek.z).langs, 3.5, PERRON_HOOGTE);
        expect(loop(navigatie, buiten, plek)).toBeLessThan(0.3);
        expect(loop(navigatie, plek, buiten)).toBeLessThan(0.3);
        // Eenmaal door de deur past een rolstoel: overal 0,9 meter breed, zoals Navigatie rekent.
        const deur = stelsel.naar(stelsel.terug(plek.x, plek.z).langs, 0.9, plan.instap);
        expect(navigatie.route(deur, plek, { rolstoel: true })).not.toBeNull();
      }
    }
  });

  test('met een rolstoel ook, behalve in de DDZ: daar gaat het bij de deur met een trapje', () => {
    for (const { stelsel, trein, navigatie } of treinen) {
      for (const plek of trein.rolstoelplekken) {
        const buiten = stelsel.naar(stelsel.terug(plek.x, plek.z).langs, 3.5, PERRON_HOOGTE);
        for (const [van, naar] of [[buiten, plek], [plek, buiten]] as const) {
          expect(navigatie.route(van, naar, { rolstoel: true }) !== null).toBe(!beeld.startsWith('ddz'));
        }
      }
    }
  });

  test('van de voorste en de achterste deur kom je bij elke stoel, ook als de trein recht op het raster ligt', () => {
    const { stelsel, trein, navigatie } = aanPerron(beeld, [0, 0, 0]);
    for (const deur of [plan.deuren.at(-1)!, plan.deuren[0]!]) {
      const van = stelsel.naar(midden(deur), 0, plan.instap);
      const stoelen = trein.zitplekken.filter((_, i) => i % 9 === 0);
      expect(stoelen.filter(({ gang }) => !navigatie.route(van, gang)).map(({ id }) => id)).toEqual([]);
    }
  });

  test('elk toilet heeft een doorgang waar je doorheen past, en je loopt er echt in en uit', () => {
    plan.toiletten.forEach((wc, nummer) => {
      const breedtes = plan.vloeren.filter(({ toilet }) => toilet === nummer).map(({ van, tot }) => tot - van);
      expect(Math.max(...breedtes)).toBeGreaterThanOrEqual(wc.ruim ? VRIJ_RUIM_M : VRIJ_M);
      const vloer = plan.vloeren.find(({ soort, van, tot }) => soort === 'toilet' && van >= wc.van && tot <= wc.tot)!;
      const deur = [...plan.deuren].sort((a, b) => Math.abs(a.van - wc.van) - Math.abs(b.van - wc.van))[0]!;
      for (const { stelsel, navigatie } of treinen) {
        const binnen = stelsel.naar(midden(vloer), (vloer.links + vloer.rechts) / 2, vloer.begin);
        const buiten = stelsel.naar(midden(deur), 3.5, PERRON_HOOGTE);
        expect(loop(navigatie, buiten, binnen)).toBeLessThan(0.3);
        expect(loop(navigatie, binnen, buiten)).toBeLessThan(0.3);
      }
    });
  });
});
