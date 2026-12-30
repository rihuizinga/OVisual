import { expect, test } from 'vitest';
import { maakNavigatie } from '../../navigatie';
import { maakSpeler } from '../speler';
import type { Hindernis, Vloer } from '../typen';
import type { Punt } from '../../spoor/spoorpad';

const vlak = (x1: number, x2: number, z1: number, z2: number): Punt[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
const kast = (z: number): Hindernis => ({ vlak: vlak(5.2, 6.8, z - 0.15, z + 0.15), van: 0, tot: 1 });
/** Vier poortjes naast elkaar, een meter uit elkaar. */
const KASTEN = [-2, -1, 0, 1, 2].map(kast);
const gat = (tot: number, van: number): Punt[] => vlak(van, tot, -2.2, 2.2);
const hal: Vloer = { id: 'hal', soort: 'hal', vlak: vlak(-10, 20, -6, 6), gaten: [gat(6.8, 5.2)], hoogte: () => 0 };
const poortjes = [-1.5, -0.5, 0.5, 1.5].map((z, i): Vloer => ({
  id: `p${i}`, soort: 'deur', vlak: vlak(5.2, 6.8, z - 0.35, z + 0.35), hoogte: () => 0, open: () => true, poort: { richting: [1, 0] },
}));

function loop(vloeren: Vloer[], hindernissen: Hindernis[], z: number, scheef = 0) {
  const navigatie = maakNavigatie({ vloeren, hindernissen });
  const hoek = Math.PI / 2 + scheef;
  const speler = maakSpeler({ x: 2, y: 0, z, hoek });
  let t = 0;
  for (; t < 6 && speler.stand().x < 8; t += 1 / 30) {
    speler.ververs(1 / 30, { opzij: 0, vooruit: 1, rennen: false }, hoek, 5, { navigatie, landing: () => null, zweefhoogte: 45 });
  }
  return { ...speler.stand(), t };
}

test('waar je ook op de poortjes af loopt, je komt er vlot doorheen', () => {
  for (let z = -1.8; z <= 1.8; z += 0.15) for (const scheef of [-0.25, 0, 0.25]) {
    const eind = loop([hal, ...poortjes], KASTEN, z, scheef);
    expect(eind.x, `${z.toFixed(2)} ${scheef}`).toBeGreaterThan(7.9);
    expect(eind.t, `${z.toFixed(2)} ${scheef}`).toBeLessThan(4);
  }
});

test('voor een dicht poortje blijf je staan, je glijdt er niet langs', () => {
  const dicht = poortjes.map((vloer) => ({ ...vloer, open: () => false }));
  const { x, z } = loop([hal, ...dicht], KASTEN, 0.7);
  expect(x).toBeLessThan(5.3);
  expect(z).toBeCloseTo(0.5, 1);
});

test('een lift loop je zo in, ook als je er scheef voor staat', () => {
  const vloer = { ...hal, gaten: [vlak(5, 7, -1.1, 1.1)] };
  const lift: Vloer = { id: 'lift:a:0', soort: 'lift', vlak: vlak(5.05, 6.95, -1.08, 1.08), hoogte: () => 0 };
  const deur: Vloer = { id: 'deur', soort: 'deur', vlak: vlak(4.6, 5.4, -0.6, 0.6), hoogte: () => 0, open: () => true, wachtbaar: true };
  const wand = [vlak(4.94, 5.06, -1.1, -0.5), vlak(4.94, 5.06, 0.5, 1.1), vlak(6.94, 7.06, -1.1, 1.1)];
  for (const z of [-1, -0.6, -0.3, 0, 0.4, 0.8]) {
    const eind = loop([vloer, lift, deur], wand.map((een) => ({ vlak: een, van: 0, tot: 3 })), z);
    expect(eind.x, `${z}`).toBeGreaterThan(6);
  }
});
