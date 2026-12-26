import * as THREE from 'three';
import { expect, test } from 'vitest';
import { BOT } from '../../vorm/skelet';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';
import { slokdeel } from '../gebaren';
import { LIPPEN } from './fluit';
import { neemVast, zetInHand } from './vasthouden';

const SEC = 1 / 60;
const EIGEN = 0.3;
const uit = new Float32Array(600);

/** Laat iemand drinken en meet bij de diepste slok hoe ver de rand van de opening van de lippen zit. */
function drink(breed: number, hoog: number, schaal: number) {
  const drager = { schaal, hoofd: 1.1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  const ding = new THREE.Mesh(new THREE.CylinderGeometry(breed / 2, breed / 2, hoog, 12).translate(0, hoog / 2, 0));
  const beweger = maakBeweger(EIGEN);
  const vast = neemVast(ding, new THREE.Group());
  beweger.draag(vast.wijze, vast.vingers, vast.slok);
  const h: Personagehouding = { x: 4, y: 1, z: -2, hoek: 0.7, gebaar: 'koffie', snelheid: 0 };
  let [mond, sprong, slokken] = [0, 0, 0];
  const [opening, vorige] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < 1200; i++) {
    beweger.beweeg(h, SEC, drager, uit, 0);
    zetInHand(vast, false, h.hoek, schaal, SEC);
    vorige.copy(opening);
    opening.set(0, hoog, 0).applyQuaternion(ding.quaternion).add(ding.position);
    if (i > 60) sprong = Math.max(sprong, opening.distanceTo(vorige));
    if (i < 60 || slokdeel(EIGEN * 60 + (i + 1) * SEC, EIGEN) < 1) continue;
    slokken++;
    mond = Math.max(mond, Math.abs(opening.distanceTo(new THREE.Vector3(...plekVan(BOT.hoofd, ...LIPPEN))) - vast.slok.rand));
  }
  return { mond, sprong, slokken };
}

test.each([
  ['fles', 0.066, 0.215, 1],
  ['fles van een kind', 0.066, 0.215, 0.7],
  ['blikje', 0.062, 0.135, 1.05],
  ['beker', 0.085, 0.12, 0.9],
])('een %s komt met de rand tegen de lippen, zonder schok', (_, breed, hoog, schaal) => {
  const { mond, sprong, slokken } = drink(breed, hoog, schaal);
  expect(slokken).toBeGreaterThan(20);
  expect(mond).toBeLessThan(0.006);
  expect(sprong).toBeLessThan(0.05);
});

test.each([
  ['croissant', [0.16, 0.06, 0.07], 1],
  ['appel', [0.075, 0.075, 0.075], 0.75],
  ['halve boterham', [0.12, 0.05, 0.1], 1],
] as const)('een %s gaat met het eind naar de mond', (_, [x, y, z], schaal) => {
  const drager = { schaal, hoofd: 1.1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  const ding = new THREE.Mesh(new THREE.BoxGeometry(x, y, z).translate(0, y / 2, 0));
  const beweger = maakBeweger(EIGEN);
  const vast = neemVast(ding, new THREE.Group());
  beweger.draag(vast.wijze, vast.vingers, vast.slok);
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'koffie', snelheid: 0 };
  let [dichtst, happen] = [9, 0];
  for (let i = 0; i < 1200; i++) {
    beweger.beweeg(h, SEC, drager, uit, 0);
    zetInHand(vast, false, 0, schaal, SEC);
    if (i < 60 || slokdeel(EIGEN * 60 + (i + 1) * SEC, EIGEN) < 1) continue;
    happen++;
    ding.updateMatrixWorld(true);
    const mond = ding.worldToLocal(new THREE.Vector3(...plekVan(BOT.hoofd, ...LIPPEN)));
    ding.geometry.computeBoundingBox();
    dichtst = Math.min(dichtst, ding.geometry.boundingBox!.distanceToPoint(mond));
  }
  expect(happen).toBeGreaterThan(20);
  expect(dichtst).toBeLessThan(0.006);
});
