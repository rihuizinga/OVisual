import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakDeurdienst } from './deurdienst';

function opzet() {
  const [stand, licht, lampen] = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Object3D()];
  const trein = { rijdt: false, kant: 1 as 1 | -1 | null };
  const deuren = maakDeurdienst({ stand, licht, lampen, perron: new THREE.Vector2() }, () => trein.rijdt, () => trein.kant);
  const wacht = (sec: number) => { for (let t = 0; t < sec; t += 0.05) deuren.stap(0.05); };
  return { stand, licht, trein, deuren, wacht };
}

test('alleen de perronkant gaat open, en sluiten begint met een waarschuwing', () => {
  const { stand, licht, deuren, wacht } = opzet();
  expect(deuren.open()).toBe(true);
  wacht(3.5);
  expect(stand.toArray()).toEqual([1, 0, 1, 0]);
  deuren.sluit();
  wacht(1);
  expect(deuren.stand).toBe(1);
  expect(licht.y + licht.w).toBe(0);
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
  expect(deuren.dicht).toBe(true);
  expect(deuren.open()).toBe(false);
});

test('bij vertrek sluit de deur van de conducteur als laatste, en op tijd', () => {
  const { deuren } = opzet();
  deuren.zet(1);
  const dichtBij: Record<string, number> = {};
  for (let nog = 20; nog > 0; nog -= 0.05) {
    deuren.volg(nog);
    deuren.stap(0.05);
    for (const groep of ['gewoon', 'eigen'] as const) if (deuren.van(groep).stand === 0) dichtBij[groep] ??= nog;
    if (nog > 10.1) expect(deuren.stand).toBe(1);
  }
  expect(dichtBij.gewoon).toBeGreaterThan(5);
  expect(dichtBij.eigen).toBeLessThan(5);
  expect(dichtBij.eigen).toBeGreaterThan(0);
  expect(deuren.dicht).toBe(true);
});

test('staat er iemand tussen, dan gaat die groep weer open en sluit pas als het vrij is', () => {
  const { deuren, wacht } = opzet();
  deuren.zet(1);
  deuren.volg(9);
  wacht(3);
  expect(deuren.stand).toBeLessThan(0.9);
  deuren.volg(6, (groep) => groep === 'gewoon');
  wacht(3);
  expect(deuren.stand).toBe(1);
  deuren.volg(0, (groep) => groep === 'gewoon');
  wacht(5);
  expect(deuren.van('eigen').stand).toBe(0);
  expect(deuren.dicht).toBe(false);
  deuren.volg(0);
  wacht(5);
  expect(deuren.dicht).toBe(true);
});
