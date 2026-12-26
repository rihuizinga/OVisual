import { describe, expect, it } from 'vitest';
import { Romp } from '../treinGeometrie';
import type { Front, Treinvorm } from '../treinvorm';
import { gladdeNeus, pasBolling } from './neus';

const FRONT: Front = { ruit: [2.3, 3.5], ruitBreedte: 0.78, lampen: 1.4 };

/** Een trein met een schuine neus die, net als in de tekening, met hele punten verspringt. */
const vorm = (): Treinvorm => {
  const boven = Array.from({ length: 600 }, (_, x) => Math.round(20 + 50 * Math.exp(-Math.min(x, 599 - x) / 18)));
  return { breedte: 600, hoogte: 100, boven, onder: boven.map(() => 90), vloer: 90, symmetrisch: true };
};

/** Grootste knik in een rij: hoeveel de helling van punt tot punt verandert. */
const knik = (rij: number[]) => Math.max(...rij.slice(2).map((y, i) => Math.abs(y - 2 * rij[i + 1]! + rij[i]!)));

/** Hoe onrustig een rij is: alle knikken bij elkaar. */
const onrust = (rij: number[]) => rij.slice(2).reduce((som, y, i) => som + Math.abs(y - 2 * rij[i + 1]! + rij[i]!), 0);

describe('neus', () => {
  it('trekt de getrapte omtrek glad zonder er ver vanaf te gaan', () => {
    const [ruw, glad] = [vorm(), gladdeNeus(vorm())];
    expect(onrust(glad.boven.slice(0, 120))).toBeLessThan(onrust(ruw.boven.slice(0, 120)) / 3);
    glad.boven.forEach((y, x) => expect(Math.abs(y - ruw.boven[x]!)).toBeLessThanOrEqual(2));
    expect(glad.boven.slice(150, 450)).toEqual(ruw.boven.slice(150, 450));
  });

  it('legt één vloeiende voorruit vlak voor de bak, aan beide uiteinden', () => {
    const romp = new Romp(gladdeNeus(vorm()), []);
    for (const achter of [false, true]) {
      const { diepte } = pasBolling(romp, FRONT, 1, achter);
      const lijn = Array.from({ length: 41 }, (_, i) => diepte(0.2, 2.3 + i * 0.03));
      expect(knik(lijn)).toBeLessThan(0.01);
      for (const opzij of [0, 0.4, 0.8]) {
        for (const hoogte of [2.4, 2.9, 3.4]) {
          const bak = romp.front(hoogte, opzij, achter);
          const over = (achter ? romp.lengte - bak : bak) - diepte(opzij, hoogte);
          expect(over).toBeGreaterThan(0);
          expect(over).toBeLessThan(0.2);
        }
      }
    }
  });
});
