import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakBusvormen } from './bouwBus';
import { HALF, HOOG, LANG } from './maten';
import { STOELEN } from './stoelen';

const vormen = maakBusvormen();
const delen = [vormen.romp, vormen.binnen, vormen.ruiten];
const kader = (vorm: THREE.BufferGeometry) =>
  new THREE.Box3().setFromBufferAttribute(vorm.getAttribute('position') as THREE.BufferAttribute);

test('de bus past binnen zijn maten en staat niet in de weg', () => {
  for (const vorm of delen) {
    const { min, max } = kader(vorm);
    // De spiegels steken iets uit.
    expect(min.x).toBeGreaterThan(-HALF - 0.3);
    expect(max.x).toBeLessThan(HALF + 0.3);
    expect(min.z).toBeGreaterThan(-0.15);
    expect(max.z).toBeLessThan(LANG + 0.15);
    expect(min.y).toBeGreaterThan(0.05);
    expect(max.y).toBeLessThan(HOOG.dak + 0.4);
  }
});

test('alle bussen samen delen vormen die klein genoeg zijn voor een telefoon', () => {
  const driehoeken = delen.reduce((som, vorm) => som + (vorm.index ?? vorm.getAttribute('position')).count / 3, 0);
  const bytes = delen.reduce((som, vorm) => som + Object.values(vorm.attributes)
    .reduce((deel, { array }) => deel + array.byteLength, vorm.index?.array.byteLength ?? 0), 0);
  expect(driehoeken).toBeLessThan(25_000);
  expect(bytes).toBeLessThan(3_000_000);
});

test('geen getal is stuk, en er zijn stoelen aan allebei de kanten', () => {
  for (const vorm of delen) expect(vorm.getAttribute('position').array.every(Number.isFinite)).toBe(true);
  expect(STOELEN.some(({ x }) => x < 0) && STOELEN.some(({ x }) => x > 0)).toBe(true);
});
