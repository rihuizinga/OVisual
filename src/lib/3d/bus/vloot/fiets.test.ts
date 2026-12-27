import { expect, test } from 'vitest';
import { maakOndergrond } from '../../wereld/fiets/ondergrond';
import { naarBus, naarWereld } from '../binnen/ligging';
import { haltes, speel, vertrek } from './speelproef';

test('met een fiets kom je een bus niet in of door, en andere fietsers blijven van het busperron af', { timeout: 60_000 }, () => {
  const spel = speel([vertrek(80)]);
  const { vloot } = spel;
  const { rijdbaar, netjes } = maakOndergrond({ navigatie: vloot.navigatie, stalling: null });
  const { wacht } = haltes().find(({ letter }) => letter === 'H')!;
  expect(rijdbaar(wacht)?.soort).toBe('straat');
  expect(netjes(wacht)?.soort).toBe('voetgebied');
  expect(spel.tot(() => vloot.bussen()[0]?.open() ?? false, 90)).toBe(true);
  const bus = vloot.bussen()[0]!;
  const midden = () => naarWereld(bus.stand(), { x: 0, y: 0, z: bus.soort.lang / 2 });
  expect(rijdbaar(midden())).toBeNull();
  expect(rijdbaar({ ...midden(), y: 0.3 })).toBeNull();
  // Rijdt hij over een oversteek, dan kun je er pas weer langs als hij voorbij is.
  const { weg } = bus.rijweg;
  const straat = Array.from({ length: 40 }, (_, i) => weg.plekOp(weg.stops[0]! + 60 + i * 5)).map(({ x, z }) => ({ x, y: 0, z }));
  const plek = straat.find((een) => rijdbaar(een) !== null)!;
  const langs = () => naarBus(bus.stand(), plek).z;
  expect(spel.tot(() => Math.abs(naarBus(bus.stand(), plek).x) < 1 && langs() > 3 && langs() < 9, 120)).toBe(true);
  expect(rijdbaar(plek)).toBeNull();
  expect(spel.tot(() => langs() > 20, 60)).toBe(true);
  expect(rijdbaar(plek)).not.toBeNull();
  spel.stop();
});

test('met een fiets aan de hand kom je op elk busperron', { timeout: 60_000 }, () => {
  const spel = speel([]);
  const { navigatie } = spel.vloot;
  const { rijdbaar } = maakOndergrond({ navigatie, stalling: null });
  const perrons = haltes().filter(({ soort }) => soort === 'bus');
  for (const { letter, wacht } of perrons) {
    const route = navigatie.route(perrons[0]!.wacht, wacht)!;
    const dicht = route.slice(1).flatMap((tot, i) => Array.from({ length: 20 }, (_, j) => {
      const [van, deel] = [route[i]!, j / 20];
      return { x: van.x + (tot.x - van.x) * deel, y: 0, z: van.z + (tot.z - van.z) * deel };
    })).filter((plek) => rijdbaar(plek) === null);
    expect(dicht, letter).toEqual([]);
  }
  spel.stop();
});

test('een bus wacht voor een fietser op de weg, maar blijft er niet voor altijd achter staan', { timeout: 60_000 }, () => {
  const fietsers: Parameters<typeof speel>[4] = [];
  const spel = speel([vertrek(60)], 'H', true, [], fietsers);
  const { vloot } = spel;
  spel.tot(() => vloot.bussen()[0]?.rit.vertrekt ?? false, 90);
  const bus = vloot.bussen()[0]!;
  spel.tot(() => bus.rit.fase === 'rijdt' && bus.rit.snel > 2, 30);
  const { weg } = bus.rijweg;
  const { x, z } = weg.plekOp(bus.rit.langs + 25);
  fietsers.push({ houding: { x, y: weg.y, z } });
  expect(spel.tot(() => bus.rit.snel === 0, 15)).toBe(true);
  const gestopt = spel.tijd();
  expect(naarBus(bus.stand(), fietsers[0]!.houding).z).toBeLessThan(-1);
  expect(spel.tot(() => naarBus(bus.stand(), fietsers[0]!.houding).z > 1, 30)).toBe(true);
  expect(spel.tijd() - gestopt).toBeGreaterThan(8);
  spel.stop();
});
