import * as THREE from 'three';
import { expect, test } from 'vitest';
import { meetRuimte, werkRuimte } from './ruimte';

test('een muur is dicht, de lucht ernaast en glas niet', () => {
  const muur = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshBasicMaterial());
  muur.position.set(0, 2, -5);
  const glas = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshBasicMaterial({ transparent: true }));
  glas.position.set(0, 2, 5);
  const { dicht } = meetRuimte(new THREE.Group().add(muur, glas), new THREE.Box3(new THREE.Vector3(-8, 0, -8), new THREE.Vector3(8, 6, 8)));
  for (let x = -4.8; x < 4.8; x += 0.3) expect(dicht(x, 1.7, -5)).toBe(true);
  expect(dicht(0, 1.7, -3)).toBe(false);
  expect(dicht(0, 1.7, 5)).toBe(false);
  expect(dicht(900, 1.7, 0)).toBe(false);
});

test('ook één heel grote vloer gaat in hapjes, zodat het beeld niet stilvalt terwijl je in de trein zit', () => {
  const vloer = new THREE.Mesh(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial());
  const kader = new THREE.Box3(new THREE.Vector3(-150, -1, -150), new THREE.Vector3(150, 3, 150));
  const werk = werkRuimte(new THREE.Group().add(vloer), kader);
  let hapjes = 0;
  while (!werk.next().done) hapjes++;
  // Bijna een miljoen stapjes, hooguit een paar tienduizend per keer.
  expect(hapjes).toBeGreaterThan(30);
});

test('bouwt iemand er iets aan, dan verandert er in de rest van het gebouw niets', () => {
  const muur = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshBasicMaterial());
  muur.position.set(0, 2, -5);
  const groep = new THREE.Group().add(muur);
  const meet = (west: number) => {
    const { dicht } = meetRuimte(groep, new THREE.Box3(new THREE.Vector3(west, -west / 10, west), new THREE.Vector3(8, 6, 8)));
    const uit: boolean[] = [];
    for (let z = -6; z < -4; z += 0.05) uit.push(dicht(0.3, 1.7, z));
    return uit;
  };
  expect(meet(-8.37)).toEqual(meet(-8));
  expect(meet(-31.21)).toEqual(meet(-8));
});

test('langs een smalle deurstijl kijkt de camera heen, een pilaar houdt hem tegen', () => {
  const stof = new THREE.MeshBasicMaterial();
  const stijl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.7, 0.16), stof);
  const pilaar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.7, 0.6), stof);
  stijl.position.set(-3, 2.35, 0);
  pilaar.position.set(3, 2.35, 0);
  const kader = new THREE.Box3(new THREE.Vector3(-8, 0, -8), new THREE.Vector3(8, 6, 8));
  const { dicht } = meetRuimte(new THREE.Group().add(stijl, pilaar), kader);
  expect(dicht(-3.08, 1.7, 0.08)).toBe(false);
  expect(dicht(2.7, 1.7, 0)).toBe(true);
});
