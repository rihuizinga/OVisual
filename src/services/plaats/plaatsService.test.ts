import { expect, test } from 'vitest';
import { leesPunt } from './plaatsService';

test('leest een punt van het Kadaster, met de lengtegraad voorop', () => {
  expect(leesPunt('POINT(4.64178031 51.88363875)')).toEqual({ lng: 4.64178031, lat: 51.88363875 });
  expect(leesPunt(undefined)).toBeNull();
  expect(leesPunt('POINT(x y)')).toBeNull();
});
