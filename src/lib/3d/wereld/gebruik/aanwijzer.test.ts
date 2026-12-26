import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakAanwijzer } from './aanwijzer';

test('wat voor je staat, staat in beeld; wat achter je of ver opzij staat, niet', () => {
  const camera = new THREE.PerspectiveCamera(60, 0.5, 0.1, 100);
  camera.updateMatrixWorld();
  const wijs = maakAanwijzer(camera);
  const midden = wijs({ x: 0, y: 0, z: -5 })!;
  expect(midden.x).toBeCloseTo(0.5);
  expect(midden.y).toBeCloseTo(0.5);
  expect(wijs({ x: 0, y: 1, z: -5 })!.y).toBeLessThan(0.5);
  expect(wijs({ x: 0.5, y: 0, z: -5 })!.x).toBeGreaterThan(0.5);
  expect(wijs({ x: 0, y: 0, z: 5 })).toBeNull();
  expect(wijs({ x: 20, y: 0, z: -5 })).toBeNull();
});
