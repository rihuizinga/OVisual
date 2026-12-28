import * as THREE from 'three';
import { expect, test } from 'vitest';
import { zoekUitwijk } from './camera/helling';
import { lijnAchter, maakZicht, ruimteAchter } from './camera/ruimte';
import type { Hindernis } from './typen';
import { maakVolgcamera, zoekSchouder } from './volgcamera';

const hoofd = { x: 0, y: 1.6, z: 0 };
const naarZuid = { x: 0, y: 0, z: 1 };
const RECHT = { hoek: 0, helling: 0.16 };
const blok = (x1: number, x2: number, z1: number, z2: number, tot = 3, van = 0): Hindernis =>
  ({ vlak: [[x1, z1], [x2, z1], [x2, z2], [x1, z2]], van, tot });
const met = (...dicht: Hindernis[]) => maakZicht({ dicht });

test('zonder obstakels staat de camera waar je hem wilt', () => {
  expect(ruimteAchter(met(), hoofd, naarZuid, 5)).toBe(5);
});

test('een trein, een dunne muur of een muur die schuin staat houdt de camera tegen', () => {
  expect(ruimteAchter(met(blok(-20, 20, 2, 5)), hoofd, naarZuid, 5)).toBeCloseTo(1.78);
  expect(ruimteAchter(met(blok(-20, 20, 2, 2.05)), hoofd, naarZuid, 5)).toBeCloseTo(1.78);
  for (const schuin of [-0.5, -0.25, 0.1, 0.25, 0.5]) {
    const eind = 9 * schuin;
    const muur: Hindernis = { vlak: [[-9, 2 - eind], [9, 2 + eind], [9, 2.3 + eind], [-9, 2.3 - eind]], van: 0, tot: 3 };
    expect(ruimteAchter(met(muur), hoofd, naarZuid, 5), `schuin ${schuin}`).toBeLessThan(1.8);
  }
});

test('de camera gaat niet door het plafond of de vloer', () => {
  const laag = maakZicht({ dicht: [], hoogtes: () => [0, 2.5] });
  expect(lijnAchter(laag, hoofd, { x: 0, y: 1, z: 0 }, 5)).toBeLessThan(0.7);
  expect(lijnAchter(laag, hoofd, { x: 0, y: -1, z: 0 }, 5)).toBeLessThan(1.4);
});

test('de camera kijkt over een lage muur of plantenbak heen, en onder een kozijn door', () => {
  const uitwijk = (zicht: ReturnType<typeof met>, laag: Hindernis[] = []) => zoekUitwijk(zicht, hoofd, RECHT, 4.6, laag);
  expect(uitwijk(met())).toBe(0);
  expect(uitwijk(met(blok(-5, 5, 1, 9, 2)))).toBeGreaterThan(0.2);
  expect(uitwijk(met(), [blok(-0.6, 0.6, 0.5, 1, 1.2)])).toBeGreaterThan(0.1);
  expect(uitwijk(met(blok(-9, 9, 3, 3.2, 4, 2)))).toBeLessThan(0);
});

test('met een trein of muur vlak achter je kijkt de camera vooruit, en niet recht naar beneden', () => {
  expect(zoekUitwijk(met(blok(-90, 90, 0.9, 3.8, 4.6)), hoofd, RECHT, 4.6)).toBeLessThanOrEqual(0.3);
});

test('in een smalle ruimte kijkt de camera over je schouder, aan de kant waar ruimte is', () => {
  expect(zoekSchouder(met(), hoofd, 0, 4)).toBe(0);
  expect(zoekSchouder(met(), hoofd, 0, 1)).toBeCloseTo(0.42);
  const [rechts, links] = [blok(0.3, 1, -2, 2), blok(-1, -0.3, -2, 2)];
  expect(zoekSchouder(met(rechts), hoofd, 0, 1)).toBeCloseTo(-0.42);
  expect(Math.abs(zoekSchouder(met(rechts, links), hoofd, 0, 1))).toBeLessThan(0.1);
});

const HZ = 60;
/** Speelt twee seconden en houdt per beeld bij waar de camera staat, hoe ver hij van je af is en of er iets smals voor staat. */
function speel(dicht: Hindernis[], beweeg: (t: number) => { x?: number; z?: number; hoek?: number }) {
  const camera = new THREE.PerspectiveCamera(58, 0.46);
  const volg = maakVolgcamera(camera);
  return Array.from({ length: 2 * HZ }, (_, i) => {
    const { x = 0, z = 0, hoek = 0 } = beweeg(i / HZ);
    volg.ververs(1 / HZ, { x, y: 0, z }, 4.6, { hoek, helling: 0.16 }, { dicht });
    const { x: cx, z: cz } = camera.position;
    return { x: cx, z: cz, ver: Math.hypot(cx - x, cz - z), smal: volg.langsSmal() };
  });
}
const snelst = (beelden: readonly { ver: number }[]) =>
  Math.max(...beelden.slice(1).map(({ ver }, i) => Math.abs(ver - beelden[i]!.ver) * HZ));

test('draai je met een muur naast je, dan komt de camera er nooit in en schiet hij niet', () => {
  const beelden = speel([blok(0.8, 1.1, -20, 20, 6)], (t) => ({ hoek: -Math.min(Math.PI, Math.max(0, t - 0.2) * 1.7) }));
  expect(Math.max(...beelden.map(({ x }) => x))).toBeLessThan(0.75);
  expect(snelst(beelden)).toBeLessThan(15);
});

test('een smalle kolom valt weg in plaats van dat het beeld naar je hoofd schiet', () => {
  const beelden = speel([blok(-0.25, 0.25, 2, 2.5, 6)], (t) => ({ x: (t - 1) * 4 }));
  expect(Math.min(...beelden.map(({ ver }) => ver))).toBeGreaterThan(4);
  expect(Math.max(...beelden.map(({ smal }) => smal))).toBeGreaterThan(0.7);
  expect(beelden.at(-1)!.smal).toBeLessThan(0.05);
});
