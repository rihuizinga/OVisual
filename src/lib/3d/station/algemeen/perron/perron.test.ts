import { afterEach, expect, test, vi } from 'vitest';
import { ligtIn } from '../../../spoor/wereld';
import type { Kaartperron, Stationskaart } from '../meetKaart';
import { laad, laadKaart } from '../proef/laad';
import { meetKaart } from '../meetKaart';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { maakStrook } from './strook';

afterEach(() => vi.restoreAllMocks());

const strookVan = (kaart: Stationskaart, perron: Kaartperron) =>
  maakStrook({ liften: [] } as unknown as Bouwplaats, kaart, perron, [], null);

test('de kap uit de kaart ligt boven het perron en steekt er niet overheen', () => {
  const kaart = meetKaart(laadKaart('HT').plattegrond)!;
  const stroken = kaart.perrons.flatMap((perron) => (perron.klein ? [] : [strookVan(kaart, perron)!]));
  expect(stroken).toHaveLength(3);
  for (const { kap, rand, van, tot } of stroken) {
    const us = Array.from({ length: Math.floor((tot - van) / 5) }, (_, i) => van + i * 5).filter((u) => kap(u));
    expect(us.length * 5).toBeGreaterThan(200);
    for (const u of us) {
      expect(kap(u)![0]).toBeGreaterThanOrEqual(rand(u)[0]);
      expect(kap(u)![1]).toBeLessThanOrEqual(rand(u)[1]);
    }
  }
});

test('het dak van een hele hal is geen perronkap', () => {
  const kaart = meetKaart(laadKaart('RTD').plattegrond)!;
  const strook = strookVan(kaart, kaart.perrons.find(({ sporen }) => sporen.includes('6'))!)!;
  expect(strook.kap(-100)).toBeNull();
  expect(strook.overdekt!(-100)).toBe(false);
});

test('langs een lang perron verandert het spoor van a naar b, aan de goede kant', () => {
  const kaart = meetKaart(laadKaart('HT').plattegrond)!;
  const { sporenBij, van, tot } = strookVan(kaart, kaart.perrons.find(({ sporen }) => sporen.includes('6a'))!)!;
  const [begin, eind] = [sporenBij!(van + 20), sporenBij!(tot - 20)];
  expect(begin.map((spoor) => parseInt(spoor!, 10))).toEqual(eind.map((spoor) => parseInt(spoor!, 10)));
  expect([...begin, ...eind].toSorted()).toEqual(['6a', '6b', '7a', '7b']);
});

test('in Utrecht staat er niets in de weg op een plek waar iemand wacht', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const { station } = laad('UT');
  const wachtplekken = station.plekken.filter(({ soort }) => soort === 'wachtplek');
  expect(wachtplekken.length).toBeGreaterThan(60);
  for (const { id, x, y, z } of wachtplekken) {
    const hier = station.hindernissen.filter(({ vlak, van, tot }) => van < y + 1.7 && tot > y + 0.1 && ligtIn([x, z], vlak));
    expect(hier, id).toEqual([]);
  }
});
