import * as THREE from 'three';
import { expect, test } from 'vitest';
import { geefSchaduwkaart } from './schaduwkaart';

const { shadow } = new THREE.DirectionalLight();
shadow.mapSize.set(64, 32);
Object.assign(shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 1, far: 600 });
geefSchaduwkaart(shadow);

test('de schaduwkaart bewaart één kleur en vergelijkt diepte, zoals three.js bij zachte schaduw verwacht', () => {
  const { width, height, texture, depthTexture } = shadow.map!;
  expect([width, height]).toEqual([64, 32]);
  expect(texture.format).toBe(THREE.RedFormat);
  expect(depthTexture!.compareFunction).toBe(THREE.LessEqualCompare);
  expect(depthTexture!.type).toBe(THREE.UnsignedIntType);
  expect(depthTexture!.magFilter).toBe(THREE.LinearFilter);
});

test('de zon ziet het hele vlak van 300 meter; anders valt er nergens schaduw', () => {
  expect(new THREE.Vector3(150, 150, -1).applyMatrix4(shadow.camera.projectionMatrix).toArray().slice(0, 2)).toEqual([1, 1]);
});
