import { expect, test } from 'vitest';
import { maakGevels } from './gevels';

const NAAR_OOST = { x: 1, y: 0, z: 0 };

test('de camera weet op de centimeter waar een gevel staat, kozijn meegerekend, ook als je er rakelings langs loopt', () => {
  const gevels = maakGevels(9, (_, z) => z < 50);
  gevels.voegToe([[[5.3, -3], [12, -3], [12, 8], [5.3, 8]], [[5.3, 60], [12, 60], [12, 70], [5.3, 70]]]);
  expect(gevels.vrij({ x: 0, y: 1.6, z: 0 }, NAAR_OOST, 9)).toBeCloseTo(5.14);
  expect(gevels.vrij({ x: 0, y: 1.6, z: 0 }, NAAR_OOST, 4)).toBe(4);
  // Er vlak naast, evenwijdig eraan, en erboven.
  expect(gevels.vrij({ x: 5.2, y: 1.6, z: 0 }, { x: 0, y: 0, z: 1 }, 9)).toBe(9);
  expect(gevels.vrij({ x: 0, y: 12, z: 0 }, NAAR_OOST, 9)).toBe(9);
  // Wat het station zelf tekent, telt hier niet.
  expect(gevels.vrij({ x: 0, y: 1.6, z: 65 }, NAAR_OOST, 9)).toBe(9);
});
