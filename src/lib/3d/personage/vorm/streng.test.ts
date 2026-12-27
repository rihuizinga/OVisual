import { expect, test } from 'vitest';
import { Bouwsel } from './bouwsel';
import { streng } from './streng';
import type { V3 } from './veld';

const [DIK, LANG] = [0.01, 0.2];

test.each([
  ['dwars', (t: number): V3 => [LANG * t, 1, 0]],
  ['dwars met een bocht', (t: number): V3 => [LANG * t, 1 + 0.01 * Math.sin(Math.PI * t), 0]],
  ['rechtop', (t: number): V3 => [0, 1 + LANG * t, 0]],
  ['naar voren', (t: number): V3 => [0, 1, -LANG * t]],
] as const)('een streng die %s loopt is overal even dik', (_, lijn) => {
  const bouw = new Bouwsel();
  streng(bouw, lijn, () => DIK, [8, 6]);
  const plek = bouw.maak().getAttribute('position');
  for (let i = 0; i < plek.count; i++) {
    let dichtst = Infinity;
    for (let t = 0; t <= 1.0001; t += 0.01) {
      const [x, y, z] = lijn(t);
      dichtst = Math.min(dichtst, Math.hypot(plek.getX(i) - x, plek.getY(i) - y, plek.getZ(i) - z));
    }
    expect(dichtst).toBeCloseTo(DIK, 3);
  }
});
