import { expect, test } from 'vitest';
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
