import { expect, test } from 'vitest';
import { slaatNu, torenslagen } from './bron/toren';
import { CATALOGUS } from './catalogus';
import { KLANKNAMEN } from './klank/voorraad';

test('elke klank staat in de catalogus, en alles in de catalogus klinkt', () => {
  const beschreven = new Set(Object.values(CATALOGUS).flatMap(({ klanken }) => klanken));
  expect(KLANKNAMEN.filter((naam) => !beschreven.has(naam))).toEqual([]);
  expect([...beschreven].filter((naam) => !KLANKNAMEN.includes(naam))).toEqual([]);
  for (const [naam, { klanken, uitleg, bij, bereik }] of Object.entries(CATALOGUS)) {
    expect(klanken.length, naam).toBeGreaterThan(0);
    expect(uitleg.length * bij.length, naam).toBeGreaterThan(0);
    if (bereik) expect(bereik.ver, naam).toBeGreaterThan(bereik.dichtbij);
  }
});

const tel = (tijd: string, klank: string) => torenslagen(tijd).filter((slag) => slag.klank === klank).length;

test('de toren slaat de echte uren, en het halve uur telt het volgende uur', () => {
  expect([
    tel('15:00', 'bronsklok'), tel('14:30', 'bronsklok'), tel('00:00', 'bronsklok'), tel('12:30', 'bronsklok')]).toEqual([3, 3, 12, 1]);
  expect(tel('14:15', 'bronsklok')).toBe(0);
  expect(tel('14:15', 'carillonklok')).toBeGreaterThan(3);
  expect(tel('03:00', 'carillonklok')).toBe(0);
  expect(torenslagen('14:07')).toEqual([]);
});

test('buiten het slaan zwijgt de toren', () => {
  expect(slaatNu(Date.parse('2026-12-26T14:00:05Z'))).toBe(true);
  expect(slaatNu(Date.parse('2026-12-26T14:07:00Z'))).toBe(false);
  // Midden in de nacht is er op het kwartier niets.
  expect(slaatNu(Date.parse('2026-12-26T02:15:01Z'))).toBe(false);
});
