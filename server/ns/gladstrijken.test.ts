import { expect, test } from 'vitest';
import type { Punt } from '../../src/lib/3d/spoor/spoorpad.ts';
import { strijkGlad } from './gladstrijken.ts';

test('haalt een knik eruit en houdt begin en eind op hun plek', () => {
  const uit = strijkGlad([[0, 0], [400, 0], [404, 6], [800, 6]]);
  expect(uit[0]).toEqual([0, 0]);
  expect(uit.at(-1)![0]).toBeCloseTo(800);
  const hoeken = uit.slice(1).map(([x, z], i) => Math.atan2(z - (uit[i] as Punt)[1], x - (uit[i] as Punt)[0]));
  expect(Math.max(...hoeken.map(Math.abs))).toBeLessThan(0.1);
});
