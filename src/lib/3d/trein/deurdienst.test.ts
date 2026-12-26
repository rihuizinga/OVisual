import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakDeurdienst } from './deurdienst';

function opzet() {
  const [stand, lampen] = [new THREE.Vector2(), new THREE.Object3D()];
  const trein = { rijdt: false, kant: 1 as 1 | -1 | null };
  const deuren = maakDeurdienst(stand, lampen, () => trein.rijdt, () => trein.kant);
  const wacht = (sec: number) => { for (let t = 0; t < sec; t += 0.05) deuren.stap(0.05); };
  return { stand, trein, deuren, wacht };
}

test('alleen de perronkant gaat open, en sluiten begint met een waarschuwing', () => {
  const { stand, deuren, wacht } = opzet();
  expect(deuren.open()).toBe(true);
  wacht(3.5);
  expect([stand.x, stand.y]).toEqual([1, 0]);
  deuren.sluit();
  wacht(1);
  expect(deuren.stand).toBe(1);
  wacht(4);
  expect(deuren.dicht).toBe(true);
});

test('tijdens het rijden of zonder perron blijven de deuren dicht', () => {
  const { trein, deuren, wacht } = opzet();
  trein.kant = null;
  expect(deuren.open()).toBe(false);
  trein.kant = -1;
  deuren.zet(1);
  trein.rijdt = true;
  wacht(0.1);
  expect(deuren.stand).toBe(0);
  expect(deuren.open()).toBe(false);
});
