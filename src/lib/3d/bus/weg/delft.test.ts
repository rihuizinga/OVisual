import { describe, expect, test } from 'vitest';
import { leesDelft } from '../../wereld/plaats/delftseStraat';
import { ligtIn } from '../../spoor/wereld';
import { puntNaarWereld } from '../binnen/ligging';
import { BUSSTATION_DELFT } from '../halte/delft';
import { bushaltes, bushindernissen, busvloeren } from '../halte/indeling';
import { HALF, LANG } from '../model/maten';
import { STADSBUS } from '../soort/stadsbus';
import { maakBusstelsel } from '../stelsel';
import { maakRitweg, type Windkant } from './delft';
import { maakSnelheidskaart, volgSnelheid } from './snelheid';

const { plattegrond } = await leesDelft();
const stelsel = maakBusstelsel(BUSSTATION_DELFT.midden, BUSSTATION_DELFT.vooruit, plattegrond.station);
const haltes = bushaltes(BUSSTATION_DELFT, stelsel);
const perrons = busvloeren(BUSSTATION_DELFT, stelsel).filter(({ id }) => id.startsWith('stoep:'));
const palen = bushindernissen(BUSSTATION_DELFT, stelsel);
const { standOp } = STADSBUS;
const KANTEN: Windkant[] = ['noord', 'zuid'];
/** De omtrek van de bus; de hoeken zijn rond. */
const RAND = [[0.35, 0], [0, 0.35], [0, LANG / 4], [0, LANG / 2], [0, LANG * 0.75], [0, LANG - 0.35], [0.35, LANG]]
  .flatMap(([smal, z]) => [[-HALF + smal!, z], [HALF - smal!, z]] as [number, number][]);
const weg = (letter: string, van: Windkant, naar: Windkant, bolwerk = false) =>
  maakRitweg(BUSSTATION_DELFT, stelsel, letter, { van, naar, bolwerk })!;

describe.each(haltes.map(({ letter }) => letter))('perron %s', (letter) => {
  test('de bus raakt nergens een perron of paal', () => {
    const mis: string[] = [];
    for (const van of KANTEN) for (const naar of KANTEN) {
      const rit = weg(letter, van, naar).weg;
      for (let langs = 8; langs < rit.lengte - 1; langs += 0.5) {
        const stand = standOp(rit, langs);
        const hoeken = RAND.map((punt) => puntNaarWereld(stand, punt));
        if (hoeken.some((punt) => [...perrons, ...palen].some(({ vlak }) => ligtIn(punt, vlak)))) mis.push(`${van}-${naar} ${langs}`);
      }
    }
    expect(mis).toEqual([]);
  });
  test('hij stopt recht voor het perron', () => {
    const { neus, hoek } = haltes.find((een) => een.letter === letter)!;
    const rit = weg(letter, 'zuid', 'noord').weg;
    const stand = standOp(rit, rit.stops[0]!);
    expect(Math.hypot(stand.x - neus.x, stand.z - neus.z)).toBeLessThan(0.1);
    expect(Math.abs(Math.sin(stand.hoek - hoek))).toBeLessThan(0.02);
  });
});

test('lijn 61 stopt eerst bij het perron en dan bij Bolwerk', () => {
  const { weg: rit, verder } = weg('H', 'zuid', 'noord', true);
  expect(verder).toEqual(['Bolwerk']);
  expect(rit.stops).toHaveLength(2);
  expect(rit.stops[1]!).toBeGreaterThan(rit.stops[0]! + 300);
  const { x, z } = standOp(rit, rit.stops[1]!);
  expect(Math.hypot(x + 262.9, z + 285.4)).toBeLessThan(0.3);
});

test('de bus maakt nergens een sprong', () => {
  const rit = weg('H', 'noord', 'noord', true).weg;
  let vorig = standOp(rit, 6);
  for (let langs = 6.2; langs < rit.lengte - 1; langs += 0.2) {
    const stand = standOp(rit, langs);
    expect(Math.hypot(stand.x - vorig.x, stand.z - vorig.z)).toBeLessThan(0.45);
    expect(Math.abs(Math.sin(stand.hoek - vorig.hoek))).toBeLessThan(0.05);
    vorig = stand;
  }
});

test('hij rijdt nooit te hard en staat precies stil bij de halte', () => {
  const rit = weg('H', 'zuid', 'noord', true).weg;
  const kaart = maakSnelheidskaart(rit);
  const [van, tot] = rit.stops as [number, number];
  let [langs, snel, sec] = [van, 0, 0];
  while (langs < tot && sec < 300) {
    snel = volgSnelheid(snel, kaart.mag(langs, tot), 0.05);
    expect(snel).toBeLessThanOrEqual(10);
    langs += snel * 0.05;
    sec += 0.05;
  }
  expect(langs - tot).toBeLessThan(0.05);
  expect(snel).toBeLessThan(0.4);
  expect(Math.abs(sec - kaart.duurt(van, tot))).toBeLessThan(10);
});
