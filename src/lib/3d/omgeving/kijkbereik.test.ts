import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakKiescamera } from './kijkbereik';

/** Hoe ver de camera gebouwen ophaalt vanaf deze hoogte. */
function verOp(hoogte: number) {
  const echt = new THREE.PerspectiveCamera(50, 0.5, 0.3, 12_000);
  echt.position.set(5, hoogte, 7);
  echt.rotation.set(-0.3, 1, 0, 'YXZ');
  const kies = maakKiescamera(echt);
  kies.volg();
  expect(kies.camera.matrixWorld.elements).toEqual(echt.matrixWorld.elements);
  expect(kies.camera.aspect).toBe(echt.aspect);
  expect(echt.far).toBe(12_000);
  return kies.camera.far;
}

test('ook hoog in de lucht halen we niet de halve provincie op', () => {
  expect(verOp(2)).toBeLessThan(1000);
  expect(verOp(60)).toBeGreaterThan(verOp(2));
  expect(verOp(400)).toBe(1500);
});
