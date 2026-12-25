// @vitest-environment node
import { expect, test } from 'vitest';
import type { VoertuigPositie } from '../../src/services/ov/types.ts';
import { bepaalStatus } from './treinstatus.ts';

const nu = Date.parse('2026-12-26T09:00:00Z');
const minuten = (aantal: number) => nu + aantal * 60_000;
const station = { lat: 52.089, lng: 5.11 };
const trein = (lat: number, snelheid: number): VoertuigPositie => ({
  id: 't', soort: 'trein', nummer: '1', vervoerder: null, lat, lng: 5.11, snelheid, koers: 0, bijHalte: null, bijgewerkt: 'toen',
});
const stand = (extra: object) =>
  bepaalStatus({ melding: undefined, station, trein: undefined, vertrek: minuten(10), nu, ...extra }).stand;

test('volgt de melding van NS', () => expect(stand({ melding: 'ON_STATION' })).toBe('op-station'));
test('kent een trein die eraan komt, ook zonder positie', () => expect(stand({ melding: 'INCOMING' })).toBe('dichtbij'));
test('weet niets zonder positie', () => expect(stand({})).toBe('onbekend'));
test('ziet een stilstaande trein bij het station', () => expect(stand({ trein: trein(52.0895, 0) })).toBe('op-station'));
test('een doorrijdende trein staat niet op het station', () => expect(stand({ trein: trein(52.0895, 60) })).toBe('dichtbij'));
test('meldt afstand onderweg', () => {
  expect(bepaalStatus({ melding: undefined, station, trein: trein(52.189, 120), vertrek: minuten(10), nu })).toEqual({
    stand: 'onderweg', afstandKm: 11.1, bijgewerkt: 'toen',
  });
});
test('is vertrokken na de vertrektijd', () => expect(stand({ trein: trein(52.189, 120), vertrek: minuten(-3) })).toBe('vertrokken'));
test('gebruikt geen trein van een andere dag', () => {
  expect(stand({ trein: trein(52.0895, 0), melding: 'ON_STATION', vertrek: minuten(24 * 60) })).toBe('onbekend');
});
