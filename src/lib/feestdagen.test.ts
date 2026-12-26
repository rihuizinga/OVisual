import { expect, test } from 'vitest';
import { feestdag, isSirenetest } from './feestdagen';

const op = (tijdstip: string) => Date.parse(tijdstip);

test('de sirenetest is alleen op de eerste maandag van de maand om 12:00, ook in de zomertijd', () => {
  expect(isSirenetest(op('2027-01-04T12:00:30+01:00'))).toBe(true);
  expect(isSirenetest(op('2027-07-05T12:01:00+02:00'))).toBe(true);
  expect(isSirenetest(op('2027-01-04T12:02:00+01:00'))).toBe(false);
  expect(isSirenetest(op('2027-01-11T12:00:00+01:00'))).toBe(false);
  expect(isSirenetest(op('2027-01-05T12:00:00+01:00'))).toBe(false);
});

test('kent kerst en Koningsdag, ook als die een dag eerder valt', () => {
  expect(feestdag(op('2026-12-26T10:00:00+01:00'))).toBe('kerst');
  expect(feestdag(op('2027-04-27T10:00:00+02:00'))).toBe('koningsdag');
  expect(feestdag(op('2031-04-26T10:00:00+02:00'))).toBe('koningsdag');
  expect(feestdag(op('2031-04-27T10:00:00+02:00'))).toBeNull();
  expect(feestdag(op('2026-11-26T10:00:00+01:00'))).toBeNull();
});
