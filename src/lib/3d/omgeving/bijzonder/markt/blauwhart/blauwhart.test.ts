import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakProjectie } from '../../../../spoor/wereld';
import { marktHindernissen } from '../hindernissen';
import { maakBlauwHart } from '.';
import { PLEK } from './maten';
import { bouwHart, glasplaten } from './vorm';

const STATION = { lat: 52.0066680908203, lng: 4.35638904571533 };

test('het hart staat op de grond, is manshoog en heeft links en rechts evenveel glas', () => {
  const maat = new THREE.Box3().setFromPoints(glasplaten().flat());
  expect(maat.min.y).toBeGreaterThan(0);
  expect(maat.min.y).toBeLessThan(0.2);
  expect(maat.max.y).toBeGreaterThan(2.2);
  expect(maat.max.y).toBeLessThan(2.8);
  expect(maat.min.x).toBeCloseTo(-maat.max.x);
});

test('bovenin zit een deuk en onderin een punt, zoals bij een hart', () => {
  const hoogte = (van: number, tot: number, kies: (...y: number[]) => number) =>
    kies(...glasplaten().flat().filter(({ x }) => x >= van && x <= tot).map(({ y }) => y));
  expect(hoogte(0, 0.05, Math.max)).toBeLessThan(hoogte(0.6, 1.3, Math.max) - 0.2);
  expect(hoogte(0, 0.2, Math.min)).toBeLessThan(hoogte(0.9, 1.3, Math.min) - 0.4);
});

test('elke glasplaat kijkt naar buiten', () => {
  const [punt, naar] = [bouwHart().glas.getAttribute('position'), bouwHart().glas.getAttribute('normal')];
  let fout = 0;
  for (let i = 0; i < punt.count; i += 3) {
    const kant = Math.sign(punt.getX(i) + punt.getX(i + 1) + punt.getX(i + 2)) || 1;
    const uit = new THREE.Vector3().fromBufferAttribute(punt, i).sub(new THREE.Vector3(kant * 0.4, 1.27, 0));
    if (uit.dot(new THREE.Vector3().fromBufferAttribute(naar, i)) < 0) fout++;
  }
  // Alleen in de naad tussen de helften liggen een paar platen scheef.
  expect(fout).toBeLessThan(punt.count / 3 / 15);
});

test('je loopt eromheen, en het brandt alleen in het donker', () => {
  const [x, z] = maakProjectie(STATION)([PLEK.lat, PLEK.lng]);
  const erop = marktHindernissen(STATION).filter(({ vlak }) => {
    const [mx, mz] = [0, 1].map((k) => vlak.reduce((som, hoek) => som + hoek[k]!, 0) / vlak.length) as [number, number];
    return Math.hypot(mx - x, mz - z) < 0.1;
  });
  expect(erop).toHaveLength(1);
  const lampen = { value: 0 };
  const hart = maakBlauwHart({ lampen });
  hart.zet(STATION);
  const glas = (hart.groep.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
  hart.ververs({ x, z }, 0, 0);
  expect(glas.emissiveIntensity).toBe(0);
  lampen.value = 1;
  hart.ververs({ x, z }, 0, 0);
  expect(glas.emissiveIntensity).toBeGreaterThan(1);
  hart.ververs({ x: x + 900, z }, 0, 0);
  expect(hart.groep.visible).toBe(false);
  hart.opruimen();
});
