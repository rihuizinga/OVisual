import * as THREE from 'three';
import { expect, test } from 'vitest';
import { OOGHOOGTE_ZITTEND_M } from '../bouw/raamblik';
import { maakKijker } from './kijker';

test('zitten aan tafel geeft direct vrij zicht, laat je rondkijken en bewaart de loopzoom', () => {
  const camera = new THREE.PerspectiveCamera();
  const kijker = maakKijker({ camera, belicht: () => {} }, () => ({ dicht: () => false }), () => null);
  const stoel = { x: 1, y: 2.7, z: 3, hoek: Math.PI / 2, eigenOgen: true };
  const zoom = kijker.zoom();
  const beeld = () => kijker.ververs(0.016, stoel, null, { zit: true });
  beeld();
  kijker.zit(stoel);
  beeld();
  expect(kijker.doorEigenOgen()).toBe(true);
  expect(camera.position.toArray()).toEqual([1, stoel.y + OOGHOOGTE_ZITTEND_M, 3]);
  expect(camera.getWorldDirection(new THREE.Vector3()).x).toBeGreaterThan(0.95);
  kijker.draai(0.6, 0);
  kijker.zit(stoel);
  beeld();
  expect(kijker.kijk.hoek).toBeCloseTo(stoel.hoek + 0.6);
  kijker.zit(null);
  kijker.ververs(0.016, stoel, null);
  expect(kijker.zoom()).toBe(zoom);
  expect(kijker.doorEigenOgen()).toBe(false);
});
