import * as THREE from 'three';
import { expect, test } from 'vitest';
import type { Reiziger } from '../typen';
import { maakWolkjes } from './wolkje';

/** Iemand van 1,80 m, recht voor een camera op ooghoogte. */
function zegt(ver: number) {
  const camera = new THREE.PerspectiveCamera(60, 390 / 844, 0.05, 100);
  camera.position.set(0, 1.6, 0);
  const r = { wie: 1, aanwezig: true, zit: 0, houding: { x: 0, y: 0, z: -ver }, uiterlijk: { lijf: { lengte: 1.8 } } } as Reiziger;
  const wolkjes = maakWolkjes(camera);
  wolkjes.zeg(r, 'Mag ik je vervoerbewijs zien?', true);
  return wolkjes.ververs(0.1)!;
}

test('een zin weet waar de kin is, zodat hij nooit over het gezicht hoeft', () => {
  const [dichtbij, verder] = [zegt(0.8), zegt(4)];
  for (const { y, kin } of [dichtbij, verder]) expect(kin).toBeGreaterThan(y);
  // De kin zit op 1,50 m: net onder ooghoogte, dus net onder het midden van het beeld.
  expect(verder.kin).toBeCloseTo(0.5 + 0.1 / 4 / Math.tan(Math.PI / 6) / 2, 3);
  // Van dichtbij is het gezicht groter, en ligt er meer tussen.
  expect(dichtbij.kin! - dichtbij.y).toBeGreaterThan(3 * (verder.kin! - verder.y));
});
