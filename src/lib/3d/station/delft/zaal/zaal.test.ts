import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { linksom, rijvak, ZAALVAKKEN } from '../../../fiets';
import { maakRijen, REK_DIEP_M } from '../../../fiets/stalling/opstelling';
import { verschuif } from '../../../fiets/stalling/rijroute';
import { plaatvak } from '../../../fiets/stalling/zaalborden';
import { maakNavigatie } from '../../../navigatie';
import type { maakMaterialen } from '../../../spoor/materialen';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Plaats } from '../../../wereld/typen';
import { bouwStationswereld } from '../../bouwStationswereld';
import type { UitgewerktStation } from '../../typen';
import kaart from '../testkaart.json';
import { BOVEN_M, HALF_M, hoogteOp, MOND_M, opBaan, plekOp, ZAALDEUR } from './baan';
import { maakZaalplan, naarZaal } from './plan';
import { RIJEN } from './rijen';

const plan = maakZaalplan();
const opstelling = maakRijen(plan.blokken);
const vakVan = ({ van, tot, voor, achter }: (typeof opstelling.rekken)[number]) => {
  const diep = voor + Math.sign(achter - voor) * REK_DIEP_M;
  return { x: [van, tot], z: [Math.min(voor, diep), Math.max(voor, diep)] } as const;
};

