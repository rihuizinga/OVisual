import { expect, test } from 'vitest';
import type { RustigeNavigatie } from '@/lib/3d/navigatie';
import type { Plaats } from '../typen';
import { zonderTrein } from './dichteTrein';

/** Een trein van 100 meter langs x, met zijn wand op 1,4 meter; je loopt overal zo doorheen. */
const trein = { lengte: 100, naarTrein: ({ x, y, z }: Plaats) => ({ langs: x, opzij: z, hoogte: y }) };
const open = {
  stap: ({ x, y, z }: Plaats, dx: number, dz: number) => ({ x: x + dx, y, z: z + dz }),
  route: (_: Plaats, naar: Plaats) => [naar],
} as unknown as RustigeNavigatie;
const op = (x: number, z: number) => ({ x, y: 1, z });

test('door een open treindeur kun je niet naar binnen, langs de trein lopen wel', () => {
  const { stap, route } = zonderTrein(open, () => [{ trein }]);
  expect(stap(op(50, 1.5), 0, -0.3)).toEqual(op(50, 1.5));
  expect(stap(op(50, 1.5), 0.5, -0.3)).toEqual(op(50.5, 1.5));
  expect(stap(op(50, 1.5), 0, 0.5)).toEqual(op(50, 2));
  expect(route(op(50, 2), op(50, 0))).toBeNull();
  expect(route(op(50, 2), op(20, 2))).toEqual([op(20, 2)]);
});

test('sta je er toch in, dan kun je er altijd uit', () => {
  const { stap, route } = zonderTrein(open, () => [{ trein }]);
  expect(stap(op(50, 1), 0, 1)).toEqual(op(50, 2));
  expect(route(op(50, 1), op(50, 2))).toEqual([op(50, 2)]);
});
