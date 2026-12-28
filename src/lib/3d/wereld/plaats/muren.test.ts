import * as THREE from 'three';
import { expect, test } from 'vitest';
import { tast } from '../camera/tasten';
import { meetRuimte } from './ruimte';

const groep = new THREE.Group();
for (const [x, y, z, b, h, d] of [[5, 2, 0, 0.1, 4, 30], [0, 3, 0, 30, 0.1, 30], [-7, 1, 3, 2, 2, 2]] as const) {
  const deel = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), new THREE.MeshBasicMaterial());
  deel.position.set(x, y, z);
  deel.rotation.y = x < 0 ? 0.6 : 0;
  groep.add(deel);
}
const ruimte = meetRuimte(groep, new THREE.Box3().setFromObject(groep));

test('de camera meet muren op de centimeter, net als een echte lichtstraal', () => {
  const straal = new THREE.Raycaster();
  let geraakt = 0;
  for (let i = 0; i < 400; i++) {
    const richting = new THREE.Vector3(Math.sin(i * 2.4), Math.sin(i * 1.7) * 0.6, Math.cos(i * 2.4)).normalize();
    const van = new THREE.Vector3(Math.sin(i) * 4, 1.6, Math.cos(i * 0.7) * 6);
    straal.set(van, richting);
    straal.far = 12;
    const echt = straal.intersectObject(groep, true)[0]?.distance ?? 12;
    if (echt < 12) geraakt++;
    expect(ruimte.vrij!(van, richting, 12)).toBeCloseTo(echt, 2);
  }
  expect(geraakt).toBeGreaterThan(100);
});

test('ook tastend komt de camera niet door een gevel, en vlak ernaast houdt een grove kaart hem niet vast', () => {
  const vrij = tast((x) => x > 0);
  expect(vrij({ x: -2, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, 5)).toBeCloseTo(2, 1);
  expect(vrij({ x: 0.2, y: 1, z: 0 }, { x: -1, y: 0, z: 0 }, 5)).toBe(5);
  expect(vrij({ x: 0.2, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, 5)).toBe(0);
});
