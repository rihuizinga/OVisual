// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { bepaalReden, leesVertrek, maakPlekzoeker, type NsVertrek } from './vertrekken.ts';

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

describe('de richting', () => {
  const station = (code: string, UICCode: string, lang: string, lat: number) =>
    ({ code, UICCode, lat, lng: 4, namen: { lang, middel: lang, kort: lang } });
  const plekVan = maakPlekzoeker([
    station('DT', '1', 'Delft', 52), station('RTD', '2', 'Rotterdam Centraal', 51), station('ASD', '8400058', 'Amsterdam Centraal', 53),
  ], 'DT');
  const richting = (anders: Partial<NsVertrek>) => leesVertrek({ ...ns, ...anders }, plekVan).richting;

  test('komt van de eerste halte, en alleen zonder haltes onderweg van de eindbestemming', () => {
    expect(richting({})).toEqual({ lat: 53, lng: 4 });
    expect(richting({ routeStations: [] })).toEqual({ lat: 51, lng: 4 });
    expect(richting({ routeStations: undefined })).toEqual({ lat: 51, lng: 4 });
  });

  test('blijft onbekend als niets hem aanwijst', () => {
    expect(richting({ routeStations: [], direction: undefined })).toBeNull();
    expect(richting({ routeStations: [], direction: 'Nergenshuizen' })).toBeNull();
    // Een onbekende tussenhalte: dan raden we niet met de eindbestemming.
    expect(richting({ routeStations: [{ uicCode: '9', mediumName: 'Nergens' }] })).toBeNull();
    // Deze trein eindigt hier.
    expect(richting({ routeStations: [], direction: 'Delft' })).toBeNull();
  });

  test('een trein die niet rijdt blijft vervallen', () => {
    expect(leesVertrek({ ...ns, routeStations: [], cancelled: true }, plekVan)).toMatchObject({ vervalt: true, richting: { lat: 51 } });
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
