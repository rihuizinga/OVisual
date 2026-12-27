import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakBlokken } from './blokken';
import { grensVan, laatSchuilgaan } from './schuil';
import { maakVerberger } from './verberg';
import { maakDakraster } from './dakraster';

const teken = (ding: THREE.Mesh) => {
  (ding.onBeforeRender as () => void)();
  const aantal = ding.geometry.drawRange.count;
  (ding.onAfterRender as () => void)();
  return aantal;
};

test('een schuilend ding tekent niets, geeft zijn vorm onveranderd terug en komt weer tevoorschijn', () => {
  const ding = new THREE.Mesh(new THREE.BoxGeometry());
  ding.geometry.setDrawRange(0, 12);
  laatSchuilgaan(ding, true);
  expect([teken(ding), ding.geometry.drawRange.count, ding.visible]).toEqual([0, 12, true]);
  laatSchuilgaan(ding, false);
  expect(teken(ding)).toBe(12);
});

test('van een losgelaten vorm zonder grens weten we niet waar hij is', () => {
  const vorm = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(), 3));
  expect(grensVan(new THREE.Mesh(vorm))).toBeNull();
  expect(grensVan(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2)))!.max.x).toBe(1);
});

test('een lange muur telt in elk blok waar hij doorheen loopt', () => {
  const plek = new THREE.Float32BufferAttribute([1, 0, 1, 99, 9, 1, 1, 0, 2], 3);
  const blokken = maakBlokken(plek, [0, 1, 2]);
  expect(blokken.length / 3).toBe(5);
  expect([...blokken].filter((_, i) => i % 3 === 2)).toEqual([9, 9, 9, 9, 9]);
});

test('een vak achter de huizen gaat schuil terwijl je loopt, maar niet vanuit een rijdende trein', () => {
  const [groep, tegel, vak] = [new THREE.Group(), new THREE.Mesh(), new THREE.Mesh()];
  tegel.userData.daken = maakDakraster(new THREE.BoxGeometry(12, 10, 90).translate(30, 5, 0).toNonIndexed(), () => true);
  vak.userData.blokken = Float32Array.from([130, 0, 8]);
  // De tegels liggen niet op nul: het gaat om waar ze nu staan.
  groep.position.set(500, 0, 40);
  groep.add(tegel.add(vak));
  groep.updateMatrixWorld(true);
  const verberger = maakVerberger(groep);
  const ik = new THREE.Vector3(500, 1.7, 40);
  verberger.kijk(ik);
  expect(verberger.gaatSchuil(vak)).toBe(false);
  verberger.kijk(ik);
  expect(verberger.gaatSchuil(vak)).toBe(true);
  verberger.kijk(ik.setZ(140));
  expect(verberger.gaatSchuil(vak)).toBe(false);
  verberger.kijk(ik);
  expect(verberger.gaatSchuil(vak)).toBe(false);
});
