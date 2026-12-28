import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { maakNavigatie } from '../../navigatie';
import type { maakMaterialen } from '../../spoor/materialen';
import { ligtIn } from '../../spoor/wereld';
import { bouwStationswereld } from '../bouwStationswereld';
import type { UitgewerktStation } from '../typen';
import kaart from './testkaart.json';

const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
let station: UitgewerktStation;

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!;
});
afterAll(() => {
  station.opruimen();
  vi.restoreAllMocks();
});

const plek = (id: string) => station.plekken.find((deze) => deze.id === id)!;

test('van een ingang en van beide perrons loop je over de helling naar de straat', () => {
  const navigatie = maakNavigatie(station);
  const straat = plek('stalling-boven');
  expect(straat.y).toBe(0);
  const begin = [station.plekken.find(({ soort }) => soort === 'ingang')!, ...station.plekken.filter(({ soort }) => soort === 'wachtplek')];
  for (const van of [begin[0]!, ...['perron-1-2', 'perron-3-4'].map((id) => begin.find(({ vloer }) => vloer === id)!)]) {
    const route = navigatie.route(van, straat);
    expect(route, van.id).not.toBeNull();
    expect(route!.some((punt) => navigatie.vloerBij(punt)?.id === 'stallinghelling')).toBe(true);
  }
});

test('vanaf de helling kom je alleen met een kaart op de tussenverdieping, en door de vluchtdeuren nooit', () => {
  const dicht = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof, poortjesDicht: true })!;
  const navigatie = maakNavigatie(dicht);
  const vind = (id: string) => dicht.plekken.find((deze) => deze.id === id)!;
  const [straat, boven] = [vind('stalling-boven'), vind('vertrekbord-tussen')];
  expect(navigatie.route(straat, boven)).toBeNull();
  expect(navigatie.route(boven, straat)).toBeNull();
  for (const [van, naar] of [[straat, boven], [boven, straat]] as const) {
    const route = [van, ...navigatie.route(van, naar, { metKaart: true })!];
    // Ook tussen twee punten van de route kijken: een poortje is korter dan een recht stuk.
    const door = route.slice(1).some((tot, i) => Array.from({ length: 40 }, (_, k) => k / 40).some((deel) => {
      const uit = route[i]!;
      const [x, z] = [uit.x + (tot.x - uit.x) * deel, uit.z + (tot.z - uit.z) * deel];
      return dicht.vloeren.some(({ id, vlak }) => id.startsWith('stallingpoortje') && ligtIn([x, z], vlak));
    }));
    expect(door).toBe(true);
  }
  dicht.opruimen();
});

test('stap voor stap naar beneden, zonder sprong en niet harder dan een op vier', () => {
  const navigatie = maakNavigatie(station);
  const [boven, onder] = [plek('stalling-boven'), plek('stalling-onder')];
  const ver = Math.hypot(onder.x - boven.x, onder.z - boven.z);
  let hier = { x: boven.x, y: boven.y, z: boven.z };
  const stap = 0.1;
  for (let weg = 0; weg < ver - 0.2; weg += stap) {
    const na = navigatie.stap(hier, ((onder.x - boven.x) / ver) * stap, ((onder.z - boven.z) / ver) * stap);
    expect(Math.abs(na.y - hier.y)).toBeLessThan(stap / 4);
    hier = na;
  }
  expect(hier.y).toBeCloseTo(onder.y, 2);
});

test('in de stalling staan fietsen, en met je fiets aan de hand kom je er vanaf de straat', () => {
  const { stalling } = station;
  // De bron noemt hier geen huurfietsen, dus staan ze er niet.
  expect(stalling!.stalling.huur).toBe(false);
  const navigatie = maakNavigatie(station);
  const [boven, onder] = [plek('stalling-boven'), plek('stalling-onder')];
  const binnen = stalling!.naarWereld({ x: 55.5, y: 0, z: -30, hoek: 0 });
  expect(navigatie.route(boven, binnen)).not.toBeNull();
  for (let deel = 0.12; deel <= 1; deel += 0.02) {
    const [x, z] = [onder.x + (boven.x - onder.x) * deel, onder.z + (boven.z - onder.z) * deel];
    const y = navigatie.vloerBij({ x, y: onder.y + (boven.y - onder.y) * deel, z })!.hoogte(x, z);
    expect(stalling!.rijdbaar({ x, y, z }), String(deel)).toMatchObject({ soort: 'voetgebied' });
    expect(stalling!.rijdbaar({ x, y, z })!.hoogte).toBeCloseTo(y, 1);
  }
  expect(stalling!.rijdbaar(binnen)).not.toBeNull();
});

test('de straat is open waar je anders je hoofd stoot, en nergens anders', () => {
  const helling = station.vloeren.find(({ id }) => id === 'stallinghelling')!;
  const [boven, onder] = [plek('stalling-boven'), plek('stalling-onder')];
  for (let deel = 0.02; deel < 1; deel += 0.02) {
    const [x, z] = [onder.x + (boven.x - onder.x) * deel, onder.z + (boven.z - onder.z) * deel];
    const open = station.gaten.some((gat) => ligtIn([x, z], gat));
    // De onderkant van de straat ligt op 0,7 meter diep.
    if (!open && ligtIn([x, z], helling.vlak)) expect(-0.7 - helling.hoogte(x, z)).toBeGreaterThan(2.2);
  }
  // Twee voor de helling naar het plein, een voor die naar de Coenderstraat, een voor de trap van stalling 2,
  // en een waar de lage hal van de gemeente ligt.
  expect(station.gaten).toHaveLength(5);
});
