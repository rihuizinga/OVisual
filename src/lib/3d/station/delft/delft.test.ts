import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import type { maakMaterialen } from '../../spoor/materialen';
import { ligtIn } from '../../spoor/wereld';
import { bouwStationswereld } from '../bouwStationswereld';
import { maakNavigatie } from '../../navigatie';
import type { Navigatie, Plaats, Vloersoort } from '../../wereld/typen';
import type { Pleksoort, Stationswereld } from '../typen';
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
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof, voorzieningen })!;
});
afterAll(() => {
  station.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const perronvlak = (vloer: string) => station.perrons.find(({ id }) => id === vloer)!;
const plekken = (soort: Pleksoort) => station.plekken.filter((plek) => plek.soort === soort);
const wachtplek = (perron: string) => plekken('wachtplek').find(({ vloer }) => vloer === perron)!;
const zonder = (...soorten: Vloersoort[]) =>
  maakNavigatie({ vloeren: station.vloeren.filter(({ soort }) => !soorten.includes(soort)), hindernissen: station.hindernissen });
const soortenOp = (navigatie: Navigatie, route: readonly Plaats[]) => new Set(route.map((punt) => navigatie.vloerBij(punt)?.soort));

test('van elke ingang loop je naar beide perrons, via trappen en via roltrappen', () => {
  expect(plekken('ingang')).toHaveLength(5);
  for (const weg of ['trap', 'roltrap'] as const) {
    const navigatie = zonder('lift', weg === 'trap' ? 'roltrap' : 'trap');
    for (const ingang of plekken('ingang')) {
      for (const { id } of station.perrons)
        expect(navigatie.route(ingang, wachtplek(id)), `${ingang.id} naar ${id} per ${weg}`).not.toBeNull();
    }
  }
}, 60_000);

test('zonder trappen ga je met de lift, van elke ingang naar beide perrons', () => {
  const navigatie = zonder();
  for (const ingang of plekken('ingang')) {
    for (const { id } of station.perrons) {
      const route = navigatie.route(ingang, wachtplek(id), { zonderTrappen: true });
      expect(route, `${ingang.id} naar ${id}`).not.toBeNull();
      expect(soortenOp(navigatie, route!)).toContain('lift');
    }
  }
}, 60_000);

test('zonder trappen, roltrappen en liften is er geen sluipweg naar de perrons', () => {
  const navigatie = zonder('lift', 'trap', 'roltrap');
  for (const { id } of station.perrons) expect(navigatie.route(plekken('ingang')[0]!, wachtplek(id))).toBeNull();
});

test('elke plek in het station is te bereiken', () => {
  const navigatie = zonder();
  const begin = plekken('ingang')[0]!;
  expect(station.plekken.length).toBeGreaterThan(100);
  expect(station.plekken.filter((plek) => !navigatie.route(begin, plek)).map(({ id }) => id)).toEqual([]);
}, 60_000);

test('elke lift stopt op straat, op de tussenverdieping en op het perron', () => {
  expect(station.liften).toHaveLength(2);
  for (const lift of station.liften) {
    expect(lift.niveaus).toEqual([0, -4.2, -9]);
    for (const [niveau, y] of lift.niveaus.entries()) {
      expect(station.vloeren.some(({ id }) => id === `lift:${lift.id}:${niveau}`)).toBe(true);
      lift.roep(niveau);
      for (let t = 0; t < 400 && !lift.open(niveau); t++) station.ververs(0.25, { x: lift.x, y: -4, z: lift.z });
      expect(lift.open(niveau), `${lift.id} op ${y}`).toBe(true);
      expect(lift.hoogte()).toBeCloseTo(y, 1);
    }
  }
});

test('de lift rijdt door voor wie wacht, ook als de speler ver weg is of voor een andere deur staat', () => {
  const [lift] = station.liften;
  const deur = plekken('lift').find(({ id }) => id === `lift-${lift!.id}-boven`)!;
  for (const speler of [{ x: 400, y: 0, z: 400 }, deur]) {
    for (const niveau of [0, 2]) {
      lift!.roep(niveau);
      let t = 0;
      for (; t < 60 && !lift!.open(niveau); t += 0.1) station.ververs(0.1, speler);
      expect(lift!.open(niveau), `niveau ${niveau}`).toBe(true);
    }
  }
});

test('opruimen laat geleende materialen van het spoor heel', () => {
  const grind = new THREE.MeshStandardMaterial({ map: new THREE.Texture() });
  const geleend = new Proxy({ grind }, { get: (doel, naam) => (naam === 'grind' ? doel.grind : stof()) });
  const weg: string[] = [];
  grind.addEventListener('dispose', () => weg.push('materiaal'));
  grind.map!.addEventListener('dispose', () => weg.push('textuur'));
  bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof: geleend as unknown as typeof spoorstof })!.opruimen();
  expect(weg).toEqual([]);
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
  expect(ah).toMatchObject({ geschat: true, tijdGeschat: false });
  expect(ah.open()).toBe(true);
  vi.setSystemTime(new Date('2026-12-28T23:30:00Z'));
  expect(ah.open()).toBe(false);
  expect(bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!.winkels).toEqual([]);
});

test('een station dat nog niet is uitgewerkt geeft niets terug', () => {
  expect(bouwStationswereld(kaart as unknown as Plattegrond, 'UT', { spoorstof })).toBeNull();
});
