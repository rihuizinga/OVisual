import { expect, test, vi } from 'vitest';
import type { Haltevertrek } from '@/services/ov/types';
import { komendeTrams, tekenRegelbord } from './tekenHangbord';

const nu = Date.parse('2027-07-15T11:42:00Z');
const rit = (deel: Partial<Haltevertrek>) => ({
  soort: 'tram', lijn: '1', gepland: '2027-07-15T11:47:00Z', verwacht: '2027-07-15T11:49:00Z', live: true, vervalt: false, ...deel,
}) as Haltevertrek;

test('alleen trams die nog komen, op volgorde; onbekend blijft onbekend', () => {
  const later = rit({ lijn: '19', verwacht: '2027-07-15T11:55:00Z' });
  const weg = rit({ verwacht: '2027-07-15T11:40:00Z' });
  expect(komendeTrams([later, rit({ soort: 'bus' }), weg, rit({})], nu)?.map(({ lijn }) => lijn)).toEqual(['1', '19']);
  expect(komendeTrams(null, nu)).toBeNull();
});

test('een trein die niet rijdt staat er leesbaar op: de bestemming en "rijdt niet", zonder de hele reden', () => {
  const fillText = vi.fn<(tekst: string) => void>();
  const stift = { fillText, fillRect() {} } as unknown as CanvasRenderingContext2D;
  const trein = { spoor: '2', gepland: '2026-12-30T13:28:00Z', verwacht: '2026-12-30T13:28:00Z', via: [], treinsoort: 'Sprinter' };
  tekenRegelbord(stift, [{ ...trein, bestemming: 'Den Haag Centraal', melding: 'Rijdt niet door herstelwerkzaamheden' }]);
  expect(fillText.mock.calls.map(([tekst]) => tekst)).toEqual(['14:28', 'Den Haag Centraal', 'rijdt niet']);
});
