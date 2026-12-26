import { expect, test } from 'vitest';
import { dagEnTijd, dagnaam, dagVan, nederlandseTijd } from './nederlandseTijd';

test('rekent om naar wintertijd, ook over middernacht', () => {
  expect(nederlandseTijd(new Date('2026-12-31T23:05:00Z'))).toEqual({ datum: '2027-01-01', tijd: '00:05' });
});

test('rekent om naar zomertijd', () => {
  expect(nederlandseTijd(new Date('2026-07-01T10:00:00Z'))).toEqual({ datum: '2026-07-01', tijd: '12:00' });
});

test('noemt de dag alleen als het niet vandaag is', () => {
  const nu = Date.parse('2026-12-26T22:50:00Z');
  expect(['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'].map((datum) => dagnaam(datum, nu)))
    .toEqual(['gisteren', '', 'morgen', 'ma 28 dec']);
  expect(dagVan('2026-12-26T23:10:00Z', nu)).toBe('morgen');
  expect(dagEnTijd(Date.parse('2026-12-26T10:52:00Z'), nu)).toBe('11:52');
  expect(dagEnTijd(Date.parse('2026-12-25T10:52:00Z'), nu)).toBe('gisteren 11:52');
});
