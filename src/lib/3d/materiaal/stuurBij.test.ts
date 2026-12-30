import * as THREE from 'three';
import { expect, test } from 'vitest';
import { stuurBij } from './stuurBij';

const maakRij = (aantal: number) => new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), aantal);

test('alleen wat je ziet gaat naar de grafische kaart', () => {
  const rij = maakRij(1000);
  rij.setColorAt(0, new THREE.Color('red'));
  rij.count = 40;
  stuurBij(rij);
  expect(rij.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 640 }]);
  expect(rij.instanceColor!.updateRanges).toEqual([{ start: 0, count: 120 }]);
  rij.count = 3;
  stuurBij(rij);
  expect(rij.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 48 }]);
});

test('een lege rij kost niets', () => {
  const rij = maakRij(1000);
  const { version } = rij.instanceMatrix;
  rij.count = 0;
  stuurBij(rij);
  expect(rij.instanceMatrix.version).toBe(version);
});
