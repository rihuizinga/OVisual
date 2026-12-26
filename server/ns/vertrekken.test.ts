// @vitest-environment node
import { expect, test } from 'vitest';
import { bepaalReden, leesVertrek } from './vertrekken.ts';

const ns = {
  direction: 'Rotterdam Centraal',
  plannedDateTime: '2026-12-26T03:09:00+0100',
  actualDateTime: '2026-12-26T03:13:00+0100',
  plannedTrack: '7',
  actualTrack: '5',
  product: { number: '1413', longCategoryName: 'Intercity', operatorName: 'NS' },
  routeStations: [{ uicCode: '8400058', mediumName: 'Amsterdam C.' }],
  messages: [{ message: 'Later vertrek door een seinstoring' }],
  departureStatus: 'ON_STATION',
};

test('leest spoorwijziging, vertraging, richting en reden', () => {
  expect(leesVertrek(ns, () => ({ lat: 52, lng: 4 }))).toMatchObject({
    rit: '1413', spoor: '5', spoorGewijzigd: true, opStation: true, reden: 'storing', richting: { lat: 52, lng: 4 },
    gepland: '2026-12-26T02:09:00.000Z', verwacht: '2026-12-26T02:13:00.000Z',
  });
});

test('beeldt alleen werk en storingen uit, en verzint geen reden', () => {
  expect(bepaalReden(['Door werkzaamheden rijdt deze trein niet'])).toBe('werk');
  expect(bepaalReden(['Rijdt niet door een aanrijding'])).toBeNull();
  expect(bepaalReden([])).toBeNull();
});

test('laat tips over andere treinen weg', () => {
  const messages = [{ message: "08:24 IC31 Venlo spoor 18 eerder in 's-Hertogenbosch" }, { message: 'Stopt niet in Zaandam' }];
  expect(leesVertrek({ ...ns, messages }, () => null).meldingen).toEqual(['Stopt niet in Zaandam']);
});
