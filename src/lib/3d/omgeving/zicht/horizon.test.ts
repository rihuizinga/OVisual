import * as THREE from 'three';
import { expect, test } from 'vitest';
import { dakOp, maakDakraster } from './dakraster';
import { maakHorizon } from './horizon';

/** Een huis als los blok; alleen het dak telt mee. */
const huis = (x: number, z: number, [breed, diep, hoog]: readonly [number, number, number]) =>
  new THREE.BoxGeometry(breed, hoog, diep).translate(x, hoog / 2, z).toNonIndexed();
const altijd = () => true;

function horizonVan(vorm: THREE.BufferGeometry, oog = { x: 0, y: 1.7, z: 0 }) {
  const horizon = maakHorizon();
  horizon.begin(oog.y);
  horizon.voegToe(maakDakraster(vorm, altijd)!, oog);
  horizon.klaar();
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
  expect(horizonVan(huis(0, 0, [100, 100, 10])).verbergt(200, 0, 10, 5)).toBe(false);
});
