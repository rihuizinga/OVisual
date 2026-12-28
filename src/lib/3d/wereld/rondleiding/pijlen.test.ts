import * as THREE from 'three';
import { expect, test } from 'vitest';
import type { Navigatie } from '../typen';
import { maakPijlen } from './pijlen';

const vloer = { hoogte: (x: number, z: number) => (z < -20 ? 0.1 * (-20 - z) : 0) + x * 0 };
const navigatie = { vloerBij: () => vloer } as unknown as Pick<Navigatie, 'vloerBij'>;
const lijn = { punten: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -100 }], meters: [0, 100], verder: null, rest: [] };

function plekken(groep: THREE.Group) {
  const beeld = groep.children[1] as THREE.InstancedMesh;
  return Array.from({ length: beeld.count }, (_, i) => {
    const vorm = new THREE.Matrix4();
    beeld.getMatrixAt(i, vorm);
    return new THREE.Vector3().setFromMatrixPosition(vorm);
  });
}

test('de pijlen glijden over de vloer vooruit, en volgen een brug omhoog', () => {
  const pijlen = maakPijlen(navigatie, false);
  pijlen.ververs(0.1, { lijn, op: 0 });
  const voor = plekken(pijlen.groep);
  pijlen.ververs(0.5, { lijn, op: 0 });
  const na = plekken(pijlen.groep);
  expect(voor.length).toBeGreaterThan(8);
  // Vooruit is hier naar het noorden, dus z wordt kleiner.
  expect(na[2]!.z - voor[2]!.z).toBeCloseTo(-0.8);
  for (const { x, y, z } of na) {
    expect(x).toBeCloseTo(0);
    expect(y - vloer.hoogte(x, z)).toBeCloseTo(0.05);
  }
  pijlen.opruimen();
});

test('met weinig beweging liggen ze stil, en zonder weg zijn ze er niet', () => {
  const pijlen = maakPijlen(navigatie, true);
  pijlen.ververs(0.1, { lijn, op: 0 });
  const voor = plekken(pijlen.groep);
  pijlen.ververs(0.5, { lijn, op: 0 });
  expect(plekken(pijlen.groep)).toEqual(voor);
  pijlen.ververs(0.1, { lijn: null, op: 0 });
  expect(pijlen.aantal()).toBe(0);
  pijlen.opruimen();
});
