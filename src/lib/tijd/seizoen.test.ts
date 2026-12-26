import { expect, test } from 'vitest';
import { seizoen } from './seizoen';

test.each([
  ['2026-11-30T22:59:00Z', false, false],
  ['2026-11-30T23:00:00Z', true, true],
  ['2026-12-31T23:30:00Z', true, true],
  ['2027-01-06T22:59:00Z', true, true],
  ['2027-01-06T23:00:00Z', false, true],
  ['2028-02-29T12:00:00Z', false, true],
  ['2027-02-28T23:00:00Z', false, false],
  ['2027-07-01T12:00:00Z', false, false],
])('op %s hoort kerst %s en winter %s', (moment, kerst, winter) => {
  expect(seizoen(new Date(moment))).toEqual({ kerst, winter });
});
