import { expect, test } from 'vitest';
import { magStaan, zetStap, zoekBegin, type Loopgebied, type Loopstand } from './loper';

const gebied: Loopgebied = {
  perrons: [[[0, 0], [10, 0], [10, 100], [0, 100]]],
  gaten: [[[4, 40], [6, 40], [6, 50], [4, 50]]],
};
const loop = { vooruit: 1, draai: 0 } as const;

test('loopt in de kijkrichting', () => {
  const stand = zetStap({ x: 5, z: 20, hoek: 0 }, loop, 1, gebied);
  expect(stand.z).toBeCloseTo(17.6);
  expect(stand.x).toBeCloseTo(5);
});

/** Loopt tien seconden door, in kleine stapjes zoals op het scherm. */
function loopDoor(begin: Loopstand): Loopstand[] {
  const weg = [begin];
  for (let i = 0; i < 100; i++) weg.push(zetStap(weg.at(-1)!, loop, 0.1, gebied));
  return weg;
}

test('stapt niet van het perron af en niet in een trapgat', () => {
  for (const begin of [{ x: 9, z: 20, hoek: Math.PI / 2 }, { x: 5, z: 38, hoek: Math.PI }]) {
    expect(loopDoor(begin).every(({ x, z }) => magStaan(x, z, gebied))).toBe(true);
  }
});

test('schuift langs de rand als je er schuin tegenaan loopt', () => {
  const stand = loopDoor({ x: 9, z: 20, hoek: Math.PI / 4 }).at(-1)!;
  expect(stand.x).toBeGreaterThan(8.5);
  expect(stand.z).toBeLessThan(10);
});

test('begint naast een trapgat, niet erin', () => {
  const stand = zoekBegin(gebied.perrons[0]!, [5, 45], [0, 1], gebied)!;
  expect(Math.abs(stand.x - 5)).toBeGreaterThan(1);
});
