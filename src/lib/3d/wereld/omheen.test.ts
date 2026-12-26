import { expect, test } from 'vitest';
import { maakDrukte, maakNavigatie } from '../navigatie';
import { STIL } from './bediening';
import { maakSpeler } from './speler';
import type { Vloer } from './typen';

const gang = (breed: number): Vloer =>
  ({ id: 'gang', soort: 'hal', vlak: [[-2, -breed / 2], [20, -breed / 2], [20, breed / 2], [-2, breed / 2]], hoogte: () => 0 });
const NAAR_OOST = { opzij: 0, vooruit: 1, rennen: false };

/** Loopt tien seconden naar het oosten, waar op zes meter iemand stilstaat. */
function wandel(breed: number, zelf: boolean) {
  const drukte = maakDrukte();
  drukte.zet([{ plek: { x: 6, y: 0, z: 0 }, vx: 0, vz: 0 }]);
  const speler = maakSpeler({ x: 0, y: 0, z: 0, hoek: Math.PI / 2 });
  const navigatie = maakNavigatie({ vloeren: [gang(breed)], hindernissen: [] } as never);
  const wereld = { navigatie, drukte, landing: () => null, zweefhoogte: 45 };
  if (!zelf) speler.volg([{ x: 12, y: 0, z: 0 }]);
  let dichtst = Infinity;
  for (let t = 0; t < 10; t += 0.05) {
    speler.ververs(0.05, zelf ? NAAR_OOST : STIL, Math.PI / 2, 5, wereld);
    const { x, z } = speler.stand();
    dichtst = Math.min(dichtst, Math.hypot(x - 6, z));
  }
  return { x: speler.stand().x, dichtst };
}

test('je loopt om iemand heen die stilstaat, met de duim en vanzelf', () => {
  for (const zelf of [true, false]) {
    const { x, dichtst } = wandel(5, zelf);
    expect(x, zelf ? 'duim' : 'vanzelf').toBeGreaterThan(10);
    expect(dichtst, zelf ? 'duim' : 'vanzelf').toBeGreaterThan(0.45);
  }
});

test('in een gangpad waar je er niet langs kunt, kom je na even wachten toch verder', () => {
  expect(wandel(0.7, true).x).toBeGreaterThan(9);
});
