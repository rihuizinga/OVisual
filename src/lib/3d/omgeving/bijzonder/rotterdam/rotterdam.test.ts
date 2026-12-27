import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakMetselaar } from '../markt/vorm/metselaar';
import { bouwAlles } from '../markt/vorm/stap';
import { maakRotterdam, STAPPEN } from '.';
import { rotterdamHindernissen } from './hindernissen';
import { DAKRAMEN, GLASDAK, GOLF, GOTEN, GROOT, HALTEKAP, HALTEKAPPEN, HOEK, KAP, LAAG, opKap, VOORGEVEL } from './maten';

const STATION = { lat: 51.9249992370605, lng: 4.46888875961304 };
const ELDERS = { lat: 52.09, lng: 5.11 };

function bouw(fijn: boolean) {
  const m = maakMetselaar();
  bouwAlles(m, STAPPEN, fijn);
  return { vorm: m.klaar(), driehoeken: m.driehoeken() };
}

test('het dak is zo groot en zo hoog als op de hoogtekaart', () => {
  const { min, max } = new THREE.Box3().setFromBufferAttribute(bouw(false).vorm.getAttribute('position') as THREE.BufferAttribute);
  expect(max.y).toBeCloseTo(HOEK.punt[1], 1);
  expect(min.y).toBeGreaterThanOrEqual(0);
  expect(min.x).toBeCloseTo(KAP.hoek[0], 0);
  expect(max.x).toBeLessThan(160);
});

/** Losse metingen op de hoogtekaart, midden op elk vlak. */
test.each([
  ['grote zijde', GROOT, 57, 95, 16.3], ['grote zijde hoger', GROOT, 72, 97, 19.9], ['grote zijde bij de punt', GROOT, 98, 134, 24.5],
  ['lage zijde', LAAG, 84, 86, 10.4], ['lage zijde bij de rand', LAAG, 104, 89, 11.9],
] as const)('%s ligt binnen een halve meter van de meting', (_, vlak, x, z, gemeten) => {
  expect(Math.abs(vlak(x, z) - gemeten)).toBeLessThan(0.6);
});

test('de golven passen precies op de kap', () => {
  expect((GOLF.tot - GOLF.van) / GOLF.breed).toBeCloseTo(43, 1);
  const [x, z] = opKap(KAP.lang, KAP.diep);
  expect(Math.hypot(x - HOEK.achterOost[0], z - HOEK.achterOost[2])).toBeLessThan(36);
});

test('dakkappen, goten en gevel blijven onder de grote zijde', () => {
  const hoek = ([x, , z]: readonly [number, number, number]) => new THREE.Vector3(x, 0, z);
  const zijde = new THREE.Triangle(hoek(HOEK.nok), hoek(HOEK.punt), hoek(HOEK.voet));
  for (const [x, z] of [...DAKRAMEN, ...GOTEN.groot.flat(), ...VOORGEVEL]) {
    expect(zijde.containsPoint(new THREE.Vector3(x, 0, z)), `${x}, ${z}`).toBe(true);
  }
});

test('het blijft licht genoeg voor de telefoon', () => {
  const [ver, dichtbij] = [bouw(false), bouw(true)];
  expect(ver.driehoeken).toBeLessThan(2_000);
  expect(dichtbij.driehoeken).toBeLessThan(24_000);
  for (const { vorm } of [ver, dichtbij]) expect([...vorm.getAttribute('position').array].every(Number.isFinite)).toBe(true);
});

test('het bestaat alleen in de buurt en ruimt zichzelf op', () => {
  const gebouw = maakRotterdam({ lampen: { value: 0 }, vrij: { value: 0 } });
  expect(gebouw.verplaats(ELDERS)).toBeNull();
  expect(gebouw.verplaats(STATION)!.children.length).toBeGreaterThan(0);
  gebouw.opruimen();
  expect(gebouw.ververs({ x: 0, z: 0 })).toBe(false);
});

test('om het glazen dak, de punt en de palen loop je heen, en alleen in Rotterdam', () => {
  const hindernissen = rotterdamHindernissen(STATION);
  expect(hindernissen).toHaveLength(2 + HALTEKAPPEN.length * HALTEKAP.stijlen);
  hindernissen[0]!.vlak.forEach(([x, z], i) => {
    expect(x).toBeCloseTo(GLASDAK.hoeken[i]![0], 1);
    expect(z).toBeCloseTo(GLASDAK.hoeken[i]![1], 1);
  });
  expect(rotterdamHindernissen(ELDERS)).toHaveLength(0);
});
