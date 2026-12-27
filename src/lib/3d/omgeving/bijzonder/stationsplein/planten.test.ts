import * as THREE from 'three';
import { expect, test } from 'vitest';
import { bouwPlanten, type Pol } from './planten';

const pol = (x: number, z: number): Pol => ({ plek: [x, z], breed: 1, hoog: 1, draai: 0, kleur: '#59603a' });

/** Driehoeken per pol zoals je ze nu ziet, met waar elke pol staat. */
function bekijk(groep: THREE.Object3D, ogen: readonly [number, number]) {
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(ogen[0], 1.7, ogen[1]);
  camera.updateMatrixWorld();
  groep.updateMatrixWorld(true);
  groep.traverse((deel) => deel instanceof THREE.LOD && deel.update(camera));
  const uit: { plek: number[]; driehoeken: number }[] = [];
  groep.traverseVisible((deel) => {
    if (!(deel instanceof THREE.InstancedMesh)) return;
    for (let i = 0; i < deel.count; i++) {
      const stand = new THREE.Matrix4();
      deel.getMatrixAt(i, stand);
      const plek = new THREE.Vector3().setFromMatrixPosition(stand.premultiply(deel.matrixWorld));
      const driehoeken = deel.geometry.getAttribute('position').count / 3;
      uit.push({ plek: plek.toArray().map((maat) => Math.round(maat * 100) / 100), driehoeken });
    }
  });
  return uit;
}

test('planten staan op hun plek op de grond, zijn vlak bij je fijn, verderop eenvoudig en heel ver weg', () => {
  const { groep } = bouwPlanten([pol(3, 4), pol(-60, 5)], new THREE.MeshStandardMaterial(), (x) => (x < 0 ? -1 : 0.4));
  const dichtbij = bekijk(groep, [3, 5]);
  expect(dichtbij.map(({ plek }) => plek)).toEqual([[3, 0.4, 4], [-60, -1, 5]]);
  expect(dichtbij[0]!.driehoeken).toBeGreaterThan(dichtbij[1]!.driehoeken * 2);
  expect(bekijk(groep, [400, 0])).toEqual([]);
});
