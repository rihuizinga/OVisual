import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakBlikrichting, maakVakkiezer, valtInZicht } from './schaduwbereik';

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

test('op straat tekenen de kleine vakken, vanuit de lucht het grote', () => {
  const [groep, klein, groot] = [new THREE.Group(), new THREE.Mesh(), new THREE.Mesh()];
  for (const vak of [klein, groot]) vak.geometry.boundingBox = blok(40, 0, 12);
  klein.userData.inGroot = groot.userData.groot = true;
  groep.add(klein, groot);
  const kies = maakVakkiezer(groep, (deel) => deel instanceof THREE.Mesh);
  kies(ik);
  expect([klein.visible, groot.visible]).toEqual([true, false]);
  kies(new THREE.Vector3(0, 90, 0));
  expect([klein.visible, groot.visible]).toEqual([false, true]);
});

test('tijdens een rit telt waar een gebouw nu staat, niet waar het bij het laden stond', () => {
  const scene = new THREE.Scene();
  const lamp = new THREE.DirectionalLight();
  lamp.castShadow = true;
  lamp.position.set(100, 100, 0);
  // De groep is 1000 meter opgeschoven en ligt, net als bij het Kadaster, 44 meter lager dan zijn eigen getallen.
  const groep = new THREE.Group();
  groep.position.set(-1000, -44, 0);
  scene.add(lamp, lamp.target, groep);
  const maak = (x: number, fijn: boolean) => {
    const vak = new THREE.Mesh(new THREE.BufferGeometry());
    vak.geometry.boundingBox = blok(x, 0, 12).translate(new THREE.Vector3(0, 44, 0));
    vak.userData.fijn = fijn;
    groep.add(vak);
    return vak;
  };
  const [hier, dakHier, weg, dakWeg] = [maak(1040, false), maak(1040, true), maak(40, false), maak(40, true)];
  scene.updateMatrixWorld(true);
  maakVakkiezer(groep, (deel) => deel instanceof THREE.Mesh)(ik);
  expect([hier!.castShadow, weg!.castShadow]).toEqual([true, false]);
  expect([dakHier!.visible, dakWeg!.visible]).toEqual([true, false]);
  expect(hier!.geometry.boundingBox!.min.y).toBe(44);
});

test('op straat telt alleen schaduw die door je beeld loopt: ook van een huis achter je als de zon daar staat', () => {
  const camera = new THREE.PerspectiveCamera(60, 390 / 844);
  camera.position.copy(ik);
  camera.lookAt(-100, 1.7, 0);
  camera.updateMatrixWorld();
  const blik = maakBlikrichting(camera)!;
  const telt = (x: number, z: number, graden: number, hoog = 10) => valtInZicht(blok(x, z, hoog), ik, zon(graden), blik);
  expect(telt(-60, 0, 50)).toBe(true);
  expect(telt(60, 0, 50)).toBe(false);
  // De zon staat laag achter je: de schaduw van dit huis valt over je heen naar voren.
  expect(telt(60, 0, 8, 20)).toBe(true);
  expect(telt(-10, 80, 50)).toBe(false);
  // Net buiten beeld telt nog mee, want je draait sneller dan de schaduw.
  expect(telt(-60, 45, 50)).toBe(true);
});

test('vanuit de lucht en steil omlaag telt alles om je heen', () => {
  const camera = new THREE.PerspectiveCamera(60, 0.5);
  camera.position.set(0, 1.7, 0);
  camera.lookAt(0.5, 0, 0);
  camera.updateMatrixWorld();
  expect(maakBlikrichting(camera)).toBeNull();
  camera.position.y = 100;
  camera.lookAt(500, 80, 0);
  camera.updateMatrixWorld();
  expect(maakBlikrichting(camera)).toBeNull();
});

test('zonder schaduwen blijven gevels zichtbaar en schakelt het dakwerk mee met de hoogte', () => {
  const groep = new THREE.Group();
  const gevel = new THREE.Mesh(new THREE.BufferGeometry());
  const dak = new THREE.Mesh(new THREE.BufferGeometry());
  dak.geometry.boundingBox = blok(400, 0, 20);
  dak.userData.fijn = true;
  groep.add(gevel, dak);
  const kies = maakVakkiezer(groep, deel => deel instanceof THREE.Mesh, false);
  kies(ik);
  expect(gevel.visible).toBe(true);
  expect(dak.visible).toBe(false);
  kies(new THREE.Vector3(0, 120, 0));
  expect(dak.visible).toBe(true);
  expect(gevel.castShadow || dak.castShadow).toBe(false);
});
