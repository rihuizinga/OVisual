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
