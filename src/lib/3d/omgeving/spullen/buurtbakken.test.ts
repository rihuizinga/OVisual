import { expect, test } from 'vitest';
import { maakNavigatie } from '../../navigatie';
import type { Vloer } from '../../wereld/typen';
import { BUURTBAKKEN } from './buurtbakken';
import { maakHindernissen } from './hindernissen';
import { maakZoeker } from '../straat/kaart/zoekGrond';

test('een brievenbus en een container zijn zo groot als wat je tegenhoudt', () => {
  const zoek = maakZoeker([{ soort: 'stoeptegel', peil: 'hoog', ringen: [[[-9, -9], [9, -9], [9, 9], [-9, 9]]] }]);
  for (const soort of ['brievenbus', 'container'] as const) {
    const { voet, hoogte, dichtbij } = BUURTBAKKEN[soort];
    const [hindernis] = maakHindernissen([{ soort, x: 0, y: 0, z: 0, hoek: 0, hard: true }], zoek);
    const xs = hindernis!.vlak.map(([x]) => x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(voet![0]);
    dichtbij.computeBoundingBox();
    expect(dichtbij.boundingBox!.max.y).toBeCloseTo(hoogte, 1);
  }
});

test('tussen twee containers op een rij loopt niemand door: een route gaat eromheen', () => {
  const vlak = [[-9, -9], [9, -9], [9, 9], [-9, 9]] as const;
  const zoek = maakZoeker([{ soort: 'stoeptegel', peil: 'hoog', ringen: [vlak.map(([x, z]): [number, number] => [x, z])] }]);
  const rij = [-1.95, 0, 1.95].map((x) => ({ soort: 'container' as const, x, y: 0, z: 0, hoek: 0, hard: true }));
  const vloer: Vloer = { id: 'stoep', soort: 'straat', vlak, hoogte: () => 0 };
  const navigatie = maakNavigatie({ vloeren: [vloer], hindernissen: maakHindernissen(rij, zoek) });
  const route = navigatie.route({ x: 0.97, y: 0, z: 4 }, { x: 0.97, y: 0, z: -4 })!;
  expect(Math.max(...route.map(({ x }) => Math.abs(x)))).toBeGreaterThan(2.8);
});
