import { expect, test } from 'vitest';
import { STADSBUS } from '../soort/stadsbus';
import { TRAM } from '../tram/soort';
import { isFijn, kiesStoel } from './stoelkeuze';

test.each([['bus', STADSBUS], ['tram', TRAM]])('de %s heeft aan beide kanten stoelen met vrij zicht', (_, soort) => {
  const fijn = soort.stoelen.filter((stoel) => isFijn(stoel, soort));
  expect(new Set(fijn.map(({ x }) => Math.sign(x))).size).toBe(2);
  for (const stoel of fijn) {
    expect(stoel.terug ?? false).toBe(false);
    const ervoor = soort.stoelen.filter(({ x, z, terug }) => !terug && x === stoel.x && z < stoel.z).map(({ z }) => stoel.z - z);
    expect(Math.min(...ervoor)).toBeGreaterThan(1.2);
  }
});

test('je loopt een stukje door voor een fijne stoel, maar niet de hele tram door', () => {
  const stoel = (ver: number, fijn: boolean) => ({ ver, fijn });
  const kies = (...stoelen: ReturnType<typeof stoel>[]) => kiesStoel(stoelen, ({ ver }) => ver);
  expect(kies(stoel(1, false), stoel(5, true))).toEqual(stoel(5, true));
  expect(kies(stoel(1, false), stoel(20, true))).toEqual(stoel(1, false));
  expect(kies()).toBeUndefined();
});
