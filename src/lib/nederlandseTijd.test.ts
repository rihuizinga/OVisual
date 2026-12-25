import { expect, test } from 'vitest';
import { nederlandseTijd } from './nederlandseTijd';

test('rekent om naar wintertijd, ook over middernacht', () => {
  expect(nederlandseTijd(new Date('2026-12-31T23:05:00Z'))).toEqual({ datum: '2027-01-01', tijd: '00:05' });
});

test('rekent om naar zomertijd', () => {
  expect(nederlandseTijd(new Date('2026-07-01T10:00:00Z'))).toEqual({ datum: '2026-07-01', tijd: '12:00' });
});
