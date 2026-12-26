import { expect, test } from 'vitest';
import type { Punt } from '../../src/lib/3d/spoor/spoorpad.ts';
import { legPerronspoor } from './perronspoor.ts';

const lijn: Punt[] = Array.from({ length: 21 }, (_, i) => [i * 100, 0]);
const perron: Punt[] = [[1300, 12], [1100, 12], [900, 12], [700, 12]];

test('rijdt bij de stop over het perronspoor en sluit vloeiend aan', () => {
  const uit = legPerronspoor(lijn, perron, [1000, 12]);
  expect(uit.filter(([, z]) => z === 12).map(([x]) => x)).toEqual([700, 900, 1100, 1300]);
  const [, bijna] = uit.find(([x]) => x === 600)!;
  expect(bijna).toBeGreaterThan(2);
  expect(bijna).toBeLessThan(12);
  expect(uit[0]).toEqual([0, 0]);
  expect(uit.at(-1)).toEqual([2000, 0]);
});

test('laat sporen los die een andere kant op gaan', () => {
  const zijtak: Punt[] = [[900, 5], [1000, 5], [1100, 60], [1200, 160]];
  expect(legPerronspoor(lijn, zijtak, [950, 5]).every(([, z]) => z < 45)).toBe(true);
});

test('loopt bij het beginstation door achter de trein', () => {
  const uit = legPerronspoor(lijn, [[-300, 4], [0, 4], [300, 4]], [0, 4]);
  expect(uit[0]).toEqual([-300, 4]);
});

test('vouwt niet dubbel als het perronspoor voorbij het begin ligt', () => {
  const uit = legPerronspoor(lijn, [[-5, 3], [-200, 3], [-400, 3]], [-5, 3]);
  expect(uit.map(([x]) => x)).toEqual([...uit.map(([x]) => x)].sort((a, b) => a - b));
});
