import { expect, test } from 'vitest';
import type { Haltevertrek } from '@/services/ov/types';
import { kiesBus, MEESTE_BUSSEN, type Bezig } from './planning';

const NU = Date.parse('2026-12-28T10:00:00Z');
const over = (sec: number) => new Date(NU + sec * 1000).toISOString();
const rit = (naam: string, sec: number, meer: Partial<Haltevertrek> = {}): Haltevertrek => ({
  rit: naam, lijn: '61', soort: 'bus', bestemming: 'Rijswijk', vervoerder: 'EBS', kleur: null, perron: 'H',
  gepland: over(sec), verwacht: over(sec),
  live: false, vervalt: false, plek: null, ...meer,
});
const kies = (ritten: Haltevertrek[] | null, bezig: Bezig[] = [], geweest: string[] = []) =>
  kiesBus(ritten, bezig, new Set(geweest), NU, () => 40)?.rit ?? null;

test('zonder vertrektijden komt er geen bus', () => {
  expect(kies(null)).toBeNull();
  expect(kies([])).toBeNull();
});

test('de eerste bus die nu onderweg moet zijn, komt', () => {
  expect(kies([rit('laat', 80), rit('vroeg', 60, { perron: 'F' })])).toBe('vroeg');
  expect(kies([rit('nog niet', 200)])).toBeNull();
  expect(kies([rit('al weg', -20)])).toBeNull();
});

test('geen bus die vervalt, al geweest is, van een ander is of waarvan het perron bezet is', () => {
  expect(kies([rit('a', 60, { vervalt: true }), rit('b', 60, { vervoerder: 'RET' }), rit('c', 60, { soort: 'tram' })])).toBeNull();
  expect(kies([rit('a', 60)], [], ['a'])).toBeNull();
  expect(kies([rit('a', 60)], [{ rit: 'z', perron: 'H', weg: false }])).toBeNull();
  expect(kies([rit('a', 60)], [{ rit: 'z', perron: 'H', weg: true }])).toBe('a');
});

test('nooit meer bussen dan de telefoon aankan', () => {
  const vol = Array.from({ length: MEESTE_BUSSEN }, (_, i) => ({ rit: `${i}`, perron: 'A', weg: true }));
  expect(kies([rit('a', 60)], vol)).toBeNull();
});

test('is het druk, dan komt wat bij jouw perron stopt toch', () => {
  const vol = (aantal: number) => Array.from({ length: aantal }, (_, i) => ({ rit: `${i}`, perron: 'A', weg: true }));
  const bijC = (bezig: Bezig[]) =>
    kiesBus([rit('ander', 50), rit('jouw tram', 60, { perron: 'C' })], bezig, new Set(), NU, () => 40, ({ perron }) => perron === 'C')?.rit;
  expect(bijC([])).toBe('jouw tram');
  expect(bijC(vol(MEESTE_BUSSEN))).toBe('jouw tram');
  expect(bijC(vol(MEESTE_BUSSEN + 1))).toBeUndefined();
});
