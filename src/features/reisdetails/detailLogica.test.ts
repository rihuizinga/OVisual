import { expect, test } from 'vitest';
import { maakEtappe, maakReis, maakStop } from '@/lib/testdata';
import { isLive, overstapinfo, statusTekst, vatReisSamen } from './detailLogica';

const rit = (vertrek: string, aankomst: string) => maakEtappe(maakStop('A', vertrek), maakStop('B', aankomst));

test.each([
  ['10:20', 20, 'ruim'],
  ['10:03', 3, 'krap'],
  ['09:58', -2, 'gemist'],
])('beoordeelt een overstap op %s', (vertrek, minuten, oordeel) => {
  expect(overstapinfo(rit('09:00', '10:00'), rit(vertrek, '11:00'))).toEqual({ minuten, oordeel });
});

test('volgt alleen rond het vertrek', () => {
  const nu = Date.parse('2026-12-26T10:00:00Z');
  expect(isLive('2026-12-26T11:59:00Z', nu)).toBe(true);
  expect(isLive('2026-12-26T12:01:00Z', nu)).toBe(false);
  expect(isLive('2026-12-26T09:20:00Z', nu)).toBe(false);
});

test('schrijft afstand met een komma', () => {
  expect(statusTekst({ stand: 'dichtbij', afstandKm: 2.1, bijgewerkt: '' })).toBe('Bijna op het station, nog ongeveer 2,1 km');
});

test('noemt de dag van de reis, behalve als die vandaag is', () => {
  const reis = maakReis([rit('09:00', '10:00')]);
  const op = (dag: string) => vatReisSamen(reis, Date.parse(`${dag}T08:00:00Z`));
  expect(op('2026-12-26')).toBe('10:00 – 11:00, 1 u');
  expect(op('2026-12-25')).toBe('Morgen, 10:00 – 11:00, 1 u');
  expect(op('2026-12-22')).toBe('Za 26 dec, 10:00 – 11:00, 1 u');
});
