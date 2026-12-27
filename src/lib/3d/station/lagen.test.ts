import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { isOndergronds, onderlaag, stoptInTunnel, straatlaag } from './lagen';

const plek = { lat: 52, lng: 4 };
const delft: Plattegrond = {
  station: plek,
  sporen: [{ soort: 'trein', hoogte: -3, lijn: [] }, { soort: 'tram', hoogte: 0, lijn: [] }],
  perrons: [{ soort: 'trein', hoogte: -2, vlak: [] }],
  trappen: [{ hoogte: -2, vlak: [] }, { hoogte: 0, vlak: [] }],
  opgangen: [],
  kappen: [],
  nummers: [{ soort: 'trein', nummer: '1', plek }, { soort: 'tram', nummer: 'A', plek }],
};

test('splitst een ondergronds station in straat en perronlaag', () => {
  expect(isOndergronds(delft)).toBe(true);
  expect(straatlaag(delft).sporen.map(({ soort }) => soort)).toEqual(['tram']);
  expect(straatlaag(delft).nummers.map(({ nummer }) => nummer)).toEqual(['A']);
  expect(onderlaag(delft).perrons).toEqual([{ soort: 'trein', hoogte: 0, vlak: [] }]);
  expect(onderlaag(delft).trappen).toHaveLength(1);
});

test('stoppen de treinen in een tunnel, dan houdt een los stukje perron op straat de sporen niet weg, zoals in Rijswijk', () => {
  const lijn: [number, number][] = [[51.999, 4], [52.001, 4]];
  const rijswijk: Plattegrond = {
    ...delft,
    sporen: [{ soort: 'trein', hoogte: -2, lijn }, { soort: 'trein', hoogte: 0, lijn: lijn.map(([lat]) => [lat, 4.0005]) }],
    perrons: [{ soort: 'trein', hoogte: -2, vlak: [] }, { soort: 'trein', hoogte: 0, vlak: [] }],
  };
  expect(isOndergronds(rijswijk)).toBe(false);
  expect(stoptInTunnel(rijswijk)).toBe(true);
  expect(straatlaag(rijswijk).sporen.map(({ hoogte }) => hoogte)).toEqual([0, 0]);
  expect(straatlaag(rijswijk).perrons.map(({ hoogte }) => hoogte)).toEqual([0, 0]);
  expect(straatlaag(rijswijk).nummers).toHaveLength(2);
  // Stopt de trein op het andere spoor, dan is het een gewoon station met een tunnel ernaast.
  const gewoon = { ...rijswijk, nummers: [{ soort: 'trein' as const, nummer: '1', plek: { lat: 52, lng: 4.0005 } }] };
  expect(stoptInTunnel(gewoon)).toBe(false);
  expect(straatlaag(gewoon)).toBe(gewoon);
});
