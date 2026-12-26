import { expect, test } from 'vitest';
import { voltooi } from '../../navigatie/werk';
import { verdeelSchermen } from '../bewegend/schermen';
import { Bordenvel, verdeelOverVellen, type Uitsnede } from './bordenvel';

const raakt = (a: Uitsnede, b: Uitsnede) => a.x < b.x + b.b && b.x < a.x + a.b && a.y < b.y + b.h && b.y < a.y + a.h;
const loshoop = (delen: readonly Uitsnede[]) => delen.every((a, i) => delen.slice(i + 1).every((b) => !raakt(a, b)));

test('is een vel vol, dan komt er een tweede in plaats van een station dat niet te bouwen is', () => {
  const vel = new Bordenvel();
  const beelden = Array.from({ length: 40 }, (_, i) => vel.beeld(`bord ${i}`, 1900, 96, () => {}));
  for (const beeld of beelden) vel.hang('boven', beeld, [3, 0.4], { x: 0, y: 0, z: 0, graden: 0 });
  expect(vel.beeld('bord 3', 1900, 96, () => {})).toBe(beelden[3]);
  expect(voltooi(vel.bouw(-Infinity))).toHaveLength(2);
});

test('borden liggen los van elkaar op een vel dat niet hoger is dan nodig', () => {
  const beelden = Array.from({ length: 60 }, (_, i) => ({ b: 90 + ((i * 137) % 1100), h: [92.16, 384, 128, 64][i % 4]! }));
  const { plekken, vellen } = verdeelOverVellen(beelden);
  vellen.forEach(({ breed, hoog }, nummer) => {
    const hier = plekken.filter(({ vel }) => vel === nummer);
    expect(loshoop(hier)).toBe(true);
    expect(Math.max(...hier.map(({ x, b }) => x + b))).toBeLessThanOrEqual(breed);
    expect(Math.max(...hier.map(({ y, h }) => y + h))).toBe(hoog);
  });
  const vol = beelden.reduce((som, { b, h }) => som + b * h, 0);
  expect(vol / vellen.reduce((som, { breed, hoog }) => som + breed * hoog, 0)).toBeGreaterThan(0.7);
});

test.each([[4, 1], [10, 1], [12, 0.7], [16, 0.5]])('%i schermen passen los van elkaar op hun vel', (aantal, fijn) => {
  const { breed, hoog, hal, perrons } = verdeelSchermen(aantal, fijn);
  expect(perrons).toHaveLength(aantal);
  expect(loshoop([hal, ...perrons])).toBe(true);
  for (const { x, y, b, h } of [hal, ...perrons]) expect([x + b <= breed, y + h <= hoog]).toEqual([true, true]);
  expect(hoog).toBeLessThanOrEqual(2048);
});
