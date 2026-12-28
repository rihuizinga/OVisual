import * as THREE from 'three';
import { expect, test } from 'vitest';
import bestand from '@/services/omgeving/straatbeeld/DT.json';
import { breekAf, deelIn, naarUv } from './beeld/atlas';
import { isTekenbaar } from './beeld/borden';
import { hangOp } from './hangplek';
import { bordhindernissen, maakStraatbeeld } from './maakStraatbeeld';
import type { Straatbeeld } from './typen';
import { bordvorm, zetPlaat } from './vormen';

const delft = bestand as unknown as Straatbeeld;
const midden = { lat: 52.0066680908203, lng: 4.35638904571533 };

test('elk bord in het bestand van Delft kunnen we tekenen, en er staat geen kenteken in', () => {
  const borden = delft.palen.flatMap(([, , , eraan]) => eraan);
  expect(borden.length).toBeGreaterThan(800);
  expect(borden.filter(([beeld]) => !isTekenbaar(beeld))).toEqual([]);
  expect(borden.filter(([, , tekst = '']) => /\b\w{1,3}-\w{1,3}-\w{1,3}\b/.test(tekst))).toEqual([]);
});

test('alle borden en teksten passen naast elkaar in één plaatje', () => {
  const { hoog, borden, teksten } = deelIn(delft.palen.flatMap(([, , , borden]) => hangOp(borden).platen));
  expect(hoog).toBeLessThanOrEqual(1280);
  const vakken = [...borden.values(), ...teksten.values()];
  expect(new Set(vakken.map(String)).size).toBe(vakken.length);
  for (const [x, y, breed, h] of vakken) expect(x + breed <= 1024 && y >= 16 && y + h <= hoog).toBe(true);
  expect(naarUv([0, 0, 1024, hoog], hoog, 50, 50)).toEqual([0.5, 0.5]);
});

test('borden hangen onder elkaar boven je hoofd, met het onderbord onder zijn eigen bord', () => {
  const { platen, top } = hangOp([['C2', 90, 'uitgezonderd'], ['E1', 90], ['B6', 270]]);
  const y = (naam: string) => platen.find((plaat) => plaat.naam === naam)!.y;
  expect(y('C2')).toBeGreaterThan(y('uitgezonderd'));
  expect(y('uitgezonderd')).toBeGreaterThan(y('E1'));
  expect(y('B6')).toBeLessThan(2.6);
  expect(Math.min(...platen.map((plaat) => plaat.y))).toBeGreaterThan(2.3);
  expect(top).toBeGreaterThan(y('C2'));
});

test('zoneborden onder elkaar zijn samen één bord, en een ander bord of onderbord hoort daar niet bij', () => {
  const zone = hangOp([['A1/30/zone', 90], ['E1/zone', 90], ['E9/zone', 90]]);
  expect(zone.platen.map(({ naam }) => naam)).toEqual(['E9/zone+', 'E1/zone+', 'A1/30/zone']);
  const [onder, midden, boven] = zone.platen.map(({ y }) => y) as [number, number, number];
  expect(midden - onder).toBeCloseTo(0.6);
  expect(boven - midden).toBeCloseTo(0.3 + 0.43);
  expect(zone.top).toBeLessThan(4.5);
  expect(hangOp([['A1/30/zone', 90], ['E9', 90]]).platen.map(({ naam }) => naam)).toEqual(['E9', 'A1/30/zone']);
});

test('de voorkant van de plaat kijkt de goede kant op, en aan de achterkant zit geen bord', () => {
  const indeling = deelIn([{ soort: 'bord', naam: 'C2' }]);
  const vorm = bordvorm('C2', indeling).applyMatrix4(zetPlaat([10, 20], 2.5, 90, 0.05));
  const normaal = new THREE.Vector3().fromBufferAttribute(vorm.getAttribute('normal'), 0);
  // 90 graden is oost, dus naar +x.
  expect(normaal.x).toBeCloseTo(1);
  const [a, b, c] = [0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(vorm.getAttribute('position'), vorm.index!.getX(i)));
  expect(b!.sub(a!).cross(c!.sub(a!)).normalize().dot(normaal)).toBeCloseTo(1);
  expect(a!.x).toBeGreaterThan(10);
});

test('je loopt om palen heen, maar niet om borden aan een lantaarn', () => {
  const eigen = delft.palen.filter(([, , aan]) => aan === 'paal').length;
  const hindernissen = bordhindernissen({ palen: delft.palen }, midden);
  expect(hindernissen).toHaveLength(eigen);
  expect(hindernissen.every(({ van, tot }) => van === 0 && tot >= 2)).toBe(true);
});

test('alles staat in één reeks, en van ver is er niets te zien', () => {
  const borden = maakStraatbeeld(delft, midden);
  const camera = { x: 0, y: 1.7, z: 0 };
  for (let i = 0; i < 5000 && !borden.ververs(camera); i++);
  const reeksen = borden.groep.children.filter((deel) => deel instanceof THREE.BatchedMesh);
  expect(reeksen).toHaveLength(1);
  const reeks = reeksen[0]!;
  const zichtbaar = () => Array.from({ length: reeks.instanceCount }, (_, id) => reeks.getVisibleAt(id)).filter(Boolean).length;
  expect(zichtbaar()).toBeGreaterThan(10);
  expect(zichtbaar()).toBeLessThan(reeks.instanceCount / 2);
  borden.ververs({ x: 0, y: 400, z: 0 });
  expect(zichtbaar()).toBe(0);
  borden.opruimen();
  expect(borden.groep.children).toHaveLength(0);
});

test('een lange tekst breekt af op woorden', () => {
  expect(breekAf('ma t/m zo 8-21 h max. 3 h', 16)).toEqual(['ma t/m zo 8-21 h', 'max. 3 h']);
  expect(breekAf('parkeerschijf', 5)).toEqual(['parkeerschijf']);
});
