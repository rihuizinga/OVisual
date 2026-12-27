import * as THREE from 'three';
import { expect, test } from 'vitest';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { maakToeval } from '@/lib/rekenen/toeval';
import { dakOp, maakDakraster, SPELING_M } from './dakraster';
import { maakHorizon, OMHOOG_M, STRALEN } from './horizon';

/** Een huis als los blok; alleen het dak telt mee. */
const huis = (x: number, z: number, [breed, diep, hoog]: readonly [number, number, number]) =>
  new THREE.BoxGeometry(breed, hoog, diep).translate(x, hoog / 2, z).toNonIndexed();
const altijd = () => true;

function horizonVan(vorm: THREE.BufferGeometry, oog = { x: 0, y: 1.7, z: 0 }) {
  const horizon = maakHorizon(oog.y, [{ raster: maakDakraster(vorm, altijd)!, oog }]);
  for (let i = 0; i < STRALEN; i++) horizon.kijk(i);
  return horizon;
}

test('het raster kent de hoogte van een dak, blijft een stap van de rand en slaat muren en lege tegels over', () => {
  const raster = maakDakraster(huis(20, 0, [12, 20, 10]), altijd)!;
  expect(dakOp(raster, 20, 0)).toBeCloseTo(10, 1);
  expect(dakOp(raster, 14, 0)).toBe(-Infinity);
  expect(dakOp(raster, 500, 0)).toBe(-Infinity);
  expect(maakDakraster(huis(0, 0, [10, 10, 10]), () => false)!.hoog.every((dak) => dak === -32768)).toBe(true);
  expect(maakDakraster(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)), altijd)).toBeNull();
});

test('achter een lang huis gaat een laag huis schuil, maar geen toren, geen huis ernaast en geen huis ervoor', () => {
  const horizon = horizonVan(huis(30, 0, [12, 60, 10]));
  expect(horizon.verbergt(120, 0, 10, 10)).toBe(true);
  expect(horizon.verbergt(120, 0, 10, 60)).toBe(false);
  expect(horizon.verbergt(120, 170, 10, 10)).toBe(false);
  expect(horizon.verbergt(15, 0, 5, 3)).toBe(false);
  expect(horizon.verbergt(-120, 0, 10, 10)).toBe(false);
});

test('een ding dat half om de hoek steekt blijft in beeld', () => {
  const horizon = horizonVan(huis(30, 0, [12, 40, 10]));
  // De hoek van het huis ligt op 20 meter opzij, 24 meter ver.
  expect(horizon.verbergt(100, 40, 5, 8)).toBe(true);
  expect(horizon.verbergt(100, 80, 5, 8)).toBe(false);
});

test('sta je onder een dak, dan verbergt niets', () => {
  expect(horizonVan(huis(0, 0, [100, 100, 10])).onderDak).toBe(true);
  expect(horizonVan(huis(30, 0, [12, 40, 10])).onderDak).toBe(false);
});

test('wat schuilgaat zie je ook niet als je oog iets verderop is dan waar gerekend werd', () => {
  const toeval = maakToeval(7);
  let verborgen = 0;
  for (let stad = 0; stad < 12; stad++) {
    const huizen = Array.from({ length: 60 }, () => {
      const [hoek, ver] = [toeval() * Math.PI * 2, 14 + toeval() * 180];
      return huis(Math.cos(hoek) * ver, Math.sin(hoek) * ver, [6 + toeval() * 30, 6 + toeval() * 30, 4 + toeval() * 16]).rotateY(stad);
    });
    const dozen = new THREE.Mesh(mergeGeometries(huizen), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const horizon = horizonVan(dozen.geometry);
    if (horizon.onderDak) continue;
    for (let k = 0; k < 150; k++) {
      const [hoek, ver, straal, top] = [toeval() * Math.PI * 2, 30 + toeval() * 220, 1 + toeval() * 8, 2 + toeval() * 14];
      const [dx, dz] = [Math.cos(hoek) * ver, Math.sin(hoek) * ver];
      if (!horizon.verbergt(dx, dz, straal, top)) continue;
      verborgen++;
      const [om, opzij, punt] = [toeval() * Math.PI * 2, toeval() * SPELING_M, toeval() * Math.PI * 2];
      const oog = new THREE.Vector3(Math.cos(om) * opzij, 1.7 + (toeval() * 2 - 1) * OMHOOG_M, Math.sin(om) * opzij);
      const doel = new THREE.Vector3(dx + Math.cos(punt) * straal, top, dz + Math.sin(punt) * straal);
      const lijn = new THREE.Raycaster(oog, doel.clone().sub(oog).normalize(), 0, oog.distanceTo(doel));
      expect(lijn.intersectObject(dozen).length, `stad ${stad}, ding ${k}`).toBeGreaterThan(0);
    }
  }
  expect(verborgen).toBeGreaterThan(200);
});
