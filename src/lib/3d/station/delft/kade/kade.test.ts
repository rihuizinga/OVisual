import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { maakNavigatie } from '../../../navigatie';
import type { maakMaterialen } from '../../../spoor/materialen';
import { bouwStationswereld } from '../../bouwStationswereld';
import type { UitgewerktStation } from '../../typen';
import { meetSporen, TUSSEN_Y } from '../plan';
import kaart from '../testkaart.json';
import { KADEDEUR } from './deur';
import { kadeY, muurV, muurY, NOORD_U, padY, waterV, ZUID_U } from './lijn';
import { PEILHOOGTE } from '../../../omgeving/straat/typen';
import { DEK_Y, maakRuwbouw } from './ruwbouw';
import { KADEGATEN, kadeRijdbaar, opKade, ZUILEN } from './vlakken';
import { ligtIn } from '../../../spoor/wereld';

const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
const { naarWereld, naarLokaal } = meetSporen(kaart as unknown as Plattegrond)!.stelsel;
let station: UitgewerktStation;
let navigatie: ReturnType<typeof maakNavigatie>;

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!;
  navigatie = maakNavigatie(station);
});
afterAll(() => {
  station.opruimen();
  vi.restoreAllMocks();
});

const op = (v: number, u: number, y = kadeY(v, u)) => {
  const [x, z] = naarWereld(v, u);
  return { x, y, z };
};
const NOORD = () => op(waterV(-52) - 3, -52);
const ZUID = () => op(waterV(145) - 3, 145);
const ZAAL = () => op(22, 79, TUSSEN_Y);

/** Loopt een route echt af, in stapjes van een decimeter, met de regels van de wereld. */
function loop(van: { x: number; y: number; z: number }, naar: { x: number; y: number; z: number }, wens = {}) {
  const route = navigatie.route(van, naar, wens);
  expect(route).not.toBeNull();
  const spoor = [van];
  let hier = van;
  for (const doel of route!) {
    for (let stap = 0; stap < 4000; stap++) {
      const [dx, dz] = [doel.x - hier.x, doel.z - hier.z];
      const ver = Math.hypot(dx, dz);
      if (ver < 0.05) break;
      const deel = Math.min(1, 0.1 / ver);
      const nu = navigatie.stap(hier, dx * deel, dz * deel);
      if (Math.hypot(nu.x - hier.x, nu.z - hier.z) < 1e-3) break;
      hier = nu;
      spoor.push(hier);
    }
  }
  expect(Math.hypot(hier.x - naar.x, hier.z - naar.z)).toBeLessThan(0.4);
  expect(Math.abs(hier.y - naar.y)).toBeLessThan(0.2);
  return spoor;
}

test('je loopt van beide kanten van de gracht de stalling in en weer uit', () => {
  for (const buiten of [NOORD(), ZUID()]) {
    loop(buiten, ZAAL());
    loop(ZAAL(), buiten);
  }
  loop(NOORD(), ZUID());
});

test('over de trap loop je van de zuidelijke brug naar het pad en terug', () => {
  const [boven, onder] = [op(47.65, 90.55, 0), op(51.5, 104)];
  loop(boven, onder);
  loop(onder, boven);
});

test('nergens ligt een drempel tussen het pad, de doorgang en de zaal', () => {
  for (let u = 74; u < 84; u += 0.5) expect(kadeY(KADEDEUR[0][0], u)).toBeCloseTo(TUSSEN_Y, 5);
  expect(kadeY(30, NOORD_U)).toBeCloseTo(0, 5);
  expect(kadeY(60, ZUID_U)).toBeCloseTo(0, 5);
  // Een fietspad: nergens steiler dan ongeveer zeven op honderd.
  for (let u = NOORD_U; u < ZUID_U; u++) expect(Math.abs(padY(u + 1) - padY(u))).toBeLessThan(0.07);
});

test('onder het dek stoot je je hoofd niet, en nergens is het open terwijl er een straat hoort te liggen', () => {
  for (let u = NOORD_U + 1; u < ZUID_U; u++) {
    const v = muurV(u) - 2.5;
    if (!KADEGATEN.some((gat) => ligtIn([v, u], gat))) expect(DEK_Y - padY(u), `u ${u}`).toBeGreaterThan(2.1);
  }
});

test('fietsen kan op het hele pad en in de doorgang, maar niet door een zuil of het water', () => {
  for (let u = NOORD_U + 1; u < ZUID_U; u++) {
    const v = muurV(u) - 2;
    expect(kadeRijdbaar(v, padY(u), u), `u ${u}`).toMatchObject({ soort: 'fietspad' });
    expect(kadeRijdbaar(waterV(u) + 1, padY(u), u)).toBeNull();
  }
  expect(kadeRijdbaar(30, kadeY(30, 77), 77)).not.toBeNull();
  for (const [v, u] of ZUILEN) expect(kadeRijdbaar(v, kadeY(v, u), u)).toBeNull();
  // Wie op de brug fietst rijdt niet ineens over het pad eronder.
  expect(kadeRijdbaar(40, 0, 18)).toBeNull();
  const [x, z] = naarWereld(38, 34);
  expect(station.stalling!.rijdbaar({ x, y: padY(34), z })).toMatchObject({ soort: 'fietspad' });
});

test('op de kade sta je buiten, en in de stalling binnen', () => {
  expect(opKade(muurV(30) - 2, 30)).toBe(true);
  expect(opKade(20, 80)).toBe(false);
  expect(station.openlucht).toHaveLength(KADEGATEN.length);
});

test('de muur aan het water komt boven de gracht uit, en alles is in één keer te tekenen', () => {
  for (let u = NOORD_U; u < ZUID_U; u += 2) expect(Math.max(muurY(u), padY(u))).toBeGreaterThan(-2.2);
  const vorm = maakRuwbouw();
  const plek = vorm.getAttribute('position');
  expect(Array.from(plek.array).every(Number.isFinite)).toBe(true);
  expect(vorm.getAttribute('schemer').count).toBe(plek.count);
  expect(plek.count / 3).toBeLessThan(9000);
  expect(naarLokaal(naarWereld(40, 20))[0]).toBeCloseTo(40, 5);
});

test('met een rolstoel kom je van beide kanten over het pad in de stalling', () => {
  for (const buiten of [NOORD(), ZUID()]) loop(buiten, ZAAL(), { zonderTrappen: true });
});

test('aan beide einden loopt de bestrating door tot onder het wegdek, zonder kier', () => {
  const vorm = new THREE.Mesh(maakRuwbouw(), new THREE.MeshBasicMaterial());
  const straal = new THREE.Raycaster();
  const hoogte = (v: number, u: number) => {
    straal.set(new THREE.Vector3(v, 0.6, u), new THREE.Vector3(0, -1, 0));
    return straal.intersectObject(vorm)[0]?.point.y ?? -Infinity;
  };
  for (const [eind, naar] of [[NOORD_U, -1], [ZUID_U, 1]] as const) {
    for (const opzij of [1.5, 3, 5]) {
      const v = waterV(eind) - opzij;
      if (eind === NOORD_U && v < 19.5) continue;
      expect(hoogte(v, eind + naar * 0.02)).toBeCloseTo(0, 1);
      expect(hoogte(v, eind + naar * 0.7)).toBeGreaterThan(PEILHOOGTE.laag);
      expect(hoogte(v, eind + naar * 1.38)).toBeLessThan(PEILHOOGTE.laag);
    }
  }
});
