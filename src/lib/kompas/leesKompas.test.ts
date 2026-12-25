import { expect, test } from 'vitest';
import { leesKompas } from './leesKompas';

test('gebruikt de kompaskoers van een iPhone', () => {
  expect(leesKompas({ alpha: 10, webkitCompassHeading: 90, webkitCompassAccuracy: 15 }, 0)).toEqual({ koers: 90, onzekerheid: 15 });
});
test('negeert een iPhone zonder gekalibreerd kompas', () => {
  expect(leesKompas({ alpha: 10, webkitCompassHeading: 90, webkitCompassAccuracy: -1 }, 0)).toBeNull();
});
test('rekent Android om en telt een gedraaid scherm mee', () => {
  expect(leesKompas({ alpha: 90, absolute: true }, 0)?.koers).toBe(270);
  expect(leesKompas({ alpha: 90, absolute: true }, 90)?.koers).toBe(0);
});
test('negeert een richting zonder vast noorden', () => {
  expect(leesKompas({ alpha: 90, absolute: false }, 0)).toBeNull();
});
