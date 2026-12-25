import { expect, test } from 'vitest';
import { zelfdeSpoor } from './spoor';

test.each([['5', '5', true], ['5', '5a', true], ['5b', '5', true], ['5a', '5b', false], ['1', '11', false], ['B1', 'B2', false]])(
  'vergelijkt spoor %s met %s', (a, b, uitkomst) => expect(zelfdeSpoor(a, b)).toBe(uitkomst),
);
