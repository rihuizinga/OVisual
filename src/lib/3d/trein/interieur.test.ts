import { expect, test } from 'vitest';
import { zetStap, type Loopstand } from '../lopen/loper';
import { zetOpStoelen } from '../mensen/gedrag';
import { gangpad } from './interieur';

/** Spoor dat schuin over de kaart ligt, zoals bijna overal. */
const schuin = (langs: number) => ({ x: langs * 0.6, z: langs * 0.8, dx: 0.6, dz: 0.8 });

test('door een smal, schuin gangpad loop je van het ene naar het andere eind', () => {
  const gebied = { perrons: [gangpad(schuin, 0, 100)], gaten: [] };
  // Iets scheef kijken mag je niet laten vastlopen.
  let stand: Loopstand = { x: 6, z: 8, hoek: Math.atan2(0.6, -0.8) + 0.15 };
  for (let i = 0; i < 400; i++) stand = zetStap(stand, { vooruit: 1, draai: 0 }, 0.1, gebied);
  expect(Math.hypot(stand.x, stand.z)).toBeGreaterThan(90);
});

test('niemand deelt een stoel, en buren kunnen met elkaar praten', () => {
  const stoelen = Array.from({ length: 10 }, (_, i) => ({ x: i * 0.47, z: 0, hoek: 0 }));
  const mensen = zetOpStoelen(stoelen, 20, () => 0.5);
  expect(new Set(mensen.map(({ x }) => x)).size).toBe(10);
  expect(mensen.every(({ zit }) => zit)).toBe(true);
  mensen.forEach(({ maatje }, i) => maatje !== null && expect(mensen[maatje]!.maatje).toBe(i));
});
