import { expect, test } from 'vitest';
import { maakBouwsel } from '../../../fiets/vorm/bouwsel';
import { ligtIn } from '../../../spoor/wereld';
import { bouwKantoor } from './kantoor';
import { DEUR_X, HAL, KANTOOR } from './plan';

test('het huisje van de beheerder staat bij de ingang, en je loopt er niet doorheen', () => {
  const muren = bouwKantoor(maakBouwsel());
  expect(muren).toHaveLength(4);
  const midden = KANTOOR.reduce(([x, z], punt) => [x + punt[0] / 4, z + punt[1] / 4] as const, [0, 0] as const);
  expect(ligtIn([midden[0], midden[1]], HAL)).toBe(true);
  // Je kijkt er vanaf het fietspad recht tegenaan.
  expect(midden[0]).toBeLessThan(DEUR_X[0]);
  expect(midden[0]).toBeGreaterThan(DEUR_X[1]);
  expect(midden[1]).toBeGreaterThan(-10);
  // Midden op elke glaswand staat een muur.
  for (const i of [0, 1, 2, 3]) {
    const [a, c] = [KANTOOR[i]!, KANTOOR[(i + 1) % 4]!];
    expect(muren.some(({ vlak }) => ligtIn([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], vlak))).toBe(true);
  }
});
