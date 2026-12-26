import { expect, test } from 'vitest';
import type { Vertrek } from '@/services/ov/types';
import { kiesTreinen } from './kiesTreinen';

const NU = Date.parse('2026-12-26T12:00:00Z');
const NOORD = { lat: 52.07, lng: 4.32 };
const trein = (rit: string, straks: number, extra: Partial<Vertrek> = {}) => ({
  rit, spoor: '1', richting: NOORD, vervalt: false, verwacht: new Date(NU + straks * 1000).toISOString(), ...extra,
}) as Vertrek;
const ritten = (alle: Vertrek[], bezet: string[] = []) =>
  kiesTreinen(alle, NU, (spoor) => bezet.includes(spoor)).map(({ vertrek }) => vertrek.rit);

test('kiest per spoor de eerste trein die er bijna is', () => {
  const alle = [trein('later', 140), trein('eerst', 90), trein('ander', 100, { spoor: '2' }), trein('ver', 900, { spoor: '3' })];
  expect(ritten(alle)).toEqual(['eerst', 'ander']);
  expect(ritten(alle, ['1'])).toEqual(['ander']);
});

test('een trein die niet rijdt, al weg is of geen spoor heeft, komt niet', () => {
  expect(ritten([trein('a', 60, { vervalt: true }), trein('b', -60), trein('c', 60, { spoor: null })])).toEqual([]);
});

test('zonder eigen richting telt die van een andere trein op hetzelfde spoor, en anders komt hij niet', () => {
  const zonder = trein('zonder', 60, { richting: null });
  expect(ritten([zonder, trein('ander', 900)])).toEqual(['zonder']);
  expect(ritten([zonder, trein('ander', 900, { spoor: '2' })])).toEqual([]);
});
