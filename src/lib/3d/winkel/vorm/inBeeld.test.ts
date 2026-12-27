import * as THREE from 'three';
import { expect, test } from 'vitest';
import { alleenInBeeld } from './inBeeld';

test('een deur die beweegt telt met de hele winkel, en wat vaststaat houdt zijn eigen maat', () => {
  const [deur, wand] = [new THREE.Mesh(new THREE.BoxGeometry()), new THREE.Mesh(new THREE.BoxGeometry())];
  deur.frustumCulled = false;
  alleenInBeeld(new THREE.Group().add(deur, wand), { breed: 10, diep: 6, hoog: 3 });
  expect(deur.frustumCulled).toBe(true);
  expect(deur.geometry.boundingSphere!.radius).toBeGreaterThan(6);
  expect(wand.geometry.boundingSphere).toBeNull();
});

test('de spullen van een winkel achter je worden niet getekend, die voor je wel', () => {
  const [groep, reeks] = [new THREE.Group(), new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3)];
  // Eén ding in een hoek van de winkel: ook als alleen dat in beeld is, moet je het zien.
  reeks.setMatrixAt(0, new THREE.Matrix4().setPosition(4.8, 1, -5.8));
  reeks.frustumCulled = false;
  groep.add(reeks).updateMatrixWorld(true);
  alleenInBeeld(groep, { breed: 10, diep: 6, hoog: 3 });
  const camera = new THREE.PerspectiveCamera(50, 0.5, 0.1, 100);
  const ziet = (van: [number, number, number], naar: [number, number, number]) => {
    camera.position.set(...van);
    camera.lookAt(...naar);
    camera.updateMatrixWorld();
    const blik = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    return reeks.frustumCulled ? new THREE.Frustum().setFromProjectionMatrix(blik).intersectsObject(reeks) : true;
  };
  expect(ziet([0, 1.7, 8], [0, 1.3, 0])).toBe(true);
  expect(ziet([4.8, 1.7, 8], [4.8, 1, -5.8])).toBe(true);
  expect(ziet([0, 1.7, 8], [0, 1.3, 20])).toBe(false);
});
