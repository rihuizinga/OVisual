import { expect, test } from 'vitest';
import { maakNavigatie } from '../../navigatie';
import type { Vloer } from '../typen';
import { dichtstbij, zoekLandingsplekken } from './landing';
import { OPEN_LUCHT } from './ruimte';
import { zoekTikplek } from './tikplek';

const vloer = (id: string, y: number, half = 10): Vloer => ({
  id, soort: 'straat', hoogte: () => y, vlak: [[-half, -half], [half, -half], [half, half], [-half, half]],
});

test('een tik raakt de vloer onder je vinger en niet door een muur heen', () => {
  const navigatie = maakNavigatie({ vloeren: [vloer('plein', 0)] });
  const schuin = { x: 0, y: -0.6, z: -0.8 };
  const plek = zoekTikplek({ x: 0, y: 3, z: 4 }, schuin, navigatie, OPEN_LUCHT)!;
  expect(plek.y).toBe(0);
  expect(plek.z).toBeCloseTo(0, 0);
  expect(zoekTikplek({ x: 0, y: 3, z: 4 }, schuin, navigatie, { dicht: (_x, _y, z) => z < 2.5 })).toBeNull();
  expect(zoekTikplek({ x: 0, y: 3, z: 4 }, { x: 0, y: 0.6, z: -0.8 }, navigatie, OPEN_LUCHT)).toBeNull();
});

test('landen doe je op de vloer, met ruimte om je heen, en niet kilometers verderop', () => {
  const vloeren = [vloer('plein', 0)];
  const plekken = zoekLandingsplekken(vloeren, maakNavigatie({ vloeren }), () => true);
  expect(plekken.length).toBeGreaterThan(20);
  for (const { x, z } of plekken) expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(9.3);
  expect(dichtstbij(plekken, { x: 40, y: 30, z: 0 })!.x).toBeGreaterThan(8);
  expect(dichtstbij(plekken, { x: 4000, y: 30, z: 0 })).toBeNull();
});
