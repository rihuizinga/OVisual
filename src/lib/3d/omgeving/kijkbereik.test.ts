import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakBlik, maakKiescamera } from './kijkbereik';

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

test('andere ogen nemen het over van de eigen camera, kijken niet te ver, en geven het daarna terug', () => {
  const actief = new Set<THREE.Camera>();
  const tegels = {
    setCamera: (camera: THREE.Camera) => !!actief.add(camera), deleteCamera: (camera: THREE.Camera) => actief.delete(camera),
    setResolutionFromRenderer: () => true,
  };
  const echt = new THREE.PerspectiveCamera(50, 0.5, 0.3, 12_000);
  const blik = maakBlik(tegels, echt, {} as THREE.WebGLRenderer);
  const [kies] = actief;
  const ogen = [0, 1].map(() => new THREE.PerspectiveCamera(95, 1, 0.5, 3000));
  blik.kijkRond(ogen);
  expect([...actief]).toEqual(ogen);
  ogen.forEach((oog) => expect(oog.far).toBeLessThan(1000));
  blik.kijkRond(null);
  expect([...actief]).toEqual([kies]);
});
