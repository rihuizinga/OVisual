import { expect, test } from 'vitest';
import { zoekVoorbeeldhaltes } from './zoekVoorbeeldhaltes';

const namen = (tekst: string) => zoekVoorbeeldhaltes(tekst).map((halte) => halte.naam);

test('zoekt op het begin van elk woord', () => {
  expect(namen('utr ce')).toEqual(['Utrecht Centraal']);
});

test('negeert hoofdletters en leestekens', () => {
  expect(namen('HERTOGEN')).toEqual(["'s-Hertogenbosch"]);
});

test('vindt haltes op plaatsnaam', () => {
  expect(namen('rotterdam')).toContain('Beurs');
});

test('geeft niets terug zonder zoektekst', () => {
  expect(namen('  ')).toEqual([]);
});
