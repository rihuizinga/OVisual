import { expect, test } from 'vitest';
import { afstandKm } from '@/lib/afstand';
import { BOOM, BOOMPLEK, KIJKPLEK, OOG_M } from './maten';
import { naarGrond, opVel, PUT } from './perspectief';
import { bouwVel, maakStraattekening } from './tekening';

test('wat op straat ligt, zie je vanaf de kijkplek op de goede plek in de put', () => {
  for (const [x, ver] of [[1.2, 3], [-1.5, 9]] as const) {
    const [gx, gz] = naarGrond(...opVel(x, 0, ver));
    expect([gx, gz]).toEqual([expect.closeTo(x, 5), expect.closeTo(-ver, 5)]);
  }
  // Iets diep in de put ligt op straat dichterbij, op de lijn van je oog.
  const [, z] = naarGrond(...opVel(0, 2, PUT.achter));
  expect(-z).toBeCloseTo((PUT.achter * OOG_M) / (OOG_M + 2), 5);
});

test('de tekening ligt plat voor je voeten en is niet eindeloos lang', () => {
  const vorm = bouwVel();
  vorm.computeBoundingBox();
  const { min, max } = vorm.boundingBox!;
  expect(max.y).toBeLessThan(0.05);
  expect(max.z).toBeLessThan(-1.5);
  expect(min.z).toBeGreaterThan(-16);
});

test('de tekening is er alleen als je in de buurt bent, en de boom staat er een eind achter', () => {
  const tekening = maakStraattekening();
  tekening.zet(KIJKPLEK.PLEK);
  tekening.ververs({ x: 200, z: 0 }, Infinity, 0);
  expect(tekening.groep.children).toHaveLength(0);
  tekening.ververs({ x: 5, z: 0 }, Infinity, 0);
  expect(tekening.groep.children).toHaveLength(1);
  tekening.ververs({ x: 200, z: 0 }, Infinity, 0);
  expect(tekening.groep.children).toHaveLength(0);
  expect(afstandKm(KIJKPLEK.PLEK, BOOMPLEK.PLEK) * 1000).toBeGreaterThan(20);
  expect(BOOM.hoog).toBeGreaterThan(8);
});
