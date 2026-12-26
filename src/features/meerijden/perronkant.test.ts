import { expect, test } from 'vitest';
import type { PadPlek, Punt } from '@/lib/3d/spoor/spoorpad';
import { perronkant } from './perronkant';

/** Een trein die naar het oosten rijdt; het zuiden (z groter) ligt dan rechts. */
const plekken = Array.from({ length: 9 }, (_, i): PadPlek => ({ x: i * 10, z: 0, dx: 1, dz: 0 }));
const perron = (van: number, tot: number): Punt[] => [[-20, van], [120, van], [120, tot], [-20, tot]];

test('vindt het perron rechts of links in de rijrichting', () => {
  expect(perronkant(plekken, [perron(1.6, 8)])).toBe(1);
  expect(perronkant(plekken, [perron(-8, -1.6)])).toBe(-1);
  expect(perronkant(plekken.map((plek) => ({ ...plek, dx: -1 })), [perron(1.6, 8)])).toBe(-1);
});

test('zonder perron langs dit spoor blijft de kant onbekend', () => {
  expect(perronkant(plekken, [perron(6, 12)])).toBeNull();
  expect(perronkant(plekken, [])).toBeNull();
});
