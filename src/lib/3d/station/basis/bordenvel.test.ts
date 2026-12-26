import { expect, test } from 'vitest';
import { voltooi } from '../../navigatie/werk';
import { Bordenvel } from './bordenvel';

test('is een vel vol, dan komt er een tweede in plaats van een station dat niet te bouwen is', () => {
  const vel = new Bordenvel();
  const beelden = Array.from({ length: 40 }, (_, i) => vel.beeld(`bord ${i}`, 1900, 96, () => {}));
  for (const beeld of beelden) {
    expect(beeld.y + beeld.h).toBeLessThanOrEqual(beeld.blad.vel.hoog);
    vel.hang('boven', beeld, [3, 0.4], { x: 0, y: 0, z: 0, graden: 0 });
  }
  expect(vel.beeld('bord 3', 1900, 96, () => {})).toBe(beelden[3]);
  expect(voltooi(vel.bouw(-Infinity))).toHaveLength(2);
});
