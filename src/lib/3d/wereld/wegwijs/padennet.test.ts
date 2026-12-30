import { expect, test } from 'vitest';
import plekken from '@/services/omgeving/zoekkaart/DT-plekken.json';
import wegen from '@/services/omgeving/zoekkaart/DT-wegen.json';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import { maakPadennet } from './padennet';

const naar = ([a, b]: readonly [number, number]): Punt => [b * 1e5, a * 1e5];
const lengte = (punten: readonly Punt[]) =>
  punten.slice(1).reduce((som, [x, z], i) => som + Math.hypot(x - punten[i]![0], z - punten[i]![1]), 0);

/** Een blok van 100 bij 100, met schuin erdoor een trap, en een los pad ver weg. Eerst zuid-noord, dan west-oost. */
const BLOK = maakPadennet({
  wegen: [
    [0, 0, 0, 0, 100], [0, 0, 100, 100, 0], [0, 100, 100, 0, -100], [0, 100, 0, -100, 0],
    [1, 0, 0, 100, 100], [0, 500, 500, 0, 10],
  ],
}, naar);

test('de weg gaat over de straat, ook midden in een stuk en achterstevoren', () => {
  expect(BLOK.zoek([20, -5], [80, 3])).toEqual([[20, 0], [80, 0]]);
  expect(BLOK.zoek([80, 0], [20, 0])).toEqual([[80, 0], [20, 0]]);
  expect(BLOK.zoek([80, 0], [105, 30])).toEqual([[80, 0], [100, 0], [100, 30]]);
});

test('een trap is korter, maar met een rolstoel of auto ga je eromheen', () => {
  const [met, zonder] = [BLOK.zoek([1, 0], [100, 99])!, BLOK.zoek([1, 0], [100, 99], true)!];
  expect(lengte(met)).toBeLessThan(150);
  expect(zonder).toEqual([[1, 0], [100, 0], [100, 99]]);
});

test('op een los pad begint geen route', () => {
  expect(BLOK.zoek([505, 500], [0, 50])![0]).toEqual([100, 100]);
});

test('van station Delft kom je overal waar je naar kunt zoeken, zonder gekke omweg', () => {
  const opKaart = maakProjectie({ lat: 52.0067, lng: 4.3565 });
  const net = maakPadennet(wegen, opKaart);
  const proef = plekken.plekken.filter(([soort], i) => soort === 'pakket' || i % 40 === 0);
  expect(proef.length).toBeGreaterThan(60);
  const mis = proef.flatMap(([, naam, , lat, lng]) => {
    const doel = opKaart([lat as number, lng as number]);
    const weg = net.zoek([0, 0], doel);
    if (!weg) return [`${naam}: geen weg`];
    const [eind, recht] = [weg.at(-1)!, Math.hypot(...doel)];
    const naast = Math.hypot(eind[0] - doel[0], eind[1] - doel[1]);
    const goed = naast < 90 && lengte(weg) < recht * 2.5 + 250;
    return goed ? [] : [`${naam} ${lat},${lng}: ${Math.round(naast)} m ernaast, ${Math.round(lengte(weg))} m`];
  });
  expect(mis).toEqual([]);
});
