import { expect, test } from 'vitest';
import { leesMeters } from './meters';

test('afstanden staan er rond en met een komma', () => {
  expect([3, 42, 94, 120, 960, 990, 1240].map(leesMeters)).toEqual(['10 m', '40 m', '90 m', '100 m', '950 m', '1,0 km', '1,2 km']);
});
