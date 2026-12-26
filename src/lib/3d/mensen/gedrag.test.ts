import { expect, test } from 'vitest';
import type { Loopgebied } from '../lopen/loper';
import { maakToeval, schatMensen } from './bezetting';
import { beweegMensen, plaatsMensen } from './gedrag';

const gebied: Loopgebied = { perrons: [[[0, 0], [12, 0], [12, 200], [0, 200]]], gaten: [] };

test('iedereen blijft op het perron, ook na een minuut lopen', () => {
  const toeval = maakToeval(7);
  const mensen = plaatsMensen(40, gebied, toeval);
  expect(mensen).toHaveLength(40);
  for (let i = 0; i < 600; i++) beweegMensen(mensen, 0.1, gebied, null, toeval);
  expect(mensen.every(({ x, z }) => x > 0 && x < 12 && z > 0 && z < 200)).toBe(true);
});

test('wie je omverloopt stapt opzij en kijkt je aan', () => {
  const toeval = maakToeval(7);
  const mensen = plaatsMensen(1, gebied, toeval);
  const mens = Object.assign(mensen[0]!, { x: 6, z: 100, doel: null });
  expect(beweegMensen(mensen, 0.03, gebied, { x: 6, z: 100.4 }, toeval)).toBe(0);
  expect(Math.hypot(mens.x - 6, mens.z - 100.4)).toBeGreaterThan(0.6);
  // Eén botsing is één reactie.
  expect(beweegMensen(mensen, 0.03, gebied, { x: 6, z: 100 }, toeval)).toBeNull();
});

test('schat meer mensen in de spits en bij een drukke trein, en weinig op een klein perron', () => {
  const spits = new Date(2026, 11, 28, 8);
  const nacht = new Date(2026, 11, 28, 3);
  const aantal = (moment: Date, drukte: 'rustig' | 'druk', perronmeters = 2000) => schatMensen({ drukte, moment, perronmeters });
  expect(aantal(spits, 'druk')).toBeGreaterThan(aantal(spits, 'rustig'));
  expect(aantal(nacht, 'rustig')).toBeLessThan(6);
  expect(aantal(spits, 'druk', 100)).toBe(25);
});
