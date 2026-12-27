import * as THREE from 'three';
import { expect, test } from 'vitest';
import { kiesPlek, langsWand, maakGangcamera, maakGanghoek, type Rijtuig } from './gangcamera';

/** Een rechte trein langs de x-as, 2,8 meter breed, met een plafond op 2,2 meter. */
const trein: Rijtuig = {
  naarTrein: ({ x, y, z }) => ({ langs: x, opzij: z, hoogte: y }),
  naarWereld: ({ langs, opzij, hoogte }) => ({ x: langs, y: hoogte, z: opzij }),
  hoekInWereld: (_, hoek) => hoek,
  vrijBinnen: ({ opzij, hoogte }) => Math.abs(opzij) < 1.4 && hoogte > 0 && hoogte < 2.2,
};
const ik = { x: 20, y: 0, z: 0 };
const graden = (hoek: number) => (hoek * 180) / Math.PI;

test('langs het gangpad hangt de camera recht achter je, onder het plafond', () => {
  const { hoogte, afstand } = kiesPlek(trein, ik, Math.PI / 2, 3.1);
  expect(afstand).toBeCloseTo(3.1);
  expect(hoogte).toBeGreaterThan(1.5);
  expect(hoogte).toBeLessThan(1.96);
});

test('dwars op het gangpad komt hij dichterbij, zodat hij niet in de wand staat', () => {
  const { afstand } = kiesPlek(trein, ik, 0, 3.1);
  expect(afstand).toBeGreaterThan(0.9);
  expect(afstand).toBeLessThan(1.2);
});

test('vlak langs de wand blijft hij in de lengte van de trein, zodat hij niet in je nek staat', () => {
  const opzij = 0.75;
  const hoek = langsWand(0, opzij);
  expect(kiesPlek(trein, { ...ik, z: opzij }, hoek, 3.1).afstand).toBeGreaterThan(1.2);
  // Aan de ruime kant hoeft dat niet.
  expect(langsWand(Math.PI, opzij)).toBe(Math.PI);
});

test('hij wisselt pas van kant als je echt bent omgedraaid', () => {
  const kies = maakGanghoek();
  expect(graden(kies(Math.PI / 2))).toBeCloseTo(90);
  expect(kies(-0.05)).toBeGreaterThan(0);
  expect(graden(kies(-Math.PI / 2))).toBeCloseTo(-90);
  expect(kies(0.05)).toBeLessThan(0);
});

test('omdraaien gaat zonder sprong en eindigt weer achter je', () => {
  const camera = new THREE.PerspectiveCamera(64, 390 / 844);
  const beeld = maakGangcamera(camera);
  const kijk = { hoek: Math.PI / 2, helling: 0.16 };
  const stap = () => beeld.ververs(1 / 60, trein, ik, kijk, 4.6);
  for (let i = 0; i < 60; i++) stap();
  expect(camera.position.x).toBeCloseTo(ik.x - 3.1, 1);
  kijk.hoek = -Math.PI / 2;
  let verst = 0;
  for (let i = 0; i < 180; i++) {
    const was = camera.position.clone();
    stap();
    verst = Math.max(verst, was.distanceTo(camera.position));
    expect(Math.abs(camera.position.z)).toBeLessThan(1.15);
  }
  expect(verst).toBeLessThan(0.3);
  expect(camera.position.x).toBeCloseTo(ik.x + 3.1, 1);
});

test('sta je op en draai je meteen naar de deur, dan blijft de camera binnen en gaat hij rustig naar achteren', () => {
  const camera = new THREE.PerspectiveCamera(64, 390 / 844);
  const beeld = maakGangcamera(camera);
  // De ogen van wie bij het raam zat; de gewone camera schiet intussen dwars door de wand naar achteren.
  camera.position.set(ik.x, 1.18, 0.7);
  beeld.vanStoel();
  const was = camera.position.clone();
  for (let i = 1; i <= 40; i++) {
    camera.position.set(ik.x, 2, Math.min(4.6, i));
    beeld.ververs(1 / 30, trein, ik, { hoek: 0, helling: 0.16 }, 4.6);
    expect(Math.abs(camera.position.z)).toBeLessThan(1.4);
    expect(camera.position.distanceTo(was)).toBeLessThan(0.35);
    was.copy(camera.position);
    if (i === 1) expect(beeld.doorOgen()).toBe(true);
  }
  expect(beeld.doorOgen()).toBe(false);
});
