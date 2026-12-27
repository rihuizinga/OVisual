import { expect, test } from 'vitest';
import kaart from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { pakUit } from '@/lib/wegen/inpakken';
import { ligtOp, maakZoeker } from '../../straat/kaart/zoekGrond';
import { leesKaart } from '../../straat/kaart/leesKaart';
import { maakVorm, type Bak } from '../stationsplein/bak';
import { strooi } from '../stationsplein/planten';
import { legTuin } from './legTuin';
import { STRAATHOOGTE_DEEL } from '../../straat/hoogte/straathoogte';
import { maakOpgangen, opgangvloeren, tuinbolling } from './opgang';
import { kiesTuin, TUIN_HOOG_M, PARASOLS, spanten, tuinhindernissen, TUINPLANTEN } from './tuin';

const bestand = kaart as unknown as Kaartbestand;
const grond = pakUit(bestand.grond);
const midden = bestand.plattegrond.station;
const delen = leesKaart([...grond.wegdelen, ...grond.terrein], midden);
const tuin = kiesTuin(delen, midden)!;

test('vindt de plantvakken en de negen lichtkoepels op de echte kaart, en nergens anders', () => {
  expect(tuin.bedden).toHaveLength(14);
  expect(tuin.koepels).toHaveLength(9);
  expect(kiesTuin(delen, { lat: 52.089, lng: 5.11 })).toBeNull();
});

test('de paden blijven vrij: op het grind staat alleen het terras', () => {
  const zoek = maakZoeker(delen.filter(({ ringen }) => ringen[0]));
  const [hx, hz] = tuin.hoek;
  const plekken: (readonly [number, number])[] = tuinhindernissen(tuin).slice(tuin.bedden.length)
    .map(({ vlak }) => [(vlak[0]![0] + vlak[2]![0]) / 2, (vlak[0]![1] + vlak[2]![1]) / 2]);
  for (const [x, z] of plekken) {
    if (zoek([x, z])?.soort !== 'grind') continue;
    const terras = PARASOLS.some(([px, pz]) => Math.hypot(hx + px - x, hz + pz - z) < 1.5);
    const pergola = spanten(tuin.hoek).some(({ buiten, binnen }) => [buiten, binnen].some(([a, b]) => Math.hypot(a - x, b - z) < 0.1));
    expect(terras || pergola, `${x} ${z}`).toBe(true);
  }
  for (const [x, z] of PARASOLS) expect(tuin.bedden.some((bed) => ligtOp([hx + x, hz + z], bed))).toBe(false);
});

test('op een lichtkoepel groeit niets, en de tuin blijft licht', () => {
  const pollen = strooi(tuin.bedden, tuin.koepels, 0, TUINPLANTEN);
  expect(pollen.every(({ plek }) => !tuin.koepels.some((koepel) => ligtOp(plek, koepel)))).toBe(true);
  expect(pollen.length).toBeLessThan(5000);
  const bak: Bak = { plek: [], normaal: [], vlak: [] };
  legTuin(bak, tuin);
  const aantal = maakVorm(bak).getAttribute('position').count / 3;
  expect(aantal).toBeLessThan(6000);
});

test('een verhoogde tuin is overal even hoog, en de opgangen sluiten boven en onder aan', () => {
  const HOOG = 1.1;
  const bolling = tuinbolling(tuin, HOOG);
  const zoek = maakZoeker(delen.filter(({ ringen }) => ringen[0]));
  expect(bolling(tuin.hoek[0] - 40, tuin.hoek[1])).toBe(0);
  expect(tuinbolling(tuin, 0)(...tuin.hoek)).toBe(0);
  const opgangen = maakOpgangen(tuin, HOOG);
  const vloeren = opgangvloeren(opgangen);
  expect(vloeren.map(({ soort }) => soort)).toEqual(['trap', 'trap', 'straat']);
  opgangen.forEach(({ plek, breed, loop }, i) => {
    const lengte = loop.at(-1)![0];
    const { hoogte, id } = vloeren[i]!;
    for (const deel of [0.2, 0.5, 0.8]) {
      const [boven, net, onder, straat] = [0.02, -0.25, lengte - 0.02, lengte + 0.3].map((weg) => plek(breed * deel, weg));
      expect(hoogte(...boven!), id).toBeCloseTo(HOOG, 1);
      expect(bolling(...net!), id).toBe(HOOG);
      expect(bolling(...boven!), id).toBe(0);
      expect(hoogte(...onder!), id).toBeCloseTo(0, 1);
      expect(zoek(straat!)?.soort, id).toMatch(/klinker|stoeptegel/);
    }
  });
});

test('elke trede is een gewone stap', () => {
  const [trap] = opgangvloeren(maakOpgangen(tuin, 1.1));
  const [opgang] = maakOpgangen(tuin, 1.1);
  const { optrede, aantrede } = trap!.trede!(...opgang!.plek(1, 1));
  expect(optrede).toBeLessThan(0.2);
  expect(aantrede).toBeGreaterThan(0.28);
});

test('de tuin ligt hoog, of de straat ernaast ligt laag, maar nooit allebei', () => {
  expect(TUIN_HOOG_M * STRAATHOOGTE_DEEL).toBe(0);
});
