import { expect, test } from 'vitest';
import { ligtIn, maakProjectie } from './wereld';

test('rekent om naar meters, met het zuiden als positieve z', () => {
  const naar = maakProjectie({ lat: 52, lng: 5 });
  expect(naar([52.001, 5])[1]).toBeCloseTo(-111.32);
  expect(naar([52, 5.001])[0]).toBeCloseTo(68.54, 1);
});

test('herkent een punt binnen een perron', () => {
  const perron = [[0, 0], [10, 0], [10, 4], [0, 4]] as const;
  expect(ligtIn([5, 2], perron)).toBe(true);
  expect(ligtIn([5, 5], perron)).toBe(false);
});