describe('het plan', () => {
  test('telt ongeveer de vijfduizend plekken die er echt zijn', () => {
    expect(opstelling.plekken.length).toBeGreaterThan(4700);
    expect(opstelling.plekken.length).toBeLessThan(5300);
    expect(new Set(opstelling.plekken.map(({ id }) => id)).size).toBe(opstelling.plekken.length);
    expect(opstelling.plekken.some(({ id }) => id === plan.begin)).toBe(true);
  });

  test('geen rek staat door een muur, een ander rek, een zuil of op de fietsroute', () => {
    const streep = verschuif(plan.route.rand, 1.37);
    const vakken = opstelling.rekken.map(vakVan);
    vakken.forEach(({ x, z }, i) => {
      for (let deel = 0; deel <= 1; deel += 0.05) for (const op of [z[0] + 0.02, z[1] - 0.02]) {
        const punt: Punt = [x[0] + (x[1] - x[0]) * deel, op];
        expect(ligtIn(punt, plan.omtrek), `${opstelling.rekken[i]!.gang} ${punt.join()}`).toBe(true);
        expect(ligtIn(punt, streep), opstelling.rekken[i]!.gang).toBe(false);
      }
      for (const ander of vakken.slice(i + 1)) {
        const samen = (a: readonly number[], b: readonly number[]) => Math.min(a[1]!, b[1]!) - Math.max(a[0]!, b[0]!) > 0.02;
        expect(samen(x, ander.x) && samen(z, ander.z)).toBe(false);
      }
    });
  });

  test('de borden noemen elke rij en liggen op het vel niet over elkaar', () => {
    expect(RIJEN.map(({ rij }) => Number(rij)).sort((a, b) => a - b)).toEqual([3, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
    expect(plan.blokken.map(({ letter }) => letter)).toEqual(RIJEN.flatMap(({ rij, delen }) => delen.map((deel) => rij + deel)));
    const vakken = [
      ...Object.values(ZAALVAKKEN), ...plan.blokken.map((_, i) => plaatvak(i)),
      ...RIJEN.flatMap((_, i) => [rijvak(i, 'links'), rijvak(i, 'rechts')]),
    ];
    vakken.forEach(([x, y, b, h], i) => {
      expect(x + b <= 1024 && y + h <= 2200).toBe(true);
      for (const [x2, y2, b2, h2] of vakken.slice(i + 1)) {
        expect(x < x2 + b2 && x2 < x + b && y < y2 + h2 && y2 < y + h, `${x},${y} en ${x2},${y2}`).toBe(false);
      }
    });
  });

  test('het zebrapad heeft twintig strepen op de route, en geen zuil staat erop', () => {
    const { zebra, rand, kolommen } = plan.route;
    expect(zebra).toHaveLength(20);
    for (const [[x1, z1], [x2, z2]] of zebra) {
      for (const hoek of [[x1, z1], [x2, z1], [x2, z2], [x1, z2]] satisfies Punt[]) expect(ligtIn(hoek, rand), hoek.join()).toBe(true);
      for (const [x, z] of kolommen) {
        const buiten = (op: number, a: number, b: number) => Math.max(Math.min(a, b) - op, 0, op - Math.max(a, b));
        expect(Math.hypot(buiten(x, x1, x2), buiten(z, z1, z2))).toBeGreaterThan(0.55);
      }
    }
  });

  test('de route ligt binnen de zaal, linksom, en komt uit bij de westdeur', () => {
    expect(linksom(plan.route.rand)).toEqual(plan.route.rand);
    for (const punt of plan.route.rand) expect(ligtIn(punt, plan.omtrek), punt.join()).toBe(true);
    for (const punt of ZAALDEUR) expect(plan.omtrek).toContainEqual(naarZaal(punt));
  });
});

test('de baan klimt zonder sprong en nergens harder dan een op twaalf', () => {
  for (let s = -1; s < BOVEN_M + 1; s += 0.1) {
    const stap = hoogteOp(s + 0.1) - hoogteOp(s);
    expect(stap).toBeGreaterThanOrEqual(0);
    expect(stap).toBeLessThan(0.1 / 12);
  }
  const { s, d } = opBaan(plekOp(20, 1.5));
  expect([s, d]).toEqual([expect.closeTo(20), expect.closeTo(1.5)]);
});

describe('in het station', () => {
  let station: UitgewerktStation;
  beforeAll(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
    station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!;
  });
  afterAll(() => {
    station.opruimen();
    vi.restoreAllMocks();
  });

  const plek = (id: string) => station.plekken.find((deze) => deze.id === id)!;
  /** Loopt de route echt, stap voor stap; geeft terug hoe ver je aan het eind van het doel bent. */
  function loop(navigatie: ReturnType<typeof maakNavigatie>, van: Plaats, naar: Plaats) {
    const route = navigatie.route(van, naar);
    expect(route).not.toBeNull();
    let hier: Plaats = { x: van.x, y: van.y, z: van.z };
    for (const doel of route!) for (let i = 0; i < 4000; i++) {
      const [dx, dz] = [doel.x - hier.x, doel.z - hier.z];
      const ver = Math.hypot(dx, dz);
      if (ver < 0.12) break;
      const na = navigatie.stap(hier, (dx / ver) * 0.1, (dz / ver) * 0.1);
      if (Math.hypot(na.x - hier.x, na.z - hier.z) < 0.002) break;
      hier = na;
    }
    return Math.hypot(naar.x - hier.x, naar.z - hier.z);
  }

  test('naar elke gang loop je vanaf de Coenderstraat en vanaf de poortjes', () => {
    const navigatie = maakNavigatie(station);
    for (const { letter, van, tot, z } of plan.blokken) {
      const doel = station.stalling!.naarWereld({ x: (van + tot) / 2, y: 0, z, hoek: 0 });
      for (const begin of ['stalling-west', 'stalling-onder'])
        expect(loop(navigatie, plek(begin), doel), `${begin} ${letter}`).toBeLessThan(0.4);
    }
  });

  test('je loopt door de deur van Fiets & Service naar de pomp en de toonbank, ook met je fiets aan de hand', () => {
    const navigatie = maakNavigatie(station);
    const { bedienbaar, naarWereld, rijdbaar } = station.stalling!;
    const bij = ([v, u]: Punt) => {
      const [x, z] = naarZaal([v, u]);
      return naarWereld({ x, y: 0, z, hoek: 0 });
    };
    const pomp = bedienbaar.find(({ id }) => id === 'stalling-pomp')!;
    const doelen = { pomp: pomp.sta!(), toonbank: bij([26, 89.7]) };
    for (const begin of ['stalling-west', 'stalling-onder']) for (const [naam, doel] of Object.entries(doelen))
      expect(loop(navigatie, plek(begin), doel), `${begin} ${naam}`).toBeLessThan(0.4);
    for (const punt of [[18, 83.5], [20.8, 84.6], [21.3, 85.8], [21.3, 88], [19.5, 90.5]] satisfies Punt[])
      expect(rijdbaar({ ...bij(punt), y: -4.2 }), punt.join()).not.toBeNull();
    // Naast de deur is glas: daar kom je niet doorheen.
    const dwars = Array.from({ length: 12 }, (_, i) => rijdbaar({ ...bij([28, 83.2 + i * 0.08]), y: -4.2 }));
    expect(dwars.filter((grond) => !grond).length).toBeGreaterThan(1);
  });

  test('je fietst van straat tot op de oranje route zonder af te stappen', () => {
    const { stalling } = station;
    const naarWereld = ([v, u]: Punt, y: number) => {
      const [x, z] = naarZaal([v, u]);
      return { ...stalling!.naarWereld({ x, y: 0, z, hoek: 0 }), y };
    };
    for (const d of [0.9, 0, -1]) for (let s = BOVEN_M; s > 0; s -= 0.2) {
      const hoogte = hoogteOp(s);
      const grond = stalling!.rijdbaar(naarWereld(plekOp(s, d), hoogte));
      expect(grond, `${s} ${d}`).toMatchObject({ soort: 'fietspad', hoogte: expect.closeTo(hoogte, 1) });
    }
    const binnen: Punt[] = [plekOp(0, 0), [-16.5, 93], [-14, 86], [-6, 84.3], [4, 83.6], [9, 83], [14, 81], [17.5, 79], [21.5, 78.8]];
    binnen.slice(1).forEach((tot, i) => {
      const van = binnen[i]!;
      for (let deel = 0; deel <= 1; deel += 0.04) {
        const punt: Punt = [van[0] + (tot[0] - van[0]) * deel, van[1] + (tot[1] - van[1]) * deel];
        expect(stalling!.rijdbaar(naarWereld(punt, -4.2)), punt.join()).toMatchObject({ soort: 'fietspad' });
      }
    });
    expect(stalling!.rijdbaar(naarWereld(plekOp(36, HALF_M + 0.5), hoogteOp(36)))).toBeNull();
  });

  test('de straat is open boven de helling, en in de tunnel stoot je je hoofd niet', () => {
    const vloer = station.vloeren.find(({ id }) => id === 'stallinguitgang')!;
    const boven = plek('stalling-west');
    expect(station.gaten.some((gat) => ligtIn([boven.x, boven.z], gat))).toBe(true);
    expect(vloer.hoogte(boven.x, boven.z)).toBeCloseTo(0, 2);
    expect(-0.82 - hoogteOp(MOND_M)).toBeGreaterThan(2.6);
  });
});
