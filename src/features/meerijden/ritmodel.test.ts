import { describe, expect, test } from 'vitest';
import { ritinfo, volgendeStand, volgensDienstregeling, type Meting, type Ritstand, type RitStop } from './ritmodel';

const MINUUT = 60_000;
const stops: RitStop[] = [
  { naam: 'Utrecht Centraal', langs: 600, tijd: 0 },
  { naam: 'Amersfoort Centraal', langs: 21_600, tijd: 14 * MINUUT },
  { naam: 'Zwolle', langs: 88_000, tijd: 50 * MINUUT },
];

function rijd(begin: Ritstand | null, meting: Meting | null, van: number, seconden: number): Ritstand[] {
  const standen: Ritstand[] = [];
  let stand = begin;
  for (let i = 0; i < seconden * 10; i++) {
    stand = volgendeStand(stand, stops, meting, van + i * 100, 0.1);
    standen.push(stand);
  }
  return standen;
}

describe('dienstregeling', () => {
  test('wacht op het beginstation en staat stil bij een tussenstop', () => {
    expect(volgensDienstregeling(stops, -MINUUT)).toBe(600);
    expect(volgensDienstregeling(stops, 14.3 * MINUUT)).toBe(21_600);
    expect(volgensDienstregeling(stops, 60 * MINUUT)).toBe(88_000);
  });

  test('zonder meting volgt de trein de dienstregeling', () => {
    const eind = rijd(null, null, 0, 5 * 60).at(-1)!;
    expect(Math.abs(eind.langs - volgensDienstregeling(stops, 5 * MINUUT))).toBeLessThan(500);
  });
});

describe('gemeten positie', () => {
  test('stuurt rustig bij en rijdt nooit achteruit', () => {
    const meting = { langs: 10_000, snelheid: 35, moment: 0 };
    const standen = rijd({ langs: 10_400, snelheid: 35 }, meting, 0, 60);
    for (let i = 1; i < standen.length; i++) expect(standen[i]!.langs).toBeGreaterThanOrEqual(standen[i - 1]!.langs);
    expect(Math.abs(standen.at(-1)!.langs - (10_000 + 35 * 60))).toBeLessThan(80);
  });

  test('stopt op de stopplek als de trein bij een station stilstaat', () => {
    const eind = rijd({ langs: 21_200, snelheid: 15 }, { langs: 21_400, snelheid: 0, moment: 0 }, 0, 80).at(-1)!;
    expect(eind.langs).toBeGreaterThan(21_580);
    expect(eind.langs).toBeLessThanOrEqual(21_601);
    expect(eind.snelheid).toBeLessThan(1);
  });

  test('verspringt alleen als de trein er ver naast zit', () => {
    expect(volgendeStand({ langs: 5000, snelheid: 30 }, stops, { langs: 12_000, snelheid: 30, moment: 0 }, 0, 0.1).langs).toBe(12_000);
  });
});

test('vertelt waar je bent en wat de volgende stop is', () => {
  expect(ritinfo({ langs: 21_600, snelheid: 0 }, stops)).toMatchObject({ station: 'Amersfoort Centraal', volgende: { naam: 'Zwolle' } });
  expect(ritinfo({ langs: 20_600, snelheid: 36 }, stops)).toEqual({
    kmPerUur: 130, station: null, volgende: { naam: 'Amersfoort Centraal', km: 1, tijd: 14 * MINUUT },
  });
  expect(ritinfo({ langs: 88_000, snelheid: 0 }, stops).volgende).toBeNull();
});
