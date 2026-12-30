import { expect, test } from 'vitest';
import { haalAuto } from './haalAuto';
import type { Autogrond } from './ondergrond';

const IK = { x: 0, y: 0, z: 0, hoek: 0 };
/** Een straat van zes meter breed naar het oosten, die tien meter noordelijk van je begint. */
const straat: Autogrond = { hoogte: (_, z) => (z < -10 && z > -16 ? 0 : null), botst: () => false };

test('je auto komt op de dichtstbijzijnde straat, in de richting waarin hij weg kan', () => {
  const auto = haalAuto(IK, [], straat)!;
  expect(auto.z).toBeLessThan(-10);
  expect(Math.abs(Math.sin(auto.hoek))).toBeGreaterThan(0.9);
  expect(Math.hypot(auto.x, auto.z)).toBeLessThan(20);
});

test('waar niets past komt geen auto, en deuken gaan mee', () => {
  expect(haalAuto(IK, [], { ...straat, botst: () => true })).toBeNull();
  const eerder = { ...haalAuto(IK, [], straat)!, x: 300, schade: { voor: 2, achter: 0 } };
  const auto = haalAuto(IK, [eerder], straat)!;
  expect(auto.schade).toEqual({ voor: 2, achter: 0 });
  expect(auto.x).toBeLessThan(30);
});
