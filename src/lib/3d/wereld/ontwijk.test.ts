import { expect, test } from 'vitest';
import { maakNavigatie } from '../navigatie';
import type { Hindernis, Vloer } from './typen';
import { maakSpeler } from './speler';

const HAL: Vloer = { id: 'hal', soort: 'hal', vlak: [[-10, -6], [30, -6], [30, 6], [-10, 6]], hoogte: () => 0 };
const ding = (x1: number, x2: number, z1: number, z2: number): Hindernis =>
  ({ vlak: [[x1, z1], [x2, z1], [x2, z2], [x1, z2]], van: 0, tot: 1 });

/** Rent vier seconden recht naar het oosten. */
function ren(...hindernissen: Hindernis[]) {
  const navigatie = maakNavigatie({ vloeren: [HAL], hindernissen } as never);
  const speler = maakSpeler({ x: 0, y: 0, z: 0, hoek: Math.PI / 2 });
  let [traagst, scheef] = [Infinity, 0];
  for (let i = 0; i < 240 && speler.stand().x < 14; i++) {
    const { snelheid, hoek } = speler.ververs(1 / 60, { opzij: 0, vooruit: 1, rennen: false }, Math.PI / 2, 5, {
      navigatie, landing: () => null, zweefhoogte: 45,
    });
    if (i > 30) traagst = Math.min(traagst, snelheid);
    scheef = Math.max(scheef, Math.abs(hoek - Math.PI / 2));
  }
  return { x: speler.stand().x, z: speler.stand().z, traagst, scheef };
}

test('je rent om een bank, kolom of bak heen zonder stil te vallen, en blijft vooruit kijken', () => {
  for (const breed of [0.3, 0.6, 1]) for (const naast of [-0.2, 0, 0.3]) {
    const { x, traagst, scheef } = ren(ding(6, 6.6, naast - breed, naast + breed));
    expect(x, `${breed} ${naast}`).toBeGreaterThan(13.9);
    expect(traagst, `${breed} ${naast}`).toBeGreaterThan(3);
    expect(scheef).toBe(0);
  }
});

test('tegen een echte muur sta je stil en glijd je niet vanzelf weg', () => {
  const { x, z } = ren(ding(6, 6.3, -6, 6));
  expect(x).toBeLessThan(6);
  expect(Math.abs(z)).toBeLessThan(0.3);
});

test('zonder obstakel loop je kaarsrecht', () => {
  expect(Math.abs(ren().z)).toBeLessThan(1e-9);
});
