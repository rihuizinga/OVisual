import { expect, test } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import { maakProjectie } from '../../../spoor/wereld';
import { marktHindernissen } from './hindernissen';
import { PLEK as STADHUIS } from './stadhuis/maten';

const STATION = { lat: 52.0066, lng: 4.3566 };
const ZOMER = Date.parse('2026-07-01');

function ligtIn(vlak: readonly Punt[], [x, z]: Punt): boolean {
  const kant = vlak.map(([ax, az], i) => {
    const [bx, bz] = vlak[(i + 1) % vlak.length]!;
    return Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax));
  });
  return kant.every((k) => k === kant[0]);
}

test('je loopt om de trap van het stadhuis heen, maar er recht voor is het vrij', () => {
  const vakken = marktHindernissen(STATION, ZOMER);
  const [x, z] = maakProjectie(STATION)([STADHUIS.lat, STADHUIS.lng]);
  // De voorgevel kijkt naar het noordoosten: naar rechts en van je af.
  const voor = (meter: number): Punt => [x + Math.sin(1.04) * meter, z - Math.cos(1.04) * meter];
  const bezet = (punt: Punt) => vakken.some(({ vlak }) => ligtIn(vlak, punt));
  expect(bezet(voor(1.5))).toBe(true);
  expect(bezet(voor(6))).toBe(false);
});

test('alleen in december staan er twee kerstbomen in de weg', () => {
  const kerst = marktHindernissen(STATION, Date.parse('2026-12-26'));
  expect(kerst.length).toBe(marktHindernissen(STATION, ZOMER).length + 2);
});

test('bij een ander station is er niets van de Markt', () => {
  expect(marktHindernissen({ lat: 52.09, lng: 5.11 }, ZOMER)).toHaveLength(0);
});
