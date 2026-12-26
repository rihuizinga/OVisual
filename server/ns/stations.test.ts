// @vitest-environment node
import { expect, test } from 'vitest';
import { zoekStations, type NsStation } from './stations.ts';

const station = (code: string, lang: string, stationType = 'STOPTREIN_STATION', land = 'NL', synoniemen: string[] = []): NsStation => ({
  UICCode: '', code, land, lat: 52, lng: 5, namen: { lang, middel: lang, kort: lang }, synoniemen, stationType,
});
const stations = [
  station('UTO', 'Utrecht Overvecht'),
  station('UT', 'Utrecht Centraal', 'MEGA_STATION'),
  station('HT', "'s-Hertogenbosch", 'KNOOPPUNT_INTERCITY_STATION', 'NL', ['Den Bosch']),
  station('KKO', 'Köln Hbf', 'MEGA_STATION', 'D'),
];
const codes = (tekst: string) => zoekStations(stations, tekst).map((halte) => halte.id);

test('zoekt op het begin van elk woord en zet grote stations eerst', () => {
  expect(codes('utr')).toEqual(['UT', 'UTO']);
  expect(codes('utr ov')).toEqual(['UTO']);
});

test('negeert accenten en hoofdletters en kent synoniemen', () => {
  expect(codes('KOLN')).toEqual(['KKO']);
  expect(codes('den bosch')).toEqual(['HT']);
});

test('begrijpt Engelse namen en het woord station', () => {
  expect(codes('Utrecht Central Station')).toEqual(['UT']);
  expect(codes('cologne')).toEqual(['KKO']);
});

test('geeft niets terug zonder zoektekst', () => expect(codes(' ')).toEqual([]));

test('noemt het land bij buitenlandse stations', () => {
  expect(zoekStations(stations, 'köln')[0]?.toelichting).toBe('Duitsland');
});
