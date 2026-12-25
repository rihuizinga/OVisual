import { expect, test } from 'vitest';
import type { VoertuigPositie } from '@/services/ov/types';
import { voertuigTekst } from './voertuigTekst';

const basis: VoertuigPositie = {
  id: '1', soort: 'trein', nummer: '2524', vervoerder: null, lat: 52, lng: 5, snelheid: 119.6, koers: 90,
  bijHalte: null, bijgewerkt: '2026-12-26T09:00:00Z',
};

test('beschrijft een trein met snelheid', () => {
  expect(voertuigTekst(basis)).toBe('Trein 2524, 120 km/u, positie van 10:00');
});
test('beschrijft een voertuig bij een halte', () => {
  expect(voertuigTekst({ ...basis, soort: 'bus of tram', nummer: '17', vervoerder: 'GVB', snelheid: null, bijHalte: true })).toBe(
    'Bus of tram, lijn 17 (GVB), staat bij een halte, positie van 10:00',
  );
});
