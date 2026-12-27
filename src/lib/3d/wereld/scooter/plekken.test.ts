import { expect, test } from 'vitest';
import station from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { pakUit } from '@/lib/wegen/inpakken';
import { RIJBAAN } from '../../navigatie/zoektocht';
import { maakNavigatie, straatVloeren } from '../../navigatie';
import { leesKaart } from '../../omgeving/straat/kaart/leesKaart';
import { maakZoeker } from '../../omgeving/straat/kaart/zoekGrond';
import { maakHindernissen } from '../../omgeving/spullen/hindernissen';
import { zetNeer } from '../../omgeving/spullen/plaats';
import { hindernisVan, parkeerplekken, plaatsen, scootersVan, vlakVan } from '../../scooter/plek/plekken';
import { ligtIn, maakProjectie } from '../../spoor/wereld';

const bestand = station as unknown as Kaartbestand;
const grond = pakUit(bestand.grond);
const midden = bestand.plattegrond.station;
const vloeren = straatVloeren({ ...grond, plattegrond: bestand.plattegrond, naar: maakProjectie(midden), straal: 300 });
const zoek = maakZoeker(leesKaart([...grond.wegdelen, ...grond.terrein], midden));
const spullen = maakHindernissen(zetNeer(bestand.spullen, midden, zoek, () => true), zoek);
const navigatie = maakNavigatie({ vloeren, hindernissen: spullen });
const plekken = parkeerplekken('DT');
const alle = plekken.flatMap(plaatsen);
const scooters = scootersVan(plekken, () => 0);
const vloer = (x: number, z: number) => navigatie.vloerBij({ x, y: 0, z })?.id ?? 'niets';

test('alleen in Delft staan huurscooters, van beide merken', () => {
  expect(parkeerplekken('GV')).toEqual([]);
  expect(new Set(scooters.map(({ merk }) => merk))).toEqual(new Set(['felyx', 'check']));
  expect(new Set(scooters.map(({ id }) => id)).size).toBe(scooters.length);
});

test('elke plaats ligt helemaal op de stoep, vrij van bomen en lantaarns', () => {
  for (const plaats of [...alle, ...scooters]) {
    for (const [x, z] of [...vlakVan(plaats), [plaats.x, plaats.z] as const]) {
      expect(vloer(x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toMatch(/^stoep:/);
      expect(navigatie.botst({ x, y: 0, z }, 0.15), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(false);
    }
  }
});

test('scooters staan los van elkaar', () => {
  for (const [i, een] of scooters.entries()) for (const ander of scooters.slice(i + 1)) {
    expect(vlakVan(een).some((punt) => ligtIn(punt, vlakVan(ander)))).toBe(false);
  }
});

/** Zoveel stoep blijft minstens vrij: ruim voor twee rolstoelen naast elkaar. */
const VRIJ_M = 2;

test('achter elke scooter blijft genoeg stoep vrij om er met z’n tweeën langs te lopen', () => {
  for (const { x, z, hoek } of alle) {
    const achter = (m: number): [number, number] => [x - Math.sin(hoek) * m, z + Math.cos(hoek) * m];
    for (let m = 1.05; m < 1.05 + VRIJ_M; m += 0.2) expect(vloer(...achter(m))).toMatch(/^stoep:/);
  }
});

test('voor de neus van de scooter ligt de weg', () => {
  for (const { x, z, hoek } of alle) {
    const voor = [1.2, 1.6, 2, 2.4, 2.8].map((m) => vloer(x + Math.sin(hoek) * m, z - Math.cos(hoek) * m));
    expect(voor.some((id) => id.startsWith(RIJBAAN)), voor.join()).toBe(true);
  }
});

test('je loopt om de scooters heen en komt er nog langs', () => {
  const haalWeg = navigatie.voegToe({ vloeren: [], hindernissen: scooters.map(hindernisVan) });
  for (const { x, y, z } of scooters) expect(navigatie.botst({ x, y, z }, 0.2)).toBe(true);
  for (const [van, naar] of [[[155, 30], [172, 62]], [[205, 121], [232, 125]]] as const) {
    const route = navigatie.route({ x: van[0], y: 0, z: van[1] }, { x: naar[0], y: 0, z: naar[1] });
    expect(route, String(van)).not.toBeNull();
    for (const punt of route!) expect(vloer(punt.x, punt.z)).toMatch(/^stoep:/);
  }
  haalWeg();
});
