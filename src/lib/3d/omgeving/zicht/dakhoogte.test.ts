import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakDakhoogte } from './dakhoogte';
import { maakDakraster } from './dakraster';

const blok = (hoog: number, x: number) => new THREE.BoxGeometry(12, hoog, 12).translate(x, hoog / 2, 0).toNonIndexed();

test('weet hoe hoog een huis en een nagebouwde kerk zijn, en dat er op straat niets staat', () => {
  const groep = new THREE.Group();
  groep.position.set(100, -46, 0);
  const tegel = new THREE.Mesh(blok(14, 0));
  tegel.position.y = 46;
  tegel.userData.daken = maakDakraster(tegel.geometry, () => true);
  const torens = new THREE.Group();
  torens.name = 'torens';
  torens.position.y = 46;
  torens.add(new THREE.Mesh(blok(40, 50)), new THREE.Mesh(blok(3, 80)));
  groep.add(tegel, torens);
  groep.updateMatrixWorld(true);
  let nu = 0;
  const dak = maakDakhoogte(groep, ({ name }) => name === 'torens', () => nu);
  expect(dak(100, 0)).toBeCloseTo(14, 0);
  expect(dak(105, 0)).toBeCloseTo(14, 0);
  expect(dak(125, 0)).toBe(-Infinity);
  expect(dak(150, 0)).toBeCloseTo(40, 0);
  nu = 1000;
  expect(dak(180, 0)).toBe(-Infinity);
});
