import { expect, test } from 'vitest';
import type { Loopdeel } from '@/lib/3d/trein/loopvlakken';
import { betereStoel, naastStoelen } from './inTrein';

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

test('kies je een klapstoel, dan loop je door naar een plek aan het raam, als die dichtbij genoeg is', () => {
  const klap = stoel(1, { raam: undefined });
  const recht = { route: (_: unknown, naar: Stoel['gang']) => [naar] };
  const raam = (z: number) => stoel(z, { fijn: true });
  expect(betereStoel([klap, stoel(3), raam(6), raam(4)], klap, IK, recht)).toMatchObject({ x: 0, z: 4 });
  // Boven of beneden mag ook; verder dan tien meter niet.
  expect(betereStoel([klap, stoel(4, { fijn: true, y: 3, gang: { x: 0, y: 3, z: 4 } })], klap, IK, recht)).toMatchObject({ y: 3 });
  expect(betereStoel([klap, raam(12)], klap, IK, recht)).toBeNull();
  expect(betereStoel([klap, raam(4)], klap, IK, { route: () => null })).toBeNull();
  expect(betereStoel([stoel(3), raam(4)], stoel(3), IK, recht)).toBeNull();
});

test('je zit liever met een vrije stoel naast je dan tegen iemand aan', () => {
  const klap = stoel(1, { raam: undefined });
  const recht = { route: (_: unknown, naar: Stoel['gang']) => [naar] };
  const paar = [stoel(6, { fijn: true, x: 1.1 }), stoel(6, { id: 'gang-6', x: 0.65 })];
  const vol = stoel(4, { fijn: true, x: 1.1 });
  expect(betereStoel([klap, vol, ...paar], klap, IK, recht)).toMatchObject({ z: 6 });
  expect(betereStoel([klap, vol], klap, IK, recht)).toMatchObject({ z: 4 });
  expect(naastStoelen([vol, ...paar], IK).map(({ z }) => z)).toEqual([6, 6, 4]);
});
