import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import type { maakMaterialen } from '../../spoor/materialen';
import { ligtIn } from '../../spoor/wereld';
import { bouwStationswereld } from '../bouwStationswereld';
import { verken } from '../loopproef';
import type { Stationswereld } from '../typen';
import kaart from './testkaart.json';

const altijd = [1, 2, 3, 4, 5, 6, 7].map((dag) => ({ dag, van: '06:00', tot: '22:00', volgendeDag: false }));
const NAMEN = [
  'AH to go',
  'Kiosk',
  'Starbucks',
  'Smullers',
  'The Döner Company',
  'GWK Travelex',
  'Toilet',
  'Bagagekluizen',
  'Watertappunt',
];
const voorzieningen: Voorziening[] = NAMEN.map((naam) => ({
  id: naam,
  naam,
  soort: 'eten',
  plek: null,
  omschrijving: '',
  kleur: null,
  uren: altijd,
}));
const stof = () => new THREE.MeshStandardMaterial();
/** De tests hebben geen tekenvel, dus krijgt elk materiaal een effen versie. */
const spoorstof = new Proxy({}, { get: () => stof() }) as ReturnType<typeof maakMaterialen>;
let station: Stationswereld;

beforeAll(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T11:00:00Z') });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof, voorzieningen });
});
afterAll(() => {
  station.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const ingang = () => station.plekken.find(({ id }) => id === 'ingang-oost-midden')!;
const perronvlak = (vloer: string) => station.perrons.find(({ id }) => id === vloer)!;

test('van buiten kom je lopend op elke plek, zonder lift', () => {
  const weg = verken(station, ingang(), ['lift']);
  const dichtbij = station.plekken.filter(({ x, z }) => Math.hypot(x - ingang().x, z - ingang().z) < 85);
  expect(dichtbij.length).toBeGreaterThan(50);
  expect(dichtbij.filter((plek) => !weg.komtBij(plek)).map(({ id }) => id)).toEqual([]);
}, 60_000);

test('zowel via trappen als via roltrappen kom je op beide perrons', () => {
  for (const zonder of ['roltrap', 'trap'] as const) {
    const weg = verken(station, ingang(), ['lift', zonder]);
    for (const { id } of station.perrons) {
      expect(
        station.plekken.some((plek) => plek.vloer === id && plek.soort === 'wachtplek' && weg.komtBij(plek)),
        `${id} zonder ${zonder}`,
      ).toBe(true);
    }
  }
}, 60_000);

test('zonder trappen, roltrappen en liften is er geen sluipweg naar de perrons', () => {
  const weg = verken(station, ingang(), ['lift', 'trap', 'roltrap']);
  expect(weg.aantal).toBeGreaterThan(5000);
  expect(station.plekken.filter(({ y }) => y < -1).some((plek) => weg.komtBij(plek))).toBe(false);
}, 60_000);

test('elke lift stopt op straat, op de tussenverdieping en op het perron', () => {
  expect(station.liften).toHaveLength(2);
  for (const lift of station.liften) {
    expect(lift.stops.map(({ y }) => y)).toEqual([0, -4.2, -9]);
    for (const [i, { y }] of lift.stops.entries()) {
      lift.roep(y);
      for (let t = 0; t < 400 && !lift.stops[i]!.open(); t++) station.ververs(0.25, { x: lift.x, y: -4, z: lift.z });
      expect(lift.stops[i]!.open(), `${lift.id} op ${y}`).toBe(true);
      expect(lift.hoogte()).toBeCloseTo(y, 1);
    }
  }
});

test('alles op een perron staat minstens anderhalve meter van de rand', () => {
  const meubels = station.hindernissen.filter(({ van, tot }) => van > -9.1 && van < -8.5 && tot < -5.5);
  let geteld = 0;
  for (const { vlak: rand } of station.perrons) {
    for (const { vlak } of meubels.filter((deel) => ligtIn(deel.vlak[0]!, rand))) {
      geteld++;
      for (const [x, z] of vlak) {
        for (let hoek = 0; hoek < 6.28; hoek += 0.4)
          expect(ligtIn([x + Math.cos(hoek) * 1.45, z + Math.sin(hoek) * 1.45], rand)).toBe(true);
      }
    }
  }
  expect(geteld).toBeGreaterThan(40);
});

test('plekken en zitplaatsen liggen op hun vloer', () => {
  for (const { id, x, y, z, vloer } of station.plekken) {
    const eigen = station.vloeren.find((deel) => deel.id === vloer);
    expect(eigen, `${id} op ${vloer}`).toBeDefined();
    expect(ligtIn([x, z], eigen!.vlak), id).toBe(true);
    expect(eigen!.gaten?.some((gat) => ligtIn([x, z], gat)) ?? false, id).toBe(false);
    expect(eigen!.hoogte(x, z)).toBeCloseTo(y, 1);
  }
  expect(station.zitplekken.length).toBeGreaterThan(60);
  expect(perronvlak('perron-1-2').sporen).toEqual(['1', '2']);
});

test('een winkel is alleen open op zijn eigen tijden, en zonder gegevens is er geen', () => {
  const ah = station.winkels.find(({ naam }) => naam === 'AH to go')!;
  expect(ah).toMatchObject({ geschat: true });
  expect(ah.open()).toBe(true);
  vi.setSystemTime(new Date('2026-12-28T23:30:00Z'));
  expect(ah.open()).toBe(false);
  expect(bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof }).winkels).toEqual([]);
});
