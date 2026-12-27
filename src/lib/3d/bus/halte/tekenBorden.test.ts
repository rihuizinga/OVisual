import { expect, test } from 'vitest';
import type { Haltevertrek } from '@/services/ov/types';
import { bijPerron, kanttekening, leegScherm, wachttijd } from './tekenBorden';

const NU = Date.parse('2026-12-28T10:00:00+01:00');
const over = (min: number) => new Date(NU + min * 60_000).toISOString();
const rit = (min: number, anders: Partial<Haltevertrek> = {}): Haltevertrek => ({
  rit: `r${min}`, lijn: '64', kleur: null, bestemming: 'Tanthof', vervoerder: 'EBS', perron: 'H', soort: 'bus',
  gepland: over(min), verwacht: over(min), live: true, vervalt: false, plek: null, ...anders,
});

test('minuten alleen als de vervoerder de bus echt volgt, anders de tijd uit de dienstregeling', () => {
  expect(wachttijd(rit(4), NU)).toBe('4 min');
  expect(wachttijd(rit(0), NU)).toBe('nu');
  expect(wachttijd(rit(4, { live: false }), NU)).toBe('10:04');
  expect(wachttijd(rit(4, { vervalt: true }), NU)).toBe('rijdt niet');
});

test('zonder gegevens zegt het scherm iets anders dan zonder bussen', () => {
  expect(leegScherm(null)).toBe('Tijden nu niet bekend');
  expect(leegScherm([])).toBe('Geen vertrek binnenkort');
});

test('elk perron toont de drie eerstvolgende bussen van dat perron, en geen die weg is', () => {
  const alle = [rit(-2), rit(1), rit(3, { perron: 'I' }), rit(8), rit(12), rit(20)];
  expect(bijPerron(alle, 'H', NU, () => false).map((een) => een.rit)).toEqual(['r1', 'r8', 'r12']);
  expect(bijPerron(null, 'H', NU, () => false)).toEqual([]);
});

test('een bus die er nog staat of nog komt, blijft op het bord, ook na zijn tijd', () => {
  const alle = [rit(-2), rit(-1), rit(1)];
  expect(bijPerron(alle, 'H', NU, (naam) => naam === 'r-1').map((een) => een.rit)).toEqual(['r-1', 'r1']);
});

test('kunnen we een rit hier niet laten zien, dan zegt het bord dat', () => {
  expect(kanttekening(rit(4))).toBeNull();
  expect(kanttekening(rit(4, { lijn: '40', vervoerder: 'RET' }))).toBe('hier nog niet te zien');
  expect(kanttekening(rit(4, { lijn: '1', soort: 'tram', vervoerder: 'HTM', perron: 'A' }))).toBe('hier nog niet te zien');
});
