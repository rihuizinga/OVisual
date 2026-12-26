import { expect, test } from 'vitest';
import { daglicht, donkerBij, LAMP_Y, lamplicht, TUSSEN_LAMPEN_M } from './licht';

const UIT = { van: 100, tot: 1100, open: 'tot' as const };

test('bij een lamp is de wand licht, ertussenin donker, en dat herhaalt zich', () => {
  expect(lamplicht(7, LAMP_Y)).toBe(1);
  expect(lamplicht(0, LAMP_Y)).toBeLessThan(0.05);
  expect(lamplicht(7 + TUSSEN_LAMPEN_M, 0)).toBeCloseTo(lamplicht(7, 0), 6);
});

test('het daglicht groeit alleen bij de uitgang', () => {
  expect(daglicht(1100, UIT)).toBe(1);
  expect(daglicht(1000, UIT)).toBeLessThan(0.05);
  expect(daglicht(100, UIT)).toBeLessThan(0.001);
  expect(daglicht(500, { van: 100, tot: 1100 })).toBe(0);
});

test('het wordt geleidelijk licht als je de tunnel uit rijdt', () => {
  expect(donkerBij(500, [UIT])).toBe(1);
  expect(donkerBij(1090, [UIT])).toBeCloseTo(10 / 45, 6);
  expect(donkerBij(1200, [UIT])).toBe(0);
  expect(donkerBij(110, [{ van: 100, tot: 1100 }])).toBe(1);
});
