import * as THREE from 'three';
import { expect, test } from 'vitest';
import { VOORHALLEN } from '../../../station/algemeen/voorhal/voorhallen';
import { maakMetselaar } from '../markt/vorm/metselaar';
import { bouwAlles } from '../markt/vorm/stap';
import { maakHollandsSpoor, STAPPEN } from '.';
import { hollandsSpoorHindernissen } from './hindernissen';
import { DEUREN, LUIFEL, OVERKAPPING, PORTAAL, TOREN } from './maten';

const STATION = { lat: 52.0697212219238, lng: 4.32250022888184 };
const ELDERS = { lat: 52.09, lng: 5.11 };
const stand = { lampen: { value: 0 }, vrij: { value: 0 } };

function bouw(fijn: boolean) {
  const m = maakMetselaar();
  bouwAlles(m, STAPPEN, fijn);
  return { vorm: m.klaar(), driehoeken: m.driehoeken() };
}

test('het gebouw is zo groot als gemeten', () => {
  const { min, max } = new THREE.Box3().setFromBufferAttribute(bouw(false).vorm.getAttribute('position') as THREE.BufferAttribute);
  expect(max.y).toBeCloseTo(TOREN.top, 0);
  expect(min.x).toBeLessThan(PORTAAL.omtrek[0]![0]);
  expect(max.x).toBeCloseTo(OVERKAPPING.tot, 1);
});

test('het blijft licht genoeg voor de telefoon', () => {
  const [ver, dichtbij] = [bouw(false), bouw(true)];
  expect(ver.driehoeken).toBeLessThan(10_000);
  expect(dichtbij.driehoeken).toBeLessThan(30_000);
  for (const { vorm } of [ver, dichtbij]) expect([...vorm.getAttribute('position').array].every(Number.isFinite)).toBe(true);
});

test('de drie doorgangen liggen voor de openingen in de hal', () => {
  const { deuren } = VOORHALLEN.GV!;
  const midden = deuren.map(([van, tot]) => (van + tot) / 2);
  DEUREN.forEach(({ x, breed }, i) => {
    expect(x - DEUREN[1].x, `deur ${i}`).toBeCloseTo(midden[i]! - midden[1]!, 0);
    expect(Math.abs(breed - (deuren[i]![1] - deuren[i]![0])), `deur ${i}`).toBeLessThan(0.1);
  });
});

test('voor geen enkele deur staat een zuil, en ertussen kan een fiets', () => {
  for (const zuil of LUIFEL.zuilen) for (const { x, breed } of DEUREN) expect(Math.abs(zuil - x)).toBeGreaterThan(breed / 2 + 0.2);
  LUIFEL.zuilen.slice(1).forEach((x, i) => expect(x - LUIFEL.zuilen[i]!).toBeGreaterThan(2));
  expect(hollandsSpoorHindernissen(STATION)).toHaveLength(LUIFEL.zuilen.length);
  expect(hollandsSpoorHindernissen(ELDERS)).toHaveLength(0);
});

test('het bestaat alleen in de buurt, bouwt zich af en ruimt zichzelf op', () => {
  const gebouw = maakHollandsSpoor(stand);
  expect(gebouw.verplaats(ELDERS)).toBeNull();
  const groep = gebouw.verplaats(STATION)!;
  let beelden = 0;
  while (gebouw.ververs({ x: groep.position.x, z: groep.position.z }) && beelden < 500) beelden++;
  expect(beelden).toBeLessThan(500);
  expect(groep.children.length).toBe(2);
  gebouw.opruimen();
  expect(gebouw.ververs({ x: 0, z: 0 })).toBe(false);
});
