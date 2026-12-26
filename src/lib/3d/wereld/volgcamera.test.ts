import { expect, test } from 'vitest';
import { vrijeAfstand, zoekUitwijk } from './volgcamera';

const open = { dicht: [], hoogtes: (): [number, number] => [-100, 100] };
const hoofd = { x: 0, y: 1.6, z: 0 };
const naarZuid = { x: 0, y: 0, z: 1 };

test('zonder obstakels staat de camera waar je hem wilt', () => {
  expect(vrijeAfstand(hoofd, naarZuid, 5, open)).toBe(5);
});

test('met een lage muur vlak achter je kijkt de camera eroverheen', () => {
  const muur = { vlak: [[-5, 1], [5, 1], [5, 9], [-5, 9]] as const, van: 0, tot: 2 };
  const extra = zoekUitwijk(hoofd, { hoek: 0, helling: 0 }, 0, 4.6, { ...open, dicht: [muur] });
  expect(extra).toBeGreaterThan(0.2);
  expect(zoekUitwijk(hoofd, { hoek: 0, helling: 0 }, 0, 4.6, open)).toBe(0);
});

test('een trein achter je houdt de camera tegen', () => {
  const trein = { vlak: [[-20, 2], [20, 2], [20, 5], [-20, 5]] as const, van: 0, tot: 4 };
  const ver = vrijeAfstand(hoofd, naarZuid, 5, { ...open, dicht: [trein] });
  expect(ver).toBeGreaterThan(1);
  expect(ver).toBeLessThan(2);
});

test('de camera gaat niet door het plafond of de vloer', () => {
  const laag = { dicht: [], hoogtes: (): [number, number] => [0, 2.5] };
  expect(vrijeAfstand(hoofd, { x: 0, y: 1, z: 0 }, 5, laag)).toBeLessThan(0.7);
  expect(vrijeAfstand(hoofd, { x: 0, y: -1, z: 0 }, 5, laag)).toBeLessThan(1.3);
});
