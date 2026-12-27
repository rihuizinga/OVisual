import { expect, test } from 'vitest';
import type { Loopdeel } from '@/lib/3d/trein/loopvlakken';
import { naastStoelen } from './inTrein';

type Stoel = Loopdeel['zitplekken'][number];

const IK = { x: 0, y: 1, z: 0 };
/** Een stoel rechts van het gangpad, dat van zuid naar noord loopt. */
const stoel = (z: number, anders: Partial<Stoel> = {}) => ({
  id: `stoel-${z}`, x: 0.8, y: 1, z, hoek: 0, klasse: 2, gang: { x: 0, y: 1, z }, raam: { x: 1.4, y: 2, z: z - 1 }, ...anders,
}) as Stoel;

test('je loopt naar een stoel met een raam, niet naar de klapstoel bij de deur', () => {
  const bijDeur = stoel(1, { raam: undefined });
  const dwars = stoel(2, { hoek: -Math.PI / 2 });
  expect(naastStoelen([bijDeur, dwars, stoel(9), stoel(6)], IK).map(({ z }) => z)).toEqual([6, 9]);
  expect(naastStoelen([dwars, bijDeur], IK).map(({ z }) => z)).toEqual([1, 2]);
});
