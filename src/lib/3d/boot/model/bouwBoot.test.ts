import * as THREE from 'three';
import { expect, test } from 'vitest';
import { ZITHOOGTE, ZITPLEKKEN } from './banken';
import { maakBootvormen } from './bouwBoot';
import { BINNEN, HALF, HOOG, KUIP, LANG, omtrek } from './maten';

const vormen = maakBootvormen();
const delen = [vormen.romp, vormen.binnen, vormen.ruiten, vormen.letters];
const kader = (vorm: THREE.BufferGeometry) =>
  new THREE.Box3().setFromBufferAttribute(vorm.getAttribute('position') as THREE.BufferAttribute);

test('de boot past binnen zijn maten; alleen de stootrand steekt iets uit', () => {
  for (const vorm of delen) {
    const { min, max } = kader(vorm);
    expect(vorm.getAttribute('position').array.every(Number.isFinite)).toBe(true);
    expect(Math.max(-min.x, max.x)).toBeLessThan(HALF + 0.2);
    expect(Math.max(-min.z, max.z)).toBeLessThan(LANG / 2 + 0.2);
    expect(max.y).toBeLessThan(HOOG.nok + 0.05);
  }
  const { min, max } = kader(vormen.romp);
  expect(max.z - min.z).toBeGreaterThan(LANG - 0.1);
  expect(min.y).toBeLessThan(-0.55);
});

test('het deksel houdt het water uit de hele kuip', () => {
  const [dek, binnen] = [kader(vormen.deksel), kader(vormen.binnen)];
  expect(binnen.min.y).toBeLessThan(-0.5);
  expect(dek.min.y).toBeGreaterThan(0);
  expect(dek.max.y).toBeLessThan(HOOG.boord);
  expect(dek.max.x).toBeGreaterThanOrEqual(BINNEN);
  expect([dek.min.z, dek.max.z]).toEqual([KUIP.van, expect.closeTo(KUIP.tot, 5)]);
});

test('de boot is links en rechts gelijk, en de boeg is rond', () => {
  const punten = omtrek();
  for (const [x, z] of punten) expect(punten.some(([a, b]) => Math.hypot(a + x, b - z) < 1e-6), `${x}, ${z}`).toBe(true);
  expect(Math.min(...punten.map(([, z]) => z))).toBeCloseTo(-LANG / 2);
});

test('elke zitplek ligt op een bank binnen de kuip, met ruimte boven je hoofd', () => {
  const kap = new THREE.Mesh(vormen.romp, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const omhoog = new THREE.Raycaster();
  expect(ZITPLEKKEN).toHaveLength(32);
  for (const { x, y, z } of ZITPLEKKEN) {
    expect(Math.abs(x)).toBeLessThan(BINNEN);
    expect(z).toBeGreaterThan(KUIP.van);
    expect(z).toBeLessThan(KUIP.tot - 0.3);
    omhoog.set(new THREE.Vector3(x, y + ZITHOOGTE + 0.05, z), new THREE.Vector3(0, 1, 0));
    const boven = omhoog.intersectObject(kap)[0];
    if (boven) expect(boven.distance + 0.05, `plek ${x}, ${z}`).toBeGreaterThan(0.85);
  }
});

test('de naam staat één keer op de boot, met zijn midden op de punt van de boeg', () => {
  const plek = vormen.letters.getAttribute('position') as THREE.BufferAttribute;
  const uv = vormen.letters.getAttribute('uv');
  const hoeken = Array.from({ length: plek.count }, (_, i) => ({ x: plek.getX(i), z: plek.getZ(i), u: uv.getX(i) }));
  const voorop = hoeken.filter(({ z }) => z < -3);
  const links = voorop.filter(({ u }) => u === 0);
  const rechts = voorop.filter(({ u }) => u === 1);
  expect(links).toHaveLength(2);
  expect(rechts).toHaveLength(2);
  // Van voren gezien is stuurboord links, dus daar begint de naam.
  expect(links[0]!.x).toBeGreaterThan(0.5);
  expect(links[0]!.x).toBeCloseTo(-rechts[0]!.x, 2);
  for (const { x } of voorop.filter(({ u }) => u === 0.5)) expect(x).toBeCloseTo(0, 2);
});

test('de boot is licht genoeg voor een telefoon', () => {
  const driehoeken = delen.reduce((som, vorm) => som + vorm.index!.count / 3, 0);
  expect(driehoeken).toBeLessThan(25_000);
});
