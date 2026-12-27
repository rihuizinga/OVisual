import * as THREE from 'three';
import { expect, test } from 'vitest';
import kaart from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { pakUit } from '@/lib/wegen/inpakken';
import type { Punt } from '../../../spoor/spoorpad';
import { leesKaart } from '../../straat/kaart/leesKaart';
import { ligtOp, maakZoeker } from '../../straat/kaart/zoekGrond';
import { zoekRanden } from '../../straat/randen';
import { hoogteVan } from '../../straat/typen';
import { maakStraathoogte } from '../../straat/hoogte/straathoogte';
import { maakStationsplein } from '.';
import { legBalk, maakVorm, type Bak } from './bak';
import { BOOGBRUG, BRUGMIDDEN, brugbolling } from './brug';
import { kiesKades } from './kade';
import { naarHoek } from './kies';

const bestand = kaart as unknown as Kaartbestand;
const grond = pakUit(bestand.grond);
const midden = bestand.plattegrond.station;
const delen = leesKaart([...grond.wegdelen, ...grond.terrein], midden);
const hoek = naarHoek(midden);

test('beide zitkades dalen trede voor trede en blijven boven het water', () => {
  const { kades, weg } = kiesKades(delen, hoek);
  expect(kades).toHaveLength(2);
  expect(weg.size).toBe(20);
  for (const { treden } of kades) {
    expect(treden).toHaveLength(10);
    for (let i = 1; i < treden.length; i++) expect(treden[i]!.y).toBeLessThanOrEqual(treden[i - 1]!.y);
    expect(treden[0]!.y).toBeLessThan(0);
    expect(treden.at(-1)!.y).toBeCloseTo(-1.57, 5);
    const [x, z] = kades[0]!.naar(5, 2);
    expect(hoogteVan(maakZoeker(delen)([x, z])!)).toBeCloseTo(-2.25, 5);
  }
});

test('de brug bolt in het midden en sluit aan beide kanten vlak aan', () => {
  const bolling = brugbolling(hoek);
  expect(bolling(BRUGMIDDEN[0] + hoek[0], BRUGMIDDEN[1] + hoek[1])).toBeCloseTo(BOOGBRUG.bolling, 1);
  for (const [a, b] of BOOGBRUG.kanten) for (const [x, z] of [a, b]) expect(bolling(x + hoek[0], z + hoek[1])).toBeCloseTo(0, 5);
  expect(bolling(0, 0)).toBe(0);
});

test('de straat laat precies de treden, het brugdek en de tuinpaden weg, en een bank daar komt niet dubbel', () => {
  const plein = maakStationsplein({ delen, midden, cirkel: { value: new THREE.Vector3(0, 0, 150) }, maand: 0 })!;
  const tuinpaden = [...plein.weg].filter(({ soort }) => soort === 'grind' || soort === 'natuursteen').length;
  expect(tuinpaden).toBeGreaterThan(1);
  expect(plein.weg.size).toBe(21 + tuinpaden);
  expect([...plein.weg].filter(({ brug }) => brug)).toHaveLength(1);
  expect(plein.bezet([-26.8, -228.6], 'bank')).toBe(true);
  expect(plein.bezet([-20, -190], 'bank')).toBe(false);
  plein.opruimen();
});

test('een balk is dicht: alle vlakken kijken naar buiten', () => {
  const bak: Bak = { plek: [], normaal: [], vlak: [] };
  legBalk(bak, [1, 0, 1], [3, 1, 2], [0.2, 0.1], 'staal');
  const plek = maakVorm(bak).getAttribute('position');
  const hart = new THREE.Vector3(2, 0.5, 1.5);
  for (let i = 0; i < plek.count; i += 3) {
    const punt = (k: number) => new THREE.Vector3().fromBufferAttribute(plek, i + k);
    const [a, b, c] = [punt(0), punt(1), punt(2)];
    expect(b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().sub(hart))).toBeGreaterThan(0);
  }
});

test('rond het Huis van Delft staat er nergens een muurtje in open water', () => {
  const bruggen = delen.filter(({ brug }) => brug);
  // Tot een meter naast een brug zie je het niet.
  const rondom = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  const bijBrug = ([x, z]: Punt) => rondom.some(([dx, dz]) => bruggen.some(({ ringen }) => ligtOp([x + dx, z + dz], ringen)));
  const naden = zoekRanden(delen, 350).filter(({ boven, a }) => boven !== undefined && Math.hypot(a[0] - hoek[0], a[1] - hoek[1]) < 250);
  expect(naden.length).toBeGreaterThan(0);
  const open = naden.filter(({ a, b }) => !bijBrug([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]));
  expect(open.map(({ a, b }) => [...a, ...b].map(Math.round))).toEqual([]);
});

test('kades en bruggen sluiten aan op de straat, ook als die haar echte hoogte krijgt', () => {
  const straat = maakStraathoogte(midden, 1);
  const { kades } = kiesKades(delen, hoek);
  const bruggen = [BRUGMIDDEN, ...BOOGBRUG.kanten.flat()].map(([x, z]) => [x + hoek[0], z + hoek[1]] as const);
  const treden = kades.flatMap((kade) => kade.treden.flatMap(({ ringen }) => ringen[0]!));
  expect(treden.length).toBeGreaterThan(50);
  for (const [x, z] of [...bruggen, ...treden]) expect(straat(x, z)).toBeCloseTo(0, 2);
});
