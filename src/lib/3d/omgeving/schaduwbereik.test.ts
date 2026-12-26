import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakVakkiezer, valtInZicht } from './schaduwbereik';

const blok = (x: number, z: number, hoog: number) =>
  new THREE.Box3(new THREE.Vector3(x - 10, 0, z - 10), new THREE.Vector3(x + 10, hoog, z + 10));
const ik = new THREE.Vector3(0, 1.7, 0);
const zon = (graden: number) => {
  const hoogte = THREE.MathUtils.degToRad(graden);
  return new THREE.Vector3(Math.cos(hoogte), Math.sin(hoogte), 0);
};

test('dichtbij telt altijd mee, ver weg bij hoge zon niet', () => {
  expect(valtInZicht(blok(50, 0, 10), ik, zon(50))).toBe(true);
  expect(valtInZicht(blok(250, 0, 20), ik, zon(50))).toBe(false);
});

test('bij lage zon telt een hoog gebouw aan de zonkant mee, en achter je niet', () => {
  expect(valtInZicht(blok(250, 0, 60), ik, zon(15))).toBe(true);
  expect(valtInZicht(blok(-250, 0, 60), ik, zon(15))).toBe(false);
});

test('van bovenaf zie je verder', () => {
  expect(valtInZicht(blok(250, 0, 20), new THREE.Vector3(0, 120, 0), zon(50))).toBe(true);
});

test('los dakwerk geeft op straat geen schaduw en verdwijnt ver weg, maar niet vanuit de lucht', () => {
  const scene = new THREE.Scene();
  const lamp = new THREE.DirectionalLight();
  lamp.castShadow = true;
  lamp.position.set(100, 100, 0);
  scene.add(lamp, lamp.target);
  const maak = (x: number, fijn: boolean) => {
    const vak = new THREE.Mesh(new THREE.BufferGeometry());
    vak.geometry.boundingBox = blok(x, 0, 12);
    vak.userData.fijn = fijn;
    scene.add(vak);
    return vak;
  };
  const vakken = [maak(40, false), maak(40, true), maak(400, false), maak(400, true)];
  const kies = maakVakkiezer(scene, (deel) => deel instanceof THREE.Mesh);
  kies(ik);
  expect(vakken.map(({ visible }) => visible)).toEqual([true, true, true, false]);
  expect(vakken.map(({ castShadow }) => castShadow)).toEqual([true, false, false, false]);
  kies(new THREE.Vector3(0, 100, 0));
  expect(vakken.every(({ visible }) => visible)).toBe(true);
  expect(vakken[1]!.castShadow).toBe(true);
});
