// @vitest-environment node
import { expect, test } from 'vitest';
import { maakDagbudget } from './dagbudget.ts';

test('stopt bij het maximum en begint de volgende dag opnieuw', () => {
  const magNog = maakDagbudget(2);
  const vandaag = new Date('2026-12-26T10:00:00Z');
  expect([magNog(vandaag), magNog(vandaag), magNog(vandaag)]).toEqual([true, true, false]);
  expect(magNog(new Date('2026-12-27T00:01:00Z'))).toBe(true);
});
