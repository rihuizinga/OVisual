import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakDeurdienst } from './deurdienst';

function opzet() {
  const beeld = Array.from({ length: 5 }, () => new THREE.Vector2());
  const [lampen, perron] = [new THREE.Object3D(), new THREE.Vector2()];
  const trein = { rijdt: false, kant: 1 as 1 | -1 | null };
  const deuren = maakDeurdienst({ deuren: beeld, lampen, perron, aantal: 3, eigen: 1 }, () => trein.rijdt, () => trein.kant);
  const wacht = (sec: number) => { for (let t = 0; t < sec; t += 0.05) deuren.stap(0.05); };
  const standen = () => beeld.map(({ x }) => x);
  return { standen, perron, lampen, trein, deuren, wacht };
}

test('alleen de perronkant gaat open, en sluiten begint met een waarschuwing', () => {
  const { standen, perron, lampen, deuren, wacht } = opzet();
  expect(deuren.open()).toBe(true);
  wacht(3.5);
  expect(standen()).toEqual([1, 1, 1, 0, 0]);
  expect(perron.toArray()).toEqual([1, 0]);
  deuren.sluit();
  wacht(1);
  expect(deuren.stand).toBe(1);
  wacht(4);
  expect(deuren.dicht).toBe(true);
  expect(lampen.visible).toBe(false);
});

test('met een knop gaat alleen die ene deur open, en bij het vertrek sluit hij gewoon mee', () => {
  const { standen, deuren, wacht } = opzet();
  expect(deuren.openDeur(2)).toBe(true);
  wacht(3.5);
  expect(standen()).toEqual([0, 0, 1, 0, 0]);
  expect(deuren.dicht).toBe(false);
  deuren.volg(0);
  wacht(5);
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

test('staat er iemand tussen, dan gaat alleen die deur weer open en sluit pas als het vrij is', () => {
  const { deuren, wacht } = opzet();
  deuren.zet(1);
  deuren.volg(9);
  wacht(3);
  expect(deuren.stand).toBeLessThan(0.9);
  deuren.volg(6, (deur) => deur === 0);
  wacht(3);
  expect([deuren.bij(0).stand, deuren.bij(2).stand]).toEqual([1, 0]);
  deuren.volg(0, (deur) => deur === 0);
  wacht(5);
  expect(deuren.van('eigen').stand).toBe(0);
  expect(deuren.dicht).toBe(false);
  deuren.volg(0);
  wacht(5);
  expect(deuren.dicht).toBe(true);
});

test('rijdt de trein al, dan blijft de deur waar iemand in staat open tot die vrij is', () => {
  const { trein, standen, deuren } = opzet();
  deuren.zet(1);
  trein.rijdt = true;
  const rijd = (sec: number, bezet: number | null) => {
    for (let t = 0; t < sec; t += 0.05) deuren.stap(0.05, (deur) => deur === bezet);
  };
  rijd(3, 0);
  expect(standen().slice(0, 3)).toEqual([1, 0, 0]);
  expect(deuren.dicht).toBe(false);
  rijd(2.5, null);
  expect(standen()[0]).toBeGreaterThan(0);
  rijd(3, null);
  expect(deuren.dicht).toBe(true);
  rijd(1, 0);
  expect(deuren.dicht).toBe(true);
});
