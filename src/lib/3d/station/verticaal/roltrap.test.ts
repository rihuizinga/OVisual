import { expect, test } from 'vitest';
import { INGANG_GROEN, lichtkleur, UITGANG_ROOD } from './roltrap';

test('het licht is groen waar je opstapt en rood waar je eraf komt', () => {
  expect(lichtkleur('omhoog', 'onder')).toBe(INGANG_GROEN);
  expect(lichtkleur('omhoog', 'boven')).toBe(UITGANG_ROOD);
  expect(lichtkleur('omlaag', 'boven')).toBe(INGANG_GROEN);
  expect(lichtkleur('omlaag', 'onder')).toBe(UITGANG_ROOD);
});
