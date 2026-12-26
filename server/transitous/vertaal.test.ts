// @vitest-environment node
import { expect, test } from 'vitest';
import { leesPolylijn } from './pad.ts';
import { haltenaam, vertaalReis, type TransitousLeg } from './vertaal.ts';

const plek = (name: string, lat = 52.1, lon = 5.1, track?: string) => ({ name, lat, lon, track });
const leg = (mode: string, van: string, naar: string, minuten: [number, number], extra: Partial<TransitousLeg> = {}): TransitousLeg => {
  const [begin, eind] = minuten.map((minuut) => `2026-12-26T10:${String(minuut).padStart(2, '0')}:00Z`) as [string, string];
  return {
    mode, from: plek(van), to: plek(naar), startTime: begin, endTime: eind, scheduledStartTime: begin, scheduledEndTime: eind,
    legGeometry: { points: '' }, ...extra,
  };
};
const [van, naar] = [{ id: 'halte_52.0935_5.1180', naam: 'Utrecht, Neude' }, { id: 'RTD', naam: 'Rotterdam Centraal' }];
const bus = leg('BUS', 'Utrecht, Neude', 'Utrecht, CS', [5, 11], {
  routeShortName: '28', routeColor: '4cac48', from: plek('Utrecht, Neude', 52.1, 5.1, 'A'),
});
const trein = leg('REGIONAL_RAIL', 'Utrecht Centraal', 'Rotterdam Centraal', [18, 55], { routeShortName: 'IC25', tripShortName: '2530' });
const lopen = (begin: number, eind: number, distance: number) => leg('WALK', 'START', 'END', [begin, eind], { distance });

test('vertaalt bus en trein, en geeft treinen de stationscode', () => {
  const legs = [lopen(4, 5, 40), bus, lopen(11, 17, 300), trein, lopen(55, 59, 260)];
  const reis = vertaalReis({ duration: 0, legs }, van, naar, () => 'UT')!;
  expect(reis.etappes.map(({ soort }) => soort)).toEqual(['bus', 'lopen', 'trein', 'lopen']);
  expect(reis.etappes[0]).toMatchObject({
    naam: 'Bus', lijn: { nummer: '28', kleur: '#4cac48' }, ritnummer: null, vertrek: { spoor: 'A' },
  });
  expect(reis.etappes[2]).toMatchObject({ naam: 'Intercity', ritnummer: '2530', lijn: null, vertrek: { halteId: 'UT' } });
  expect(reis.etappes[3]!.aankomst.halte).toBe('Rotterdam Centraal');
  expect(reis).toMatchObject({ overstappen: 1, duurMinuten: 54, haalbaar: true });
});

test('markeert een vervallen rit en laat alleen lopen weg', () => {
  expect(vertaalReis({ duration: 0, legs: [{ ...bus, cancelled: true }] }, van, naar, () => null)).toMatchObject({ haalbaar: false });
  expect(vertaalReis({ duration: 0, legs: [lopen(0, 9, 600)] }, van, naar, () => null)).toBeNull();
});

test('leest een compacte lijn', () => {
  expect(leesPolylijn('_p~iF~ps|U_ulLnnqC', 5)).toEqual([{ lat: 38.5, lng: -120.2 }, { lat: 40.7, lng: -120.95 }]);
});

test('noemt de plaats niet dubbel', () => {
  expect(haltenaam('Rotterdam, Rotterdam Centraal')).toBe('Rotterdam Centraal');
  expect(haltenaam('Amsterdam, Dam')).toBe('Amsterdam, Dam');
});
