import { expect, test } from 'vitest';
import { staatVoorHetBeeld } from '../voorHetBeeld';

const speler = { x: 0, y: 0, z: 0 };
const oog = { x: 0, y: 2.3, z: 3 };

test.each([
  ['vlak achter je, voor de camera', { x: 0.1, y: 0, z: 1.8 }, true],
  ['schuin achter je', { x: 0.8, y: 0, z: 1.8 }, false],
  ['naast je', { x: 0.3, y: 0, z: 0.5 }, false],
  ['voor je', { x: 0, y: 0, z: -1 }, false],
  ['achter de camera', { x: 0, y: 0, z: 4 }, false],
  ['een verdieping lager', { x: 0, y: -4, z: 1.8 }, false],
])('%s', (_, mens, verwacht) => {
  expect(staatVoorHetBeeld(oog, speler, mens)).toBe(verwacht);
});

test('door je eigen ogen zie je iedereen', () => {
  expect(staatVoorHetBeeld({ x: 0, y: 1.6, z: 0.1 }, speler, { x: 0, y: 0, z: 0.4 })).toBe(false);
});
