import * as THREE from 'three';
import { expect, test } from 'vitest';
import { beperkSchaduw, SCHADUW_M, schaduwAlleenDichtbij } from './dichtbijSchaduw';

test('alleen wat dichtbij staat geeft schaduw, in zijn eenvoudige vorm; daarna is het beeld weer zoals het was', () => {
  const reeks = new THREE.BatchedMesh(3, 100, 100, new THREE.MeshStandardMaterial());
  const [eenvoudig, fijn] = [reeks.addGeometry(new THREE.BoxGeometry()), reeks.addGeometry(new THREE.BoxGeometry(1, 1, 1, 2))];
  const plekken = [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: SCHADUW_M + 5 }, { x: 0, y: 0, z: 200 }];
  for (const { x, y, z } of plekken) reeks.setMatrixAt(reeks.addInstance(eenvoudig), new THREE.Matrix4().setPosition(x, y, z));
  const nu = () => plekken.map((_, id) => [reeks.getVisibleAt(id), reeks.getGeometryIdAt(id)]);
  let tijdens: unknown;
  // Het echte werk van three.js heeft een grafische kaart nodig; hier telt alleen wat het te zien krijgt.
  reeks.onBeforeShadow = () => void (tijdens = nu());
  const kies = beperkSchaduw(reeks, plekken);
  reeks.setVisibleAt(2, false);
  reeks.setGeometryIdAt(0, fijn);
  kies({ x: 0, y: 0, z: 0 });
  (reeks.onBeforeShadow as () => void)();
  expect(tijdens).toEqual([[true, eenvoudig], [false, eenvoudig], [false, eenvoudig]]);
  expect(nu()).toEqual([[true, fijn], [true, eenvoudig], [false, eenvoudig]]);
});

test('een leuning ver weg geeft geen schaduw, maar blijft in beeld', () => {
  const reeks = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(), 2);
  [0, 4].forEach((x, i) => reeks.setMatrixAt(i, new THREE.Matrix4().setPosition(x, 0, 0)));
  schaduwAlleenDichtbij(reeks);
  const vanaf = (z: number) => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 1.7, z);
    camera.updateMatrixWorld();
    (reeks.onBeforeShadow as (...alles: unknown[]) => void)(null, null, camera);
    const aantal = reeks.count;
    (reeks.onAfterShadow as () => void)();
    return [aantal, reeks.count];
  };
  expect(vanaf(20)).toEqual([2, 2]);
  expect(vanaf(80)).toEqual([0, 2]);
});
