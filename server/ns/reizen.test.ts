// @vitest-environment node
import { expect, test } from 'vitest';
import { metStationscodes, vertaalTrip, type NsTrip } from './reizen.ts';

const trip: NsTrip = {
  uid: 'x', status: 'NORMAL', transfers: 0, plannedDurationInMinutes: 37, crowdForecast: 'LOW',
  legs: [{
    travelType: 'PUBLIC_TRANSIT', direction: 'Rotterdam Centraal', cancelled: false,
    product: { number: '2524', type: 'TRAIN', longCategoryName: 'Intercity', operatorName: 'NS' },
    origin: {
      name: 'Utrecht Centraal', stationCode: 'UT',
      plannedDateTime: '2026-12-26T09:03:00+0100',
      actualDateTime: '2026-12-26T09:05:00+0100', plannedTrack: '12', actualTrack: '11',
    },
    destination: {
      name: 'Rotterdam Centraal', stationCode: 'RTD',
      plannedDateTime: '2026-12-26T09:40:00+0100',
      plannedTrack: '14', exitSide: 'RIGHT',
    },
    stops: [
      { name: 'Utrecht Centraal' },
      { name: 'Woerden', passing: true },
      { name: 'Gouda', plannedArrivalDateTime: '2026-12-26T09:21:00+0100' },
      { name: 'Rotterdam Centraal' },
    ],
  }],
};

test('vertaalt tijden, spoorwijziging, drukte en uitstapzijde', () => {
  const reis = vertaalTrip(trip);
  const etappe = reis.etappes[0]!;
  expect(reis).toMatchObject({ haalbaar: true, melding: null, drukte: 'rustig', duurMinuten: 37 });
  expect(etappe).toMatchObject({ soort: 'trein', ritnummer: '2524', uitstapzijde: 'rechts', drukte: 'onbekend' });
  expect(etappe.vertrek).toMatchObject({
    gepland: '2026-12-26T08:03:00.000Z', verwacht: '2026-12-26T08:05:00.000Z',
    spoor: '11', spoorGewijzigd: true,
  });
  expect(etappe.aankomst).toMatchObject({ verwacht: '2026-12-26T08:40:00.000Z', spoorGewijzigd: false });
  expect(etappe.tussenstops.map((stop) => stop.halte)).toEqual(['Gouda']);
});

test('markeert een vervallen reis als niet haalbaar', () => {
  const oorzaak = 'Door een stroomstoring: tussen Utrecht Centraal en Den Haag Centraal rijden er geen Intercity\'s.';
  const primaryMessage = { title: 'Dit reisadvies vervalt', message: { head: oorzaak } };
  expect(vertaalTrip({ ...trip, status: 'CANCELLED', primaryMessage })).toMatchObject({
    haalbaar: false, melding: 'Deze reis vervalt', oorzaak,
  });
});

test('geeft tussenstops dezelfde stationscode als de rest van de app', () => {
  const reis = vertaalTrip(trip);
  const nummers = reis.etappes.flatMap(({ tussenstops }) => tussenstops.map(({ halteId }) => halteId));
  expect(nummers.length).toBeGreaterThan(0);
  const uit = metStationscodes(reis, new Map([[nummers[0]!, 'ASD']]));
  expect(uit.etappes.flatMap(({ tussenstops }) => tussenstops)[0]!.halteId).toBe('ASD');
});
