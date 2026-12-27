import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import type { maakMaterialen } from '../../../spoor/materialen';
import { ligtIn } from '../../../spoor/wereld';
import { maakNavigatie } from '../../../navigatie';
import type { Navigatie, Plaats } from '../../../wereld/typen';
import { bouwStationswereld } from '../../bouwStationswereld';
import type { UitgewerktStation } from '../../typen';
import kaart from '../testkaart.json';
import { HAL, meetSporen } from '../plan';
import { BALIE, omtrek, opBalie, ZITBANKEN } from './plan';

const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
const plattegrond = kaart as unknown as Plattegrond;
const { stelsel } = meetSporen(plattegrond)!;
const plek = (x: number, z: number): Plaats => {
  const [wx, wz] = stelsel.naarWereld(...opBalie([x, z]));
  return { x: wx, y: 0, z: wz };
};
const rand = omtrek().map((punt) => stelsel.naarWereld(...opBalie(punt)));
let station: UitgewerktStation;
let navigatie: Navigatie;

beforeAll(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T11:00:00Z') });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(plattegrond, 'DT', { spoorstof })!;
  navigatie = maakNavigatie({ vloeren: station.vloeren, hindernissen: station.hindernissen });
});
afterAll(() => {
  station.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Loopt de route in kleine stappen na: nergens door de balie heen. */
function blijftErbuiten(route: readonly Plaats[]) {
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1]!, route[i]!];
    for (let t = 0; t <= 1; t += 0.05) expect(ligtIn([a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t], rand)).toBe(false);
  }
}

test('je loopt helemaal om de balie heen, en nooit erdoorheen', () => {
  const ring = Array.from({ length: 12 }, (_, i) => {
    const hoek = (i / 12) * Math.PI * 2;
    return plek(Math.sin(hoek) * 2.2, Math.cos(hoek) * 1.6);
  });
  ring.forEach((van, i) => {
    for (const verder of [1, 6]) {
      const route = navigatie.route(van, ring[(i + verder) % 12]!);
      expect(route, `${i} naar ${i + verder}`).not.toBeNull();
      blijftErbuiten([van, ...route!]);
    }
  });
});

test('van elke ingang kom je bij het loket', () => {
  const { loket } = station.informatie!;
  for (const ingang of station.plekken.filter(({ soort }) => soort === 'ingang')) {
    const route = navigatie.route(ingang, loket);
    expect(route, ingang.id).not.toBeNull();
    expect(Math.hypot(route!.at(-1)!.x - loket.x, route!.at(-1)!.z - loket.z), ingang.id).toBeLessThan(0.5);
    blijftErbuiten(route!);
  }
});

test('de medewerker zit binnen, de ander staat vrij ernaast, en de reiziger kijkt de medewerker aan', () => {
  const { zit, sta, loket, open } = station.informatie!;
  expect(ligtIn([zit.x, zit.z], rand)).toBe(true);
  expect(ligtIn([sta.x, sta.z], rand)).toBe(false);
  expect(navigatie.vloerBij(sta)?.soort).toBe('hal');
  expect(Math.cos(zit.hoek - loket.hoek)).toBeCloseTo(-1, 5);
  const ver = Math.hypot(zit.x - loket.x, zit.z - loket.z);
  const recht = [(loket.x - zit.x) / ver, (loket.z - zit.z) / ver];
  const voor = stelsel.naarWereld(...opBalie([0, 1]));
  const midden = stelsel.naarWereld(...opBalie([0, 0]));
  expect(recht[0]! * (voor[0] - midden[0]) + recht[1]! * (voor[1] - midden[1])).toBeCloseTo(1, 5);
  expect(open()).toBe(true);
  // Zelf kom je iets opzij aan, zodat je eigen figuur niet voor de medewerker staat; nog wel bij het loket.
  const aankomst = station.plekken.find(({ id }) => id === 'reisinformatie')!;
  const naast = Math.hypot(aankomst.x - loket.x, aankomst.z - loket.z);
  expect(naast).toBeGreaterThan(0.45);
  expect(naast).toBeLessThan(0.55);
  expect(navigatie.vloerBij(aankomst)?.soort).toBe('hal');
  // De staande medewerker staat aan de kant van de ingangen aan de oostkant.
  const oost = station.plekken.find(({ id }) => id === 'ingang-oost-midden')!;
  expect(Math.hypot(sta.x - oost.x, sta.z - oost.z)).toBeLessThan(Math.hypot(loket.x - oost.x, loket.z - oost.z));
});

test('de balie staat bij het glas, met verderop één brede bank langs het glas die je kunt bereiken', () => {
  // Drie delen tegen elkaar aan, en niets tussen de balie en de gevel.
  ZITBANKEN.slice(1).forEach(([, u], i) => expect(u - ZITBANKEN[i]![1]).toBeLessThan(2.4));
  expect(Math.max(...ZITBANKEN.map(([, u]) => u))).toBeLessThan(BALIE.u);
  for (const [v, u] of ZITBANKEN) {
    expect(ligtIn([v, u], HAL)).toBe(true);
    // Achter de balie langs blijft ruimte om te lopen.
    for (const [av, au] of omtrek().map(opBalie)) expect(Math.hypot(av - v, au - u)).toBeGreaterThan(1.2);
  }
  const achter = ZITBANKEN.map(([v, u]) => Math.hypot(v - BALIE.v, u - BALIE.u));
  expect(Math.min(...achter)).toBeLessThan(4);
  const banken = station.plekken.filter(({ id }) => id.startsWith('bank-'));
  expect(banken.length).toBeGreaterThanOrEqual(ZITBANKEN.length);
  for (const bank of banken) expect(navigatie.route(plek(0, 1.6), bank), bank.id).not.toBeNull();
});
