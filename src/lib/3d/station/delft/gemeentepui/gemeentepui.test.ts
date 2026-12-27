import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import type { maakMaterialen } from '../../../spoor/materialen';
import { maakNavigatie } from '../../../navigatie';
import type { Plaats } from '../../../wereld/typen';
import { bouwStationswereld } from '../../bouwStationswereld';
import type { UitgewerktStation } from '../../typen';
import kaart from '../testkaart.json';
import { DRAAIDEUR, KAP_M, maakTrommelmaat, TROMMEL_HOOG } from '../ingang/draaideur/maten';
import { KOLOMMEN } from '../plafond/vorm';
import { meetSporen } from '../plan';
import { BOOG, boogrand, GEMEENTEDEUREN, NAAD_V, PUI_V, RUIMTE, WEST_V } from './plan';

const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
const plattegrond = kaart as unknown as Plattegrond;
const { stelsel } = meetSporen(plattegrond)!;
const plek = (v: number, u: number): Plaats => {
  const [x, z] = stelsel.naarWereld(v, u);
  return { x, y: 0, z };
};
let station: UitgewerktStation;

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(plattegrond, 'DT', { spoorstof })!;
});
afterAll(() => {
  station.opruimen();
  vi.restoreAllMocks();
});

test('de draaideur past in de boog, en de gewone deur staat ernaast', () => {
  const [draai, gewoon] = GEMEENTEDEUREN as [(typeof GEMEENTEDEUREN)[number], (typeof GEMEENTEDEUREN)[number]];
  for (const kant of [-1, 1]) expect(boogrand(draai.u + kant * draai.straal)[1]).toBeGreaterThan(TROMMEL_HOOG + KAP_M * 0.5);
  expect(gewoon.u - draai.u).toBeGreaterThan(draai.straal + 0.6);
  expect(boogrand(gewoon.u + 0.6)[1]).toBeGreaterThan(2.7);
  expect(PUI_V + draai.straal * 0.53).toBeLessThan(WEST_V);
});

test('de boog raakt de vloer binnen de ruimte erachter, en er staat een zuil voor', () => {
  expect(boogrand(BOOG.u)[1]).toBeCloseTo(3.3, 5);
  expect(boogrand(BOOG.u + BOOG.half)).toEqual([BOOG.midden, BOOG.midden]);
  expect(BOOG.u - BOOG.half).toBeGreaterThan(RUIMTE.van);
  expect(BOOG.u + BOOG.half).toBeLessThan(RUIMTE.tot);
  expect(KOLOMMEN.some(([v, u]) => v - WEST_V < 8 && v > WEST_V && Math.abs(u - BOOG.u) < 1.5)).toBe(true);
});

test('van de hal loop je naar de gemeente en terug: door de draaideur, of door de gewone deur', () => {
  const hal = plek(-17.2, -8);
  const [v, u] = maakTrommelmaat(GEMEENTEDEUREN[0]!).midden;
  const vast = maakNavigatie({ vloeren: station.vloeren, hindernissen: station.hindernissen });
  // Ook wie midden in een van de helften staat, komt er in de looprichting uit.
  expect(vast.route(plek(v - 0.8, u - 0.75), plek(v - 2.2, u - 1)), 'naar de gemeente').not.toBeNull();
  expect(vast.route(plek(v + 0.8, u + 0.75), hal), 'naar de hal').not.toBeNull();
  const doel = station.plekken.find(({ id }) => id === 'gemeente')!;
    for (const gewoon of [false, true]) {
    const vloeren = station.vloeren.filter(({ id }) => !gewoon || !id.startsWith(DRAAIDEUR));
    const navigatie = maakNavigatie({ vloeren, hindernissen: station.hindernissen });
    for (const [van, naar] of [[hal, doel], [doel, hal]] as const) {
      const route = navigatie.route(van, naar);
      expect(route).not.toBeNull();
      const eind = route!.at(-1)!;
      expect(Math.hypot(eind.x - naar.x, eind.z - naar.z)).toBeLessThan(0.4);
    }
    expect(navigatie.route(hal, plek(NAAD_V + 0.4, -12.4)), 'over het bordes').not.toBeNull();
  }
});
