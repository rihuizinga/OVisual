import * as THREE from 'three';
import { expect, test } from 'vitest';
import { vrijeLijn } from './vrijelijn';

const GEBOUW = new THREE.Mesh(new THREE.BoxGeometry(10, 20, 10));
GEBOUW.position.set(30, 10, 0);

test('een lijn over het dak mag, een lijn door het gebouw niet', () => {
  const [hoog, laag] = [[{ x: 80, y: 60, z: 0 }, { x: 0, y: 25, z: 0 }], [{ x: 80, y: 40, z: 0 }, { x: 0, y: 2, z: 0 }]];
  expect(vrijeLijn(hoog, [GEBOUW])).toBe(true);
  expect(vrijeLijn(laag, [GEBOUW])).toBe(false);
});

test('wat er van een weggehaald huis overblijft, staat niet in de weg', () => {
  const weg = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  weg.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9).fill(NaN), 3));
  weg.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
  const straal = new THREE.Raycaster(new THREE.Vector3(80, 40, 0), new THREE.Vector3(-1, 0, 0));
  expect(straal.intersectObject(weg)).toHaveLength(1);
  expect(vrijeLijn([{ x: 80, y: 40, z: 0 }, { x: 0, y: 2, z: 0 }], [weg])).toBe(true);
});
