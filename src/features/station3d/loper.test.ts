import { expect, test } from 'vitest';
import { zetStap, zoekBegin, type Loopgebied } from './loper';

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

test('stapt niet van het perron af en niet in een trapgat', () => {
  expect(zetStap({ x: 9, z: 20, hoek: Math.PI / 2 }, loop, 1, gebied)).toMatchObject({ x: 9, z: 20 });
  expect(zetStap({ x: 5, z: 38, hoek: Math.PI }, loop, 1, gebied)).toMatchObject({ x: 5, z: 38 });
});

test('schuift langs de rand als je er schuin tegenaan loopt', () => {
  const stand = zetStap({ x: 9, z: 20, hoek: Math.PI / 4 }, loop, 1, gebied);
  expect(stand.x).toBe(9);
  expect(stand.z).toBeLessThan(20);
});

test('begint naast een trapgat, niet erin', () => {
  const stand = zoekBegin(gebied.perrons[0]!, [5, 45], [0, 1], gebied)!;
  expect(Math.abs(stand.x - 5)).toBeGreaterThan(1);
});
