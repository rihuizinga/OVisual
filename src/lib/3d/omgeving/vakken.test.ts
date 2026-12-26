import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { knipInVakken, verdeelInVakken } from './vakken';

/** Losse driehoeken van een meter, op de gegeven plekken. */
function maakTegel(plekken: readonly (readonly [number, number])[]) {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken.flatMap(([x, z]) => [x, 0, z, x + 1, 5, z, x, 0, z + 1]), 3));
  vorm.setIndex(Array.from({ length: plekken.length * 3 }, (_, i) => i));
  return new THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>(vorm, new THREE.MeshBasicMaterial());
}

const VERSPREID = [[0, 0], [2, 2], [200, 0], [0, 200], [200, 200]] as const;
const vakkenVan = (tegel: THREE.Mesh) => tegel.children as THREE.Mesh[];

test('een lichte tegel blijft heel, want elk vak kost een tekenopdracht', () => {
  const tegel = maakTegel(VERSPREID);
  expect(verdeelInVakken(tegel.geometry)).toHaveLength(1);
  expect(verdeelInVakken(tegel.geometry, 1).length).toBeGreaterThan(1);
});

test('elke driehoek zit in precies één vak, binnen de grens van dat vak', () => {
  const tegel = maakTegel(VERSPREID);
  const vakken = verdeelInVakken(tegel.geometry, 1);
  expect(vakken.length).toBeGreaterThan(3);
  expect(vakken.flatMap(({ hoeken }) => hoeken).sort((a, b) => a - b)).toEqual(Array.from({ length: 15 }, (_, i) => i));
  knipInVakken(tegel);
  const plek = tegel.geometry.getAttribute('position');
  for (const { geometry } of vakkenVan(tegel)) {
    for (const hoek of geometry.index!.array) {
      const punt = new THREE.Vector3().fromBufferAttribute(plek, hoek);
      expect(geometry.boundingSphere!.distanceToPoint(punt)).toBeLessThan(1e-3);
    }
  }
});

test('de hal boven het spoor houdt haar eigen materiaal, zodat ze los uit kan', () => {
  const tegel = maakTegel(VERSPREID);
  const [gewoon, hal] = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
  tegel.material = [gewoon, hal];
  tegel.geometry.addGroup(0, 3, 0);
  tegel.geometry.addGroup(3, 12, 1);
  knipInVakken(tegel);
  const van = (materiaal: THREE.Material) => vakkenVan(tegel).filter((vak) => vak.material === materiaal)
    .reduce((som, { geometry }) => som + geometry.index!.count, 0);
  expect([van(gewoon), van(hal)]).toEqual([3, 12]);
});

test('opnieuw knippen vervangt de vakken, en opruimen neemt ze mee', () => {
  const tegel = maakTegel(VERSPREID);
  knipInVakken(tegel);
  const aantal = tegel.children.length;
  const weg = vi.fn();
  vakkenVan(tegel).forEach(({ geometry }) => geometry.addEventListener('dispose', weg));
  knipInVakken(tegel);
  expect(tegel.children).toHaveLength(aantal);
  expect(weg).toHaveBeenCalledTimes(aantal);
  const nieuw = vi.fn();
  vakkenVan(tegel).forEach(({ geometry }) => geometry.addEventListener('dispose', nieuw));
  tegel.geometry.dispose();
  expect(nieuw).toHaveBeenCalledTimes(aantal);
});

test('nieuwe vakken na een late luchtfoto staan meteen op de plek van hun tegel, ook als de groep zelf niet verschuift', () => {
  const tegel = maakTegel(VERSPREID);
  const groep = new THREE.Group().add(tegel);
  groep.matrixAutoUpdate = tegel.matrixAutoUpdate = false;
  groep.matrix.makeTranslation(0, -43, 0);
  knipInVakken(tegel);
  groep.updateMatrixWorld(true);
  knipInVakken(tegel);
  expect(vakkenVan(tegel).length).toBeGreaterThan(0);
  for (const { matrixWorld } of vakkenVan(tegel)) expect(matrixWorld.elements[13]).toBe(-43);
});
