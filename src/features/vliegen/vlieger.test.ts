import { expect, test } from 'vitest';
import { HOOGST_M, LAAGST_M, vlieg, type Vliegstand } from './vlieger';

const begin: Vliegstand = { x: 0, z: 0, hoek: Math.PI / 2, hoogte: 200 };

test('vliegt in de kijkrichting, hoger is sneller', () => {
  const laag = vlieg(begin, { vooruit: 1, draai: 0 }, 200, 1);
  expect(laag.x).toBeGreaterThan(50);
  expect(laag.z).toBeCloseTo(0);
  expect(vlieg({ ...begin, hoogte: 350 }, { vooruit: 1, draai: 0 }, 350, 1).x).toBeGreaterThan(laag.x);
});

test('blijft tussen de daken en de wolken', () => {
  const naar = (doel: number) => {
    let stand = begin;
    for (let i = 0; i < 100; i++) stand = vlieg(stand, { vooruit: 0, draai: 0 }, doel, 0.1);
    return stand.hoogte;
  };
  expect(naar(0)).toBeCloseTo(LAAGST_M, 0);
  expect(naar(5000)).toBeCloseTo(HOOGST_M, 0);
});
